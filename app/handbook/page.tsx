'use client';
import Link from 'next/link';
import { Bus, Car, Download, MapPin, PlayCircle, Printer, ShieldCheck, Train } from 'lucide-react';
import { PublicShell } from '@/components/PublicShell';
import { usePageTitle } from '@/components/ui';
import { BRING, CONDUCT, EVENT, FAQ, RULES, SCHEDULE, et } from '@/lib/data';
import { fmtDateTime, fmtTime } from '@/lib/format';
import { useStore } from '@/lib/store';

const SECTIONS = [
  ['schedule', 'Schedule'], ['bring', 'What to bring'], ['rules', 'Rules'], ['conduct', 'Code of conduct'],
  ['directions', 'Getting there'], ['info-session', 'Info session'], ['faq', 'FAQ'], ['privacy', 'Privacy'], ['accessibility', 'Accessibility'],
] as const;

const INFO_SESSION = et('2027-02-25T19:00');

export default function Handbook() {
  usePageTitle('Participant handbook');
  const { toast } = useStore();
  return (
    <PublicShell>
      <section className="band" style={{ paddingBottom: 24 }}>
        <div className="wrap stack">
          <p className="faint small">Onboarding pack</p>
          <h1>Participant handbook</h1>
          <p className="muted" style={{ fontSize: 18, maxWidth: '62ch' }}>Everything you need for {EVENT.dates}: the schedule, rules, code of conduct, what to bring and how to get there. Confirmed participants get this pack by email the week of the event.</p>
          <div className="row">
            <button type="button" className="btn btn-ghost" onClick={() => window.print()}><Printer aria-hidden="true" /> Print or save as PDF</button>
          </div>
        </div>
      </section>
      <nav className="wrap toc-sticky" aria-label="Handbook sections">
        <div className="toc">
          {SECTIONS.map(([id, label]) => <a key={id} href={`#${id}`}>{label}</a>)}
        </div>
      </nav>

      <div className="wrap stack-l" style={{ paddingBlock: '32px 96px' }}>
        <section id="schedule" aria-labelledby="h-schedule" className="stack">
          <h2 id="h-schedule" className="sec-head" style={{ display: 'block', marginBottom: 0 }}>Schedule</h2>
          <div className="timeline">
            {SCHEDULE.map((d) => (
              <div key={d.day} className="day">
                <h3>{d.day}</h3>
                {d.items.map((it) => (
                  <div key={it.title} className="slot-row">
                    <time dateTime={new Date(it.at).toISOString()}>{fmtTime(it.at)}</time>
                    <div>
                      <strong>{it.title}</strong>
                      <span className="muted small">{it.where}{it.end ? `, until ${fmtTime(it.end)}` : ''}</span>
                      {it.note && <p className="small muted">{it.note}</p>}
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </section>

        <div className="layout-2-even">
          <section id="bring" aria-labelledby="h-bring" className="card stack">
            <h2 id="h-bring">What to bring</h2>
            <ul className="list">{BRING.map((b) => <li key={b}>{b}</li>)}</ul>
          </section>
          <section id="rules" aria-labelledby="h-rules" className="card stack">
            <h2 id="h-rules">Rules</h2>
            <ol className="list">{RULES.map((r, i) => <li key={r} className="row" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}><b className="mono" style={{ color: 'var(--brand-ink)' }}>{String(i + 1).padStart(2, '0')}</b><span>{r}</span></li>)}</ol>
          </section>
        </div>

        <section id="conduct" aria-labelledby="h-conduct" className="card stack" style={{ borderTop: '5px solid var(--flare)' }}>
          <div className="row"><ShieldCheck aria-hidden="true" style={{ color: 'var(--brand-ink)' }} /><h2 id="h-conduct">Code of conduct</h2></div>
          <p className="muted">BramHacks is a City of Brampton event open to everyone 14 and older. This code applies at the venue, on the platform, in team chats and on Slack.</p>
          <ul className="list">{CONDUCT.map((c) => <li key={c}>{c}</li>)}</ul>
          <p className="small">To report a concern, find a staff member, go to the help desk, or email the organizers at the address at the bottom of this page.</p>
        </section>

        <section id="directions" aria-labelledby="h-directions" className="stack">
          <h2 id="h-directions">Getting there</h2>
          <div className="note note-warn"><MapPin aria-hidden="true" /><span>{EVENT.venue}. This section fills in with the address, entrance, parking and a floor map once the City confirms the venue.</span></div>
          <div className="cards-3">
            <div className="card stack-s"><Bus aria-hidden="true" /><h3>Brampton Transit</h3><p className="small muted">Route and stop details go here once the venue is set. Plan with the Brampton Transit trip planner.</p></div>
            <div className="card stack-s"><Train aria-hidden="true" /><h3>GO Transit</h3><p className="small muted">Nearest GO station and the connecting bus go here.</p></div>
            <div className="card stack-s"><Car aria-hidden="true" /><h3>Parking and drop-off</h3><p className="small muted">Free parking details and the accessible drop-off point go here.</p></div>
          </div>
        </section>

        <section id="info-session" aria-labelledby="h-info" className="card card-brand stack">
          <div className="row"><PlayCircle aria-hidden="true" /><h2 id="h-info">Online info session</h2></div>
          <p className="muted">{fmtDateTime(INFO_SESSION)} on Microsoft Teams, 45 minutes. We walk through the missions, team matching, judging and the schedule, then take questions. Captions are on and the recording goes up here the next day.</p>
          <div className="row">
            <button type="button" className="btn btn-on-dark" onClick={() => toast('The calendar invite downloads here once the City sets the meeting link.', 'warn')}><Download aria-hidden="true" /> Add to calendar</button>
            <span className="small muted">Recording: posted after the session</span>
          </div>
        </section>

        <section id="faq" aria-labelledby="h-faq">
          <h2 id="h-faq" style={{ marginBottom: 8 }}>Frequently asked questions</h2>
          {FAQ.map((f) => (
            <details key={f.q} className="faq"><summary>{f.q}</summary><p>{f.a}</p></details>
          ))}
        </section>

        <div className="layout-2-even">
          <section id="privacy" aria-labelledby="h-privacy" className="card stack-s">
            <h2 id="h-privacy">Privacy and your data</h2>
            <p className="small muted">The City collects personal information under the Municipal Freedom of Information and Protection of Privacy Act (MFIPPA) to run BramHacks 2027. The platform stores data in Canada (Supabase, Central Canada region). Organizers see accessibility and dietary answers; teammates see only your name, pronouns, skills and bio. You can ask for a copy of your data or ask us to delete it at any time. The City keeps one export after the event; all other copies are deleted by April 30, 2027.</p>
          </section>
          <section id="accessibility" aria-labelledby="h-a11y" className="card stack-s">
            <h2 id="h-a11y">Accessibility</h2>
            <p className="small muted">The platform is built to WCAG 2.0 Level AA as required by the Accessibility for Ontarians with Disabilities Act (AODA). It works with a keyboard and screen readers, respects your reduced-motion setting and supports light and dark mode. If something blocks you, email {EVENT.contact} and we will fix it or help another way.</p>
          </section>
        </div>
        <p className="small"><Link href="/apply">Apply to BramHacks 2027</Link></p>
      </div>
    </PublicShell>
  );
}
