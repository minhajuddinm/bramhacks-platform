'use client';
import Link from 'next/link';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ArrowRight, ArrowDown, ClipboardList, Mail, Users, QrCode, Rocket } from 'lucide-react';
import { PublicShell } from '@/components/PublicShell';
import { Starfield } from '@/components/Starfield';
import { CountUp, Reveal, useTrackProgress, useViewProgress } from '@/components/motion';
import { Patch } from '@/components/ui';
import { EVENT, FAQ, MISSIONS, SCHEDULE } from '@/lib/data';
import { fmtDate, fmtTime } from '@/lib/format';
import { useStore } from '@/lib/store';

const useIso = typeof window === 'undefined' ? useEffect : useLayoutEffect;

const SEQUENCE = [
  { t: 'Apply', d: 'Fill in one form in about ten minutes. Tell us your skills and rank the four missions. No team needed.', icon: ClipboardList, when: 'Opens Jan 25' },
  { t: 'Get your invite', d: 'Invitations go out in waves. If you are on the waitlist, you move up the moment someone gives back a place, and we email you.', icon: Mail, when: 'From Feb 18' },
  { t: 'Confirm and find a team', d: 'Say yes within 72 hours. Then match with teammates by skill and mission, or join the Friday matching session.', icon: Users, when: '72 hours to RSVP' },
  { t: 'Check in at the door', d: 'Show the QR code on your pass. Staff scan it and your name badge prints on the spot.', icon: QrCode, when: 'Fri, Mar 12, 5 PM' },
  { t: 'Build, submit, pitch', d: 'Mentors are on call all weekend. Submit your repo, video and deck by Sunday 11 AM. Judges score from 11:30.', icon: Rocket, when: 'Sun, Mar 14, 11 AM' },
];

const TAPE = ['March 12 to 14, 2027', 'Brampton, Ontario', 'Space technology', '400 builders', 'Free to attend', '48 hours'];

function pad(n: number) { return String(Math.max(0, Math.floor(n))).padStart(2, '0'); }

/** Ticks once a second from the demo clock. Before doors open it counts down, after it counts up. */
function MissionClock() {
  const { state } = useStore();
  const [off, setOff] = useState(0);
  const base = useRef({ wall: 0, sim: state.now });
  useEffect(() => {
    base.current = { wall: Date.now(), sim: state.now };
    setOff(0);
    const id = setInterval(() => setOff(Date.now() - base.current.wall), 1000);
    return () => clearInterval(id);
  }, [state.now]);
  const now = state.now + off;
  const before = now < EVENT.start;
  const after = now > EVENT.end;
  const ms = Math.abs(before ? EVENT.start - now : now - EVENT.start);
  const d = ms / 864e5, h = (ms / 36e5) % 24, m = (ms / 6e4) % 60, s = (ms / 1e3) % 60;
  const label = after ? 'BramHacks 2027 has ended' : before ? 'Doors open in' : 'Hacking has been live for';
  return (
    <div className="clock" role="timer" aria-live="off" aria-label={after ? label : `${label} ${Math.floor(d)} days ${Math.floor(h)} hours ${Math.floor(m)} minutes`}>
      <span className="clock-label">{after ? 'Mission complete' : before ? 'T minus' : 'T plus'}</span>
      {!after && (
        <span className="clock-digits num" aria-hidden="true">
          <b>{pad(d)}</b><i>d</i><b>{pad(h)}</b><i>h</i><b>{pad(m)}</b><i>m</i><b>{pad(s)}</b><i>s</i>
        </span>
      )}
      <span className="clock-sub">{label}</span>
    </div>
  );
}

function Statement() {
  const ref = useRef<HTMLDivElement>(null);
  useViewProgress(ref);
  const words = 'Forty-eight hours. Four hundred builders. Four missions written by City of Brampton staff. You build space technology that people in this city can use on Monday.'.split(' ');
  return (
    <section className="statement" aria-label="About BramHacks">
      <div className="wrap" ref={ref}>
        <p className="eyebrow">The brief</p>
        <p className="statement-text">
          {words.map((w, i) => (
            <span key={i} style={{ ['--i' as string]: (i / words.length).toFixed(3) }} className={/Four|Forty|Monday|space/.test(w) ? 'hl' : undefined}>{w} </span>
          ))}
        </p>
      </div>
    </section>
  );
}

