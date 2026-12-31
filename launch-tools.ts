
export type LaunchInput = {
  productName: string;
  businessName: string;
  productBrief: string;
  audience: string;
  launchDate: string;
  constraints: string;
  assets: string;
  websiteUrl: string;
  channels: string[];
};

export function extractTasks(
  brief: string,
  launchDate = '',
  constraints = ''
) {
  const lines = brief
    .split(/\n|[.;]/)
    .map(s => s.trim())
    .filter(Boolean);

  return {
    tasks: lines.slice(0, 12).map((task, i) => ({
      id: `T${i + 1}`,
      task: task.slice(0, 180),
      priority: i < 3 ? 'high' : 'medium',
      suggestedOwner: ['Engineering', 'Design', 'Marketing'][i % 3],
      dependency: i === 0 ? 'None' : `T${i}`
    })),
    targetDate: launchDate || 'Not supplied',
    constraints: constraints || 'None supplied',
    note: 'Confirm suggested owners, dependencies and estimates.'
  };
}

export function readinessReport(input: {
  productBrief: string;
  audience: string;
  launchDate: string;
  assets: string;
  constraints: string;
  websiteUrl?: string;
}) {
  const checks = [
    { area: 'Value proposition', ok: input.productBrief.trim().length > 40, weight: 15 },
    { area: 'Target audience', ok: input.audience.trim().length > 10, weight: 15 },
    { area: 'Launch timing', ok: Boolean(input.launchDate.trim()), weight: 10 },
    { area: 'Creative and content assets', ok: input.assets.trim().length > 10, weight: 15 },
    { area: 'Engineering constraints', ok: input.constraints.trim().length > 5, weight: 10 },
    { area: 'Website destination', ok: Boolean(input.websiteUrl?.trim()), weight: 15 },
    { area: 'Measurement and ownership', ok: false, weight: 10 },
    { area: 'Support and rollback', ok: false, weight: 10 }
  ];

  const score = checks.reduce(
    (total, check) => total + (check.ok ? check.weight : 0),
    0
  );

  return {
    score,
    status: score >= 80
      ? 'Ready for final sign-off'
      : score >= 55
      ? 'Needs attention'
      : 'Not launch-ready',
    checks,
    disclaimer: 'Brief-based estimate only. This is not a technical or visual website audit.'
  };
}

export function ownerChecklist(launchDate: string, productName: string) {
  return [
    {
      owner: 'Engineering',
      task: 'Complete smoke tests and responsive checks',
      due: 'Before launch',
      doneWhen: 'Critical user journeys pass on mobile and desktop'
    },
    {
      owner: 'Design',
      task: 'Approve visual quality and brand consistency',
      due: 'Before launch',
      doneWhen: 'No blocking design issues remain'
    },
    {
      owner: 'Marketing',
      task: 'Approve launch communication',
      due: 'Before launch',
      doneWhen: 'Claims, offer and call to action are approved'
    },
    {
      owner: 'Analytics',
      task: 'Verify analytics and conversion tracking',
      due: 'Before launch',
      doneWhen: 'Test events appear correctly'
    },
    {
      owner: 'Operations',
      task: 'Confirm support and rollback arrangements',
      due: 'Launch day',
      doneWhen: 'Support contact and rollback plan are documented'
    },
    {
      owner: 'Launch lead',
      task: `Run go/no-go review for ${productName}`,
      due: launchDate || 'Launch day',
      doneWhen: 'Critical blockers are resolved or accepted'
    }
  ];
}

export function channelCopy(input: {
  productName: string;
  businessName: string;
  audience: string;
  productBrief: string;
  websiteUrl: string;
  channels: string[];
}) {
  return {
    email: {
      subject: `A first look at ${input.productName}`,
      body: `Hi [Name],

I've prepared a preview of ${input.productName} for ${input.businessName || '[Business]'}.

The direction focuses on ${input.audience || 'your customers'} and making the next step clear.

Preview: ${input.websiteUrl || '[Preview link]'}

I'd value your feedback before anything is published. We can confirm the remaining details together.

Kind regards,
Jay
NOVARA DIGITAL`
    },
    whatsapp: `Hi [Name], Jay here from NOVARA DIGITAL. I've prepared a preview for ${input.businessName || '[Business]'}.

You can view it here: ${input.websiteUrl || '[Preview link]'}

It's an initial direction, so we can still refine the details together. Let me know what you think when you have a moment.`,
    social: `Introducing ${input.productName}: helping ${input.audience || 'customers'} take the next step. [Add verified benefit and call to action.]`,
    guardrails: [
      'Replace placeholders before sending.',
      'Confirm client details and permission to contact.',
      'Do not use unverified performance or customer claims.'
    ]
  };
}

export function buildLaunchReport(input: LaunchInput) {
  const readiness = readinessReport(input);
  const tasks = extractTasks(
    input.productBrief,
    input.launchDate,
    input.constraints
  );
  const checklist = ownerChecklist(
    input.launchDate,
    input.productName || 'New project'
  );
  const copy = channelCopy(input);

  const urls = input.websiteUrl
    .split(/\n/)
    .map(url => url.trim())
    .filter(Boolean);

  return [
    'NOVARA DIGITAL — LAUNCH REVIEW',
    '================================',
    '',
    'EXECUTIVE VERDICT',
    `Project: ${input.productName || 'Not supplied'}`,
    `Business: ${input.businessName || 'Not supplied'}`,
    `Readiness: ${readiness.score}/100`,
    `Status: ${readiness.status}`,
    '',
    'PROJECT OVERVIEW',
    input.productBrief || 'No project brief supplied.',
    '',
    'WEBSITE REVIEW',
    ...(
      urls.length
        ? urls.map(url => `URL: ${url}\nStatus: Supplied for review. Visual design, links, forms, mobile layout and technical performance have not been independently verified.`)
        : ['No website URL supplied.']
    ),
    '',
    'READINESS CHECKS',
    ...readiness.checks.map(check =>
      `${check.ok ? '[PASS]' : '[ACTION REQUIRED]'} ${check.area} — ${check.ok ? 'Information supplied' : 'Further information required'}`
    ),
    '',
    'PRIORITIZED LAUNCH TASKS',
    ...tasks.tasks.map(task =>
      `${task.id} | ${task.priority.toUpperCase()} | ${task.task} | Suggested owner: ${task.suggestedOwner}`
    ),
    '',
    'OWNER CHECKLIST',
    ...checklist.map(item =>
      `[ ] ${item.owner}: ${item.task} — ${item.due}. Complete when: ${item.doneWhen}`
    ),
    '',
    'RISK REGISTER',
    '- High: Launch without testing critical user journeys. Mitigation: complete mobile and desktop smoke tests.',
    '- High: Unverified website content or claims. Mitigation: obtain client approval.',
    '- Medium: Missing analytics or conversion tracking. Mitigation: verify before launch.',
    '- Medium: No support or rollback plan. Mitigation: assign an owner and document the process.',
    '',
    'OUTREACH — EMAIL',
    `Subject: ${copy.email.subject}`,
    copy.email.body,
    '',
    'OUTREACH — WHATSAPP',
    copy.whatsapp,
    '',
    'GO / NO-GO RECOMMENDATION',
    'Do not publish until critical website checks, client approvals, ownership and support arrangements have been confirmed.',
    '',
    'IMPORTANT LIMITATION',
    'This report is generated using structured rules and supplied information, not an AI model or live browser testing.'
  ].join('\n');
}
