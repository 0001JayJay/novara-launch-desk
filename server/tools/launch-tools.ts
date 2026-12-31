import { tool } from '@openai/agents';
import { z } from 'zod';
import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';


function isPublicAddress(address: string) {
  if (isIP(address) === 4) {
    const [a,b] = address.split('.').map(Number);
    return !(a === 0 || a === 10 || a === 127 || a >= 224 ||
      (a === 100 && b >= 64 && b <= 127) || (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) ||
      (a === 192 && b === 0) || (a === 198 && (b === 18 || b === 19)));
  }
  if (isIP(address) === 6) {
    const lower = address.toLowerCase();
    return lower.startsWith('2') || lower.startsWith('3');
  }
  return false;
}
async function assertPublicHttps(raw: string) {
  const url = new URL(raw);
  if (url.protocol !== 'https:' || url.username || url.password) throw new Error('Only public HTTPS website URLs are accepted.');
  const addresses = await lookup(url.hostname, { all: true, verbatim: true });
  if (!addresses.length || addresses.some(a => !isPublicAddress(a.address))) throw new Error('The website hostname did not resolve exclusively to public IP addresses.');
  return url;
}
export const inspectPublicWebsite = tool({
  name: 'inspect_public_website',
  description: 'Safely fetch a public HTTPS website and inspect its HTML structure, metadata, headings, links, image alt coverage and forms. This is not a visual browser test.',
  parameters: z.object({ url: z.string() }),
  async execute({ url: rawUrl }) {
    try {
      let url = await assertPublicHttps(rawUrl);
      let response: Response | undefined;
      for (let attempt = 0; attempt < 4; attempt++) {
        response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(12000), headers: { 'User-Agent': 'NovaraLaunchDesk/1.0 (+public website QA)' } });
        if (![301,302,303,307,308].includes(response.status)) break;
        const location = response.headers.get('location');
        if (!location || attempt === 3) throw new Error('Redirect chain could not be safely followed.');
        url = await assertPublicHttps(new URL(location, url).toString());
      }
      if (!response || !response.ok) throw new Error(`Website returned HTTP ${response?.status ?? 'unknown'}.`);
      const type = response.headers.get('content-type') || '';
      if (!type.includes('text/html')) return JSON.stringify({url:url.toString(),status:response.status,contentType:type,note:'URL is reachable but did not return HTML; visual and content review requires a browser or screenshot.'});
      const length = Number(response.headers.get('content-length') || 0);
      if (length > 2_000_000) throw new Error('HTML response exceeds the 2 MB inspection limit.');
      const html = (await response.text()).slice(0, 2_000_000);
      const strip = (v:string) => v.replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/\s+/g,' ').trim();
      const title = strip(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] || '');
      const description = strip(html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["'][^>]*>/i)?.[1] || '');
      const headings = [...html.matchAll(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi)].slice(0,30).map(m=>({level:`H${m[1]}`,text:strip(m[2]).slice(0,160)}));
      const images = [...html.matchAll(/<img\b([^>]*)>/gi)];
      const missingAlt = images.filter(m=>!/\balt\s*=\s*["'][^"']*["']/i.test(m[1])).length;
      const links = [...html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)].slice(0,40).map(m=>({text:strip(m[2]).slice(0,100),href:m[1].match(/\bhref=["']([^"']*)["']/i)?.[1]||''}));
      const forms = [...html.matchAll(/<form\b([^>]*)>/gi)].map(m=>({action:m[1].match(/\baction=["']([^"']*)["']/i)?.[1]||'',method:m[1].match(/\bmethod=["']([^"']*)["']/i)?.[1]||'get'}));
      return JSON.stringify({url:url.toString(),status:response.status,title,metaDescription:description,headings,imageCount:images.length,imagesMissingAlt:missingAlt,forms,links:links.slice(0,25),signals:{hasViewportMeta:/<meta[^>]+name=["']viewport["']/i.test(html),hasCanonical:/<link[^>]+rel=["']canonical["']/i.test(html),hasH1:headings.some(h=>h.level==='H1'),hasRobotsNoindex:/<meta[^>]+name=["']robots["'][^>]+noindex/i.test(html)},limits:'HTML-only inspection. Does not execute JavaScript, render responsive layouts, test forms, verify destinations, measure Core Web Vitals or inspect image visual relevance.'});
    } catch (error) {
      return JSON.stringify({url:rawUrl,error:error instanceof Error?error.message:'Unable to inspect website',limits:'No claims about the visual design or interactive functionality are made when fetching fails.'});
    }
  }
});

export function extractTasks(brief: string, launchDate = '', constraints = '') {
  const lines = brief.split(/\n|[.;]/).map(s => s.trim()).filter(Boolean);
  return {
    tasks: lines.slice(0, 12).map((task, i) => ({
      id: `T${i + 1}`, task: task.slice(0, 180), priority: i < 3 ? 'high' : 'medium',
      suggestedOwner: ['Engineering', 'Design', 'Marketing'][i % 3],
      dependency: i === 0 ? 'None' : `T${i}`
    })),
    targetDate: launchDate || 'Not supplied',
    constraints: constraints || 'None supplied',
    note: 'Tasks are extracted from supplied text; confirm owners and estimates.'
  };
}
export const extractLaunchTasks = tool({
  name: 'extract_launch_tasks',
  description: 'Convert a rough launch brief into concrete, sequenced tasks with dependencies.',
  parameters: z.object({ brief: z.string(), launchDate: z.string().nullable(), constraints: z.string().nullable() }),
  async execute({ brief, launchDate, constraints }) {
    return JSON.stringify(extractTasks(brief, launchDate ?? '', constraints ?? ''));
  }
});