function Sequence() {
  const ref = useRef<HTMLDivElement>(null);
  const steps = useRef<(HTMLDivElement | null)[]>([]);
  const nums = useRef<(HTMLSpanElement | null)[]>([]);
  const dots = useRef<(HTMLLIElement | null)[]>([]);
  const n = SEQUENCE.length;
  const onP = useCallback((p: number) => {
    const t = p * (n - 1);
    const i = Math.floor(t), j = Math.min(n - 1, i + 1), a = t - i;
    const c = i === j ? 0 : Math.min(1, Math.max(0, (a - 0.3) / 0.4));
    steps.current.forEach((el, k) => {
      if (!el) return;
      const o = k === i ? 1 - c : k === j ? c : 0;
      const y = k === i ? -c * 40 : k === j ? (1 - c) * 40 : 40;
      el.style.opacity = String(o);
      el.style.transform = `translateY(${y}px)`;
      el.style.visibility = o < 0.01 ? 'hidden' : 'visible';
    });
    nums.current.forEach((el, k) => {
      if (!el) return;
      const o = k === i ? 1 - c : k === j ? c : 0;
      el.style.opacity = String(o);
      el.style.transform = `translateY(${k === i ? -c * 60 : k === j ? (1 - c) * 60 : 60}%)`;
    });
    const cur = c >= 0.5 ? j : i;
    dots.current.forEach((el, k) => el?.setAttribute('data-s', k < cur ? 'done' : k === cur ? 'now' : 'next'));
  }, [n]);
  useTrackProgress(ref, onP);
  return (
    <section className="seq" aria-labelledby="seq-title">
      <div className="seq-track" ref={ref} style={{ height: `${n * 85}vh` }}>
        <div className="seq-stage">
          <div className="wrap seq-grid">
            <div className="seq-left">
              <p className="eyebrow">Launch sequence</p>
              <h2 id="seq-title">From application to demo day</h2>
              <div className="seq-num" aria-hidden="true">
                {SEQUENCE.map((s, k) => <span key={s.t} ref={(el) => { nums.current[k] = el; }}>{pad(k + 1)}</span>)}
              </div>
            </div>
            <div className="seq-right">
              <ol className="seq-steps">
                {SEQUENCE.map((s, k) => {
                  const Icon = s.icon;
                  return (
                    <li key={s.t}>
                      <div className="seq-card" ref={(el) => { steps.current[k] = el; }}>
                        <span className="seq-ic"><Icon aria-hidden={true} /></span>
                        <span className="seq-when">Step {k + 1} of {n} · {s.when}</span>
                        <h3>{s.t}</h3>
                        <p>{s.d}</p>
                      </div>
                    </li>
                  );
                })}
              </ol>
              <ol className="seq-dots" aria-hidden="true">
                {SEQUENCE.map((s, k) => <li key={s.t} ref={(el) => { dots.current[k] = el; }} data-s={k === 0 ? 'now' : 'next'}><span>{s.t}</span></li>)}
              </ol>
            </div>
          </div>
          <div className="seq-bar" aria-hidden="true"><i /></div>
        </div>
      </div>
    </section>
  );
}

