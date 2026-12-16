'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { CalendarClock, CircleAlert, Hand, MessageSquare, X } from 'lucide-react';
import { AppShell, PageHead } from '@/components/AppShell';
import { Field, usePageTitle } from '@/components/ui';
import { NeedsConfirmed, useMine } from '@/components/participant';
import { useStore } from '@/lib/store';
import { SKILLS } from '@/lib/data';
import { ago, fmtDay, fmtTime } from '@/lib/format';
import * as E from '@/lib/engine';

export default function HelpPage() {
  usePageTitle('Mentors and help');
  return <AppShell role="participant"><Body /></AppShell>;
}

function Body() {
  const { state, act } = useStore();
  const { me, team } = useMine();
  const [topic, setTopic] = useState('');
  const [skill, setSkill] = useState('Frontend');
  const [skillFilter, setSkillFilter] = useState('all');
  const [bookTopic, setBookTopic] = useState('');

  const queue = E.openTickets(state);
  const mine = team ? queue.find((t) => t.teamId === team.id) : undefined;
  const ahead = mine ? queue.filter((t) => !t.claimedBy && t.createdAt < mine.createdAt).length : 0;
  const onShift = state.mentors.filter((m) => m.onShift).length;

  const slots = useMemo(() => state.slots
    .filter((s) => s.start > state.now && !s.teamId)
    .filter((s) => skillFilter === 'all' || state.mentors.find((m) => m.id === s.mentorId)?.skills.includes(skillFilter))
    .sort((a, b) => a.start - b.start)
    .slice(0, 18), [state, skillFilter]);
  const booked = team ? state.slots.filter((s) => s.teamId === team.id).sort((a, b) => a.start - b.start) : [];

  if (!me || me.status !== 'confirmed') return <><PageHead title="Mentors and help" /><NeedsConfirmed me={me} what="Mentor help" /></>;
  if (!team) return <><PageHead title="Mentors and help" /><div className="note note-warn"><CircleAlert aria-hidden="true" /><span>Mentors help teams. <Link href="/me/team">Join or start a team</Link> first.</span></div></>;

  return (
    <>
      <PageHead title="Mentors and help" sub={`${onShift} mentors on shift now. Ask the queue for quick help at your table, or book a 30-minute slot.`} />
      <div className="layout-2-even">
        <section className="card stack" aria-labelledby="q-h">
          <div className="row"><Hand aria-hidden="true" /><h2 id="q-h" style={{ fontSize: 22 }}>Help queue</h2></div>
          {mine ? (
            <div className="stack">
              <div className={`scan-result ${mine.claimedBy ? 'scan-ok' : 'scan-warn'}`} role="status">
                {mine.claimedBy ? (
                  <><h3 style={{ fontSize: 22 }}>{state.mentors.find((m) => m.id === mine.claimedBy)?.name} is on the way</h3><p>Claimed {ago(mine.claimedAt!, state.now)}. Stay at {mine.where}.</p></>
                ) : (
                  <><h3 style={{ fontSize: 22 }}>{ahead === 0 ? 'You are next' : `${ahead} team${ahead > 1 ? 's' : ''} ahead of you`}</h3><p>Asked {ago(mine.createdAt, state.now)}: {mine.topic}</p></>
                )}
              </div>
              <div><button type="button" className="btn btn-ghost btn-s" onClick={() => act((s) => E.resolveTicket(s, mine.id), 'Request closed.')}>{mine.claimedBy ? 'We got help, close request' : 'Cancel request'}</button></div>
            </div>
          ) : (
            <form className="stack" onSubmit={(e) => {
              e.preventDefault();
              if (topic.trim().length < 5) return;
              act((s) => E.openTicket(s, { teamId: team.id, requesterId: me.id, topic: topic.trim(), skill, where: team.table ? `Table ${team.table}` : 'Main hall' }), 'You are in the queue. A mentor will come to your table.');
              setTopic('');
            }}>
              <Field label="What do you need help with?" hint="One sentence is enough.">{(a) => <input id={a.id} aria-describedby={a.describedBy} className="input" minLength={5} required value={topic} onChange={(e) => setTopic(e.target.value)} />}</Field>
              <Field label="Skill area">{(a) => <select id={a.id} className="select" value={skill} onChange={(e) => setSkill(e.target.value)}>{SKILLS.map((s) => <option key={s}>{s}</option>)}</select>}</Field>
              <p className="small muted">Mentor comes to {team.table ? `table ${team.table}` : 'the main hall help desk'}. {queue.filter((t) => !t.claimedBy).length} requests waiting now.</p>
              <div><button type="submit" className="btn btn-primary">Join the queue</button></div>
            </form>
          )}
          <hr className="divider" />
          <p className="small muted"><MessageSquare aria-hidden="true" style={{ width: 16, display: 'inline', verticalAlign: '-3px' }} /> For quick questions, the BramHacks Slack has a channel for each mission. The invite link arrives with the pre-event email.</p>
        </section>

        <section className="card stack" id="book" aria-labelledby="b-h">
          <div className="row"><CalendarClock aria-hidden="true" /><h2 id="b-h" style={{ fontSize: 22 }}>Office hours</h2></div>
          {booked.length > 0 && (
            <ul className="list">
              {booked.map((s) => {
                const m = state.mentors.find((x) => x.id === s.mentorId);
                return (
                  <li key={s.id} className="row-between">
                    <span><b>{fmtDay(s.start)}, {fmtTime(s.start)}</b> with {m?.name}<br /><span className="small faint">{s.topic} · Mentor lounge</span></span>
                    {s.start > state.now && <button type="button" className="btn btn-quiet btn-s" onClick={() => act((st) => E.cancelSlot(st, s.id), 'Booking cancelled.')}><X aria-hidden="true" /> Cancel</button>}
                  </li>
                );
              })}
            </ul>
          )}
          <div className="grid-2">
            <Field label="Topic" optional>{(a) => <input id={a.id} className="input" value={bookTopic} onChange={(e) => setBookTopic(e.target.value)} placeholder="Pitch practice" />}</Field>
            <Field label="Mentor skill">{(a) => <select id={a.id} className="select" value={skillFilter} onChange={(e) => setSkillFilter(e.target.value)}><option value="all">Any skill</option>{SKILLS.map((s) => <option key={s}>{s}</option>)}</select>}</Field>
          </div>
          {slots.length === 0 ? <p className="muted small">No open slots left for this filter.</p> : (
            <ul className="list">
              {slots.map((s) => {
                const m = state.mentors.find((x) => x.id === s.mentorId)!;
                return (
                  <li key={s.id} className="row-between" style={{ flexWrap: 'nowrap' }}>
                    <span><b className="num">{fmtDay(s.start)}, {fmtTime(s.start)}</b> · {s.minutes} min<br /><span className="small">{m.name}, {m.org}</span><br /><span className="tiny faint">{m.skills.join(', ')}</span></span>
                    <button type="button" className="btn btn-ghost btn-s" onClick={() => act((st) => E.bookSlot(st, s.id, team.id, bookTopic), `Booked ${fmtTime(s.start)} with ${m.name}.`)}>Book</button>
                  </li>
                );
              })}
            </ul>
          )}
          <p className="tiny faint">Each team can hold 2 upcoming bookings.</p>
        </section>
      </div>
    </>
  );
}
