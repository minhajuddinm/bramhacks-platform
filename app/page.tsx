'use client';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { PublicShell } from '@/components/PublicShell';
import { OrbitArt } from '@/components/OrbitArt';
import { Patch } from '@/components/ui';
import { EVENT, FAQ, MISSIONS, SCHEDULE } from '@/lib/data';
import { fmtDate, fmtTime, until } from '@/lib/format';
import { useStore } from '@/lib/store';

const JOURNEY = [
  { n: '01', t: 'Apply', d: 'Ten minutes. Tell us your skills and pick the missions you want.' },
  { n: '02', t: 'Get your wave', d: 'We send invitations in waves. Waitlisted people move up the moment a place opens.' },
  { n: '03', t: 'RSVP and form a team', d: 'Confirm within 72 hours, then match with teammates by skill and mission.' },
  { n: '04', t: 'Check in with your pass', d: 'Show the QR code at the door. Your badge prints on the spot.' },
  { n: '05', t: 'Build, submit, pitch', d: 'Mentors on call all weekend. Submit by Sunday 11 AM for judging.' },
];

export default function Home() {
  const { state } = useStore();
  const appsOpen = state.now < state.settings.appsClose;
  return (
    <PublicShell>
      <section className="hero" aria-labelledby="hero-title">
        <div className="wrap">
          <div>
            <p className="tag tag-flare tag-plain" style={{ marginBottom: 22 }}>{EVENT.host} · {EVENT.theme}</p>
            <h1 id="hero-title">Bram<br />Hacks<span>2027</span></h1>
            <p className="hero-sub">48 hours to build space technology that works for Brampton. Free for 400 builders, from first-timers to professionals.</p>
            <dl className="hero-facts">
              <div><dt>When</dt><dd>{EVENT.dates}</dd></div>
              <div><dt>Where</dt><dd>Brampton, Ontario</dd></div>
              <div><dt>Applications</dt><dd>{appsOpen ? `Close in ${until(state.settings.appsClose, state.now)}` : `Closed ${fmtDate(state.settings.appsClose)}`}</dd></div>
            </dl>
            <div className="cta">
              <Link href="/apply" className="btn btn-flare">Apply now <ArrowRight aria-hidden="true" /></Link>
              <Link href="/handbook" className="btn btn-outline-light">Read the handbook</Link>
            </div>
          </div>
          <div className="hero-art"><OrbitArt /></div>
        </div>
      </section>

      <section className="band" id="missions" aria-labelledby="missions-title">
        <div className="wrap">
          <div className="sec-head">
            <h2 id="missions-title">Four missions</h2>
            <p>Every team picks one mission. Each has a brief from City staff and a prize track. Rank the ones you like when you apply and we will use them for team matching.</p>
          </div>
          <div className="missions">
            {MISSIONS.map((m, i) => (
              <article key={m.id} className="mission">
                <div className="row-between">
                  <Patch mission={m.id} />
                  <span className="mono faint" aria-hidden="true">M{i + 1}</span>
                </div>
                <h3>{m.name}</h3>
                <p>{m.blurb}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="band band-sunk" aria-labelledby="journey-title">
        <div className="wrap">
          <div className="sec-head">
            <h2 id="journey-title">From application to demo day</h2>
            <p>The platform handles every step, so you always know where you stand and what to do next.</p>
          </div>
          <ol className="list" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 24 }}>
            {JOURNEY.map((j) => (
              <li key={j.n} style={{ border: 0, padding: 0, borderTop: '2px solid var(--ink)', paddingTop: 14 }}>
                <span className="mono" style={{ color: 'var(--brand-ink)', fontWeight: 600 }} aria-hidden="true">{j.n}</span>
                <h3 style={{ margin: '6px 0 6px', fontSize: 21 }}>{j.t}</h3>
                <p className="muted">{j.d}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="band band-ink" id="schedule" aria-labelledby="schedule-title">
        <div className="wrap">
          <div className="sec-head">
            <h2 id="schedule-title">Weekend schedule</h2>
            <p>Friday 5 to 11 PM, Saturday 9 AM to 11 PM, Sunday 9 AM to 5 PM. The venue closes overnight.</p>
          </div>
          <div className="timeline">
            {SCHEDULE.map((d) => (
              <div key={d.day} className="day">
                <h3>{d.day}</h3>
                {d.items.map((it) => (
                  <div key={it.title} className="slot-row">
                    <time dateTime={new Date(it.at).toISOString()}>{fmtTime(it.at)}</time>
                    <div>
                      <strong className={/lock|close/i.test(it.title) && !/Venue/.test(it.title) ? 'key' : undefined}>{it.title}</strong>
                      <span className="muted small">{it.where}</span>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="band" aria-labelledby="numbers-title">
        <div className="wrap stack-l">
          <h2 id="numbers-title" className="sr">BramHacks in numbers</h2>
          <div className="big-figures">
            <div><b>400</b><span className="muted">places, free</span></div>
            <div><b>48</b><span className="muted">hours on the clock</span></div>
            <div><b>3–5</b><span className="muted">people per team</span></div>
            <div><b>4</b><span className="muted">mission prize tracks</span></div>
          </div>
        </div>
      </section>

      <section className="band band-sunk" aria-labelledby="faq-title">
        <div className="wrap layout-2-even">
          <div className="stack">
            <h2 id="faq-title">Common questions</h2>
            <p className="muted">Full answers, the code of conduct and directions are in the participant handbook.</p>
            <div><Link href="/handbook#faq" className="btn btn-ghost">All questions <ArrowUpRight aria-hidden="true" /></Link></div>
          </div>
          <div>
            {FAQ.slice(0, 4).map((f) => (
              <details key={f.q} className="faq">
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="band" aria-labelledby="cta-title">
        <div className="wrap">
          <div className="card card-brand" style={{ padding: 'clamp(24px, 4vw, 48px)', display: 'grid', gap: 18 }}>
            <h2 id="cta-title" style={{ fontSize: 'clamp(30px, 4.6vw, 56px)', fontStretch: '120%' }}>Ready for launch?</h2>
            <p className="muted" style={{ maxWidth: '52ch', fontSize: 18 }}>No team needed. No experience needed. Apply in ten minutes and we will match you with people who fill your gaps.</p>
            <div className="row">
              <Link href="/apply" className="btn btn-flare">Start your application <ArrowRight aria-hidden="true" /></Link>
              <Link href="/login" className="btn btn-outline-light">Explore the demo roles</Link>
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
