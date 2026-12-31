import { useState } from 'react';
import {
  ArrowUpRight, BadgeCheck, Bot, CheckCircle2, ChevronRight,
  CircleHelp, Globe2, Layers3, LoaderCircle,
  MessageSquareText, ShieldAlert, Sparkles, WandSparkles
} from 'lucide-react';

type Brief = {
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

const empty: Brief = {
  productName: '',
  businessName: '',
  productBrief: '',
  audience: '',
  launchDate: '',
  constraints: '',
  assets: '',
  websiteUrl: '',
  channels: ['Email', 'WhatsApp']
};

export default function App() {
  const [brief, setBrief] = useState<Brief>(empty);
  const [output, setOutput] = useState('');
  const [events, setEvents] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const update = (key: keyof Brief, value: any) =>
    setBrief(current => ({ ...current, [key]: value }));

  async function review() {
    setBusy(true);
    setOutput('');
    setEvents([]);
    setError('');

    try {
      setEvents(['Sending project brief…']);

      const response = await fetch('/api/launch/stream', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(brief)
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Could not start review');
      }

      if (!data.success || !data.text) {
        throw new Error('No launch report was returned.');
      }

      setEvents([
        'Project brief received.',
        'Readiness assessment completed.',
        'Launch tasks prepared.',
        'Owner checklist prepared.',
        'Outreach drafts generated.',
        'Launch report ready.'
      ]);

      setOutput(data.text);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  }

  const field = (
    label: string,
    key: keyof Brief,
    placeholder: string,
    multiline = false
  ) => (
    <label className="field">
      <span>{label}</span>
      {multiline ? (
        <textarea
          value={String(brief[key])}
          onChange={e => update(key, e.target.value)}
          placeholder={placeholder}
          rows={3}
        />
      ) : (
        <input
          value={String(brief[key])}
          onChange={e => update(key, e.target.value)}
          placeholder={placeholder}
        />
      )}
    </label>
  );

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">N</div>
          <div><b>NOVARA</b><small>DIGITAL STUDIO</small></div>
        </div>
        <div className="side-label">WORKSPACE</div>
        <div className="nav active"><Layers3 size={17}/> Launch desk</div>
        <div className="nav"><Globe2 size={17}/> Website reviews</div>
        <div className="nav"><MessageSquareText size={17}/> Outreach drafts</div>
        <div className="side-bottom">
          <div className="avatar">J</div>
          <div><b>Jay</b><small>Founder · Novara Digital</small></div>
          <span className="online"/>
        </div>
      </aside>

      <main className="main">
        <header>
          <div className="crumb">Workspace <ChevronRight size={14}/> <b>Launch desk</b></div>
          <div className="top-right">
            <span className="secure"><span/> Desk ready</span>
            <div className="avatar small">J</div>
          </div>
        </header>

        <section className="hero">
          <div className="eyebrow"><Sparkles size={14}/> YOUR LAUNCH COMMAND CENTRE</div>
          <h1>Make every launch<br/><em>feel intentional.</em></h1>
          <p>From final website polish to client-ready outreach. Bring the moving parts together and ship with confidence.</p>
          <div className="hero-meta">
            <span><BadgeCheck size={15}/> Quality-first reviews</span>
            <span><ShieldAlert size={15}/> Risk-aware planning</span>
            <span><WandSparkles size={15}/> Ready-to-send drafts</span>
          </div>
        </section>

        <div className="workspace">
          <section className="form-panel">
            <div className="section-head">
              <div>
                <div className="eyebrow muted">01 / PROJECT BRIEF</div>
                <h2>Tell us what you're launching</h2>
                <p>Give the desk the context it needs to do its best work.</p>
              </div>
              <span className="step">01</span>
            </div>

            <div className="form-grid">
              {field('Project / product name','productName','e.g. Samantha Hair Artistry')}
              {field('Client / business','businessName','e.g. Samantha Hair Artistry')}

              <label className="field">
                <span>Website URLs — one per line</span>
                <textarea
                  value={brief.websiteUrl}
                  onChange={e => update('websiteUrl',e.target.value)}
                  placeholder={'https://first-preview.replit.app\nhttps://second-preview.replit.app'}
                  rows={2}
                />
              </label>

              {field('Target launch date','launchDate','e.g. 15 January 2027')}
            </div>

            {field('Product or website brief','productBrief','What does the business do? What is the website meant to achieve? What has been built so far?',true)}
            {field('Target audience','audience','Who are we trying to reach? What do they care about?')}
            {field('Constraints & non-negotiables','constraints','Budget, deadlines, approvals, technical limits, required wording…',true)}
            {field('Available assets','assets','Logo, brand colours, photos, service menu, testimonials, social links, copy…',true)}

            <div className="field">
              <span>Launch channels</span>
              <div className="chips">
                {['Email','WhatsApp','Instagram','Facebook','LinkedIn'].map(channel => (
                  <button
                    key={channel}
                    type="button"
                    className={brief.channels.includes(channel) ? 'chip selected' : 'chip'}
                    onClick={() => update(
                      'channels',
                      brief.channels.includes(channel)
                        ? brief.channels.filter(c => c !== channel)
                        : [...brief.channels, channel]
                    )}
                  >
                    {brief.channels.includes(channel) && <CheckCircle2 size={13}/>}
                    {channel}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-foot">
              <span><CircleHelp size={14}/> Screenshots and file uploads can be added later.</span>
              <button
                type="button"
                className="run"
                disabled={busy || !brief.productBrief.trim()}
                onClick={review}
              >
                {busy
                  ? <><LoaderCircle className="spin" size={17}/> Reviewing…</>
                  : <>Run launch review <ArrowUpRight size={17}/></>}
              </button>
            </div>
          </section>

          <section className="results-panel">
            <div className="section-head">
              <div>
                <div className="eyebrow muted">02 / LIVE WORKSPACE</div>
                <h2>Launch intelligence</h2>
                <p>Your review, plan and outreach drafts appear here.</p>
              </div>
              <div className="bot-icon"><Bot size={21}/></div>
            </div>

            {!output && !busy && !error ? (
              <div className="empty">
                <div className="empty-icon"><Sparkles size={25}/></div>
                <h3>Your next launch starts here.</h3>
                <p>Complete the project brief and run your review. The desk will assemble your priorities, risks, owners and client communication.</p>
                <div className="preview-list">
                  <div><CheckCircle2 size={16}/> Final website quality review</div>
                  <div><CheckCircle2 size={16}/> Prioritized release plan</div>
                  <div><CheckCircle2 size={16}/> Email & WhatsApp drafts</div>
                </div>
              </div>
            ) : (
              <div className="live">
                {busy && (
                  <div className="live-status">
                    <span className="pulse"/>
                    <b>Launch review in progress</b>
                    <small>Preparing your report.</small>
                  </div>
                )}
                {events.map((event,i) => (
                  <div className="event" key={i}>
                    <span className="event-dot"/>{event}
                  </div>
                ))}
                {output && <article className="report">{output}</article>}
                {error && <div className="error">{error}</div>}
              </div>
            )}
          </section>
        </div>

        <footer>
          <span>© 2026 NOVARA DIGITAL</span>
          <span>BUILT FOR BETTER LAUNCHES <Sparkles size={12}/></span>
        </footer>
      </main>
    </div>
  );
}