export function readinessReport(input: { productBrief: string; audience: string; launchDate: string; assets: string; constraints: string; websiteUrl?: string }) {
  const checks = [
    { area: 'Value proposition', ok: input.productBrief.trim().length > 40, weight: 15, evidence: 'Product brief supplied' },
    { area: 'Target audience', ok: input.audience.trim().length > 10, weight: 15, evidence: 'Audience definition supplied' },
    { area: 'Launch timing', ok: Boolean(input.launchDate.trim()), weight: 10, evidence: 'Launch date supplied' },
    { area: 'Creative and content assets', ok: input.assets.trim().length > 10, weight: 15, evidence: 'Asset inventory supplied' },
    { area: 'Engineering constraints', ok: input.constraints.trim().length > 5, weight: 10, evidence: 'Constraints documented' },
    { area: 'Website / product destination', ok: Boolean(input.websiteUrl?.trim()), weight: 15, evidence: 'URL supplied; live functionality still requires external verification' },
    { area: 'Measurement and ownership', ok: false, weight: 10, evidence: 'Confirm analytics, success metrics and named owners' },
    { area: 'Support and rollback', ok: false, weight: 10, evidence: 'Confirm support coverage, rollback and incident contact' }
  ];
  const score = checks.reduce((n, c) => n + (c.ok ? c.weight : 0), 0);
  return {
    score, status: score >= 80 ? 'Ready for final sign-off' : score >= 55 ? 'Needs attention' : 'Not launch-ready',
    checks, disclaimer: 'This is a brief-based readiness estimate, not a technical penetration test or live website audit.'
  };
}
export const checkLaunchReadiness = tool({
  name: 'check_launch_readiness',
  description: 'Score readiness using a consistent rubric and return evidence gaps. Do not claim a live URL was browsed or tested by this tool.',
  parameters: z.object({
    productBrief: z.string(), audience: z.string(), launchDate: z.string(),
    assets: z.string(), constraints: z.string(), websiteUrl: z.string().nullable()
  }),
  async execute(input) { return JSON.stringify(readinessReport({ ...input, websiteUrl: input.websiteUrl ?? '' })); }
});

export function ownerChecklist(launchDate: string, productName: string) {
  return [
    { owner: 'Engineering', task: 'Complete smoke tests, responsive checks and error monitoring', due: 'Before launch', doneWhen: 'Critical user journeys pass on mobile and desktop' },
    { owner: 'Design', task: 'Approve final visual QA, brand consistency and accessibility basics', due: 'Before launch', doneWhen: 'No blocking layout, contrast or asset issues remain' },
    { owner: 'Marketing', task: 'Approve launch message for the target audience', due: 'Before launch', doneWhen: 'Offer, proof points, CTA and claims are approved' },
    { owner: 'Analytics', task: 'Verify analytics events and conversion tracking', due: 'Before launch', doneWhen: 'Test event appears in analytics property' },
    { owner: 'Operations', task: 'Confirm support owner, rollback route and escalation contact', due: 'Launch day', doneWhen: 'Named person and rollback procedure are documented' },
    { owner: 'Launch lead', task: `Run go/no-go review for ${productName}`, due: launchDate || 'Launch day', doneWhen: 'All critical blockers closed or explicitly accepted' }
  ];
}
export const buildOwnerChecklist = tool({
  name: 'build_owner_checklist',
  description: 'Generate an actionable owner checklist with acceptance criteria and timing.',
  parameters: z.object({ launchDate: z.string(), productName: z.string(), constraints: z.string(), audience: z.string() }),
  async execute({ launchDate, productName }) { return JSON.stringify(ownerChecklist(launchDate, productName)); }
});

export function channelCopy(input: { productName: string; businessName: string; audience: string; productBrief: string; websiteUrl: string; channels: string[] }) {
  return {
    email: {
      subject: `A first look at ${input.productName}`,
      body: `Hi [Name],

I've put together a preview of ${input.productName} for ${input.businessName || '[Business]'}.

The direction is focused on ${input.audience || 'your customers'} and making the next step clear. I'd value your feedback on the preview before anything is published.

Preview: ${input.websiteUrl || '[Preview link]'}

If the direction feels right, we can confirm the remaining details and discuss the next steps.

Kind regards,
Jay
NOVARA DIGITAL`
    },
    whatsapp: `Hi [Name], Jay here from NOVARA DIGITAL. I've prepared a preview for ${input.businessName || '[Business]'} and wanted to share it with you: ${input.websiteUrl || '[Preview link]'}

It's an initial direction, so we can still refine the details together. Let me know what you think when you have a moment.`,
    social: `Introducing ${input.productName}: a clearer way to help ${input.audience || 'customers'} take the next step. [Add verified launch benefit and CTA.]`,
    guardrails: ['Replace placeholders before sending.', 'Confirm client name, offer, proof points and permission to contact.', 'No performance, warranty or customer-result claims were invented.']
  };
}
export const draftChannelCopy = tool({
  name: 'draft_channel_copy',
  description: 'Draft channel-specific launch or prospecting copy. Clearly label assumptions and avoid unsupported claims.',
  parameters: z.object({
    productName: z.string(), businessName: z.string(), audience: z.string(),
    productBrief: z.string(), websiteUrl: z.string(), channels: z.array(z.string())
  }),
  async execute(input) { return JSON.stringify(channelCopy(input)); }
});