function Missions() {
  const track = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  useTrackProgress(track);
  useIso(() => {
    const t = track.current, r = rail.current;
    if (!t || !r) return;
    const set = () => t.style.setProperty('--shift', `${Math.max(0, r.scrollWidth - window.innerWidth + 48)}px`);
    set();
    window.addEventListener('resize', set);
    return () => window.removeEventListener('resize', set);
  }, []);
  return (
    <section id="missions" className="msn" aria-labelledby="missions-title">
      <div className="msn-track" ref={track}>
        <div className="msn-stage">
          <div className="wrap msn-head">
            <div>
              <p className="eyebrow">Pick one</p>
              <h2 id="missions-title">Four missions</h2>
            </div>
            <p>Each mission has a brief from City staff and its own prize. Rank the ones you like when you apply. We use your ranking to match teams.</p>
          </div>
          <div className="msn-rail" ref={rail}>
            {MISSIONS.map((m, i) => (
              <article key={m.id} className="msn-card">
                <div className="row-between">
                  <Patch mission={m.id} />
                  <span className="msn-n" aria-hidden="true">M{i + 1}</span>
                </div>
                <h3>{m.name}</h3>
                <p>{m.blurb}</p>
                <span className="msn-prize">Prize track · Mission {i + 1}</span>
              </article>
            ))}
            <article className="msn-card msn-cta">
              <h3>Not sure which one fits?</h3>
              <p>Rank all four. We match you with a team that needs your skills.</p>
              <Link href="/apply" className="btn btn-black">Start your application <ArrowRight aria-hidden="true" /></Link>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}

function Schedule() {
  return (
    <section id="schedule" className="band sched" aria-labelledby="schedule-title">
      <div className="wrap">
        <div className="sec-head">
          <h2 id="schedule-title">The weekend</h2>
          <p>Friday 5 to 11 PM, Saturday 9 AM to 11 PM, Sunday 9 AM to 5 PM. The venue closes overnight, so plan to sleep at home.</p>
        </div>
        <div className="sched-stack">
          {SCHEDULE.map((d, k) => (
            <article key={d.day} className={`sched-card sched-${k}`} style={{ ['--k' as string]: k }}>
              <header>
                <span className="sched-day">Day {k + 1}</span>
                <h3>{d.day}</h3>
              </header>
              <ul>
                {d.items.map((it) => (
                  <li key={it.title}>
                    <time dateTime={new Date(it.at).toISOString()}>{fmtTime(it.at)}</time>
                    <span>
                      <strong className={/lock|close/i.test(it.title) && !/Venue/.test(it.title) ? 'key' : undefined}>{it.title}</strong>
                      <em>{it.where}{it.note ? `. ${it.note}` : ''}</em>
                    </span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function FinalCta() {
  const ref = useRef<HTMLDivElement>(null);
  useViewProgress(ref);
  return (
    <section className="final" aria-labelledby="cta-title" ref={ref}>
      <div className="hazard" aria-hidden="true" />
      <div className="wrap final-in">
        <h2 id="cta-title" className="final-word">Ready for<br />launch?</h2>
        <div className="final-side">
          <p>No team needed. No experience needed. Apply in ten minutes and we match you with people who fill your gaps.</p>
          <div className="row">
            <Link href="/apply" className="btn btn-black">Start your application <ArrowRight aria-hidden="true" /></Link>
            <Link href="/login" className="btn btn-ghost-dark">Try the demo roles</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export default function Home() {
  const { state } = useStore();
  const appsOpen = state.now < state.settings.appsClose;
  return (
    <PublicShell>
      <section className="hero2" aria-labelledby="hero-title">
        <Starfield />
        <div className="wrap hero2-in">
          <p className="eyebrow hero2-eye"><span className="dot" aria-hidden="true" /> {EVENT.host} presents</p>
          <h1 id="hero-title" className="hero2-title">
            <span className="ln"><span>Bram</span></span>
            <span className="ln"><span>Hacks</span></span>
            <span className="ln ln-y"><span>2027</span></span>
          </h1>
          <div className="hero2-foot">
            <div className="hero2-copy">
              <p>Build space technology that works for Brampton. <strong>48 hours, 400 builders, free</strong>, from first-timers to professionals.</p>
              <div className="row">
                <Link href="/apply" className="btn btn-primary">{appsOpen ? 'Apply now' : 'See the application'} <ArrowRight aria-hidden="true" /></Link>
                <Link href="/handbook" className="btn btn-ghost">Read the handbook</Link>
              </div>
              <p className="tiny faint">{appsOpen ? `Applications close ${fmtDate(state.settings.appsClose)}.` : `Applications closed ${fmtDate(state.settings.appsClose)}.`} {EVENT.dates}.</p>
            </div>
            <MissionClock />
          </div>
        </div>
        <a href="#brief" className="hero2-scroll"><ArrowDown aria-hidden="true" /> Scroll to see how it works</a>
      </section>

      <div className="tape" aria-hidden="true">
        <div className="tape-row">{[0, 1].map((r) => <span key={r}>{TAPE.map((t) => <b key={t}>{t}</b>)}</span>)}</div>
        <div className="tape-row tape-rev">{[0, 1].map((r) => <span key={r}>{TAPE.map((t) => <b key={t}>{t}</b>)}</span>)}</div>
      </div>

      <div id="brief"><Statement /></div>
      <Sequence />
      <Missions />
      <Schedule />

      <section className="band nums" aria-labelledby="numbers-title">
        <div className="wrap">
          <h2 id="numbers-title" className="sr">BramHacks in numbers</h2>
          <div className="big-figures">
            <Reveal><b><CountUp to={400} /></b><span className="muted">places, all free</span></Reveal>
            <Reveal delay={80}><b><CountUp to={48} /></b><span className="muted">hours on the clock</span></Reveal>
            <Reveal delay={160}><b>3–5</b><span className="muted">people per team</span></Reveal>
            <Reveal delay={240}><b><CountUp to={4} /></b><span className="muted">mission prizes</span></Reveal>
          </div>
        </div>
      </section>

      <section className="band band-sunk" aria-labelledby="faq-title">
        <div className="wrap layout-2-even">
          <div className="stack">
            <h2 id="faq-title" className="faq-title">Questions</h2>
            <p className="muted">The handbook has the full answers, the code of conduct and directions.</p>
            <div><Link href="/handbook#faq" className="btn btn-ghost">All questions <ArrowRight aria-hidden="true" /></Link></div>
          </div>
          <div>
            {FAQ.slice(0, 5).map((f) => (
              <details key={f.q} className="faq">
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <FinalCta />
    </PublicShell>
  );
}
