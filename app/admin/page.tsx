'use client';
import Link from 'next/link';
import { ArrowRight, CircleAlert } from 'lucide-react';
import { AppShell, PageHead } from '@/components/AppShell';
import { Bar, Figure, Patch, usePageTitle } from '@/components/ui';
import { useStore } from '@/lib/store';
import { MISSIONS, SKILLS } from '@/lib/data';
import { ago, fmtDateTime, pct, until } from '@/lib/format';
import * as E from '@/lib/engine';

export default function AdminHome() {
  usePageTitle('Organizer overview');
  return <AppShell role="organizer"><Body /></AppShell>;
}

function Body() {
  const { state } = useStore();
  const c = E.counts(state);
  const cap = state.settings.capacity;
  const total = state.people.length;
  const confirmed = state.people.filter((p) => p.status === 'confirmed');
  const solo = confirmed.filter((p) => !p.teamId).length;
  const unanswered = state.questions.filter((q) => !q.answer).length;
  const waiting = E.openTickets(state).filter((t) => !t.claimedBy).length;
  const firstTimers = state.people.filter((p) => p.firstHackathon).length;

  const actions: { text: string; href: string; tone: 'warn' | 'brand' }[] = [];
  if (state.phase === 'applications') actions.push({ text: `Score applicants before the first wave. ${state.people.filter((p) => p.score === 0).length} have no review score.`, href: '/admin/applicants', tone: 'brand' });
  if (c.invited) actions.push({ text: `${c.invited} invitations waiting for an RSVP. ${state.people.filter((p) => p.status === 'invited' && p.rsvpBy && p.rsvpBy - state.now < 24 * E.HOUR).length} expire within 24 hours.`, href: '/admin/waves', tone: 'brand' });
  if (state.phase === 'event' && !E.teamsLocked(state)) actions.push({ text: `${solo} confirmed people have no team. Lists lock in ${until(state.settings.teamLockAt, state.now)}.`, href: '/admin/teams', tone: 'warn' });
  if (unanswered) actions.push({ text: `${unanswered} participant question${unanswered > 1 ? 's' : ''} waiting for an answer.`, href: '/admin/updates', tone: 'warn' });
  if (waiting) actions.push({ text: `${waiting} help request${waiting > 1 ? 's' : ''} in the mentor queue with nobody on them.`, href: '/admin/mentors', tone: 'warn' });
  if (state.phase === 'judging') {
    const need = state.assignments.length;
    actions.push({ text: `${state.scores.length} of ${need} judge reviews entered. Judging locks ${fmtDateTime(state.settings.judgingLocksAt)}.`, href: '/admin/judging', tone: 'brand' });
  }

  const missionCounts = MISSIONS.map((m) => ({ m, n: state.people.filter((p) => p.missions[0] === m.id).length }));
  const maxM = Math.max(1, ...missionCounts.map((x) => x.n));
  const skillCounts = SKILLS.map((k) => ({ k, n: state.people.filter((p) => p.skills.includes(k)).length })).sort((a, b) => b.n - a.n);
  const maxS = Math.max(1, ...skillCounts.map((x) => x.n));

  return (
    <>
      <PageHead title="Overview" sub={`BramHacks 2027 · ${fmtDateTime(state.now)}`} />
      <div className="figures">
        <Figure label="Applications" value={total} sub={`${pct(firstTimers, total)}% first-time hackers`} />
        <Figure label="Confirmed" value={c.confirmed} unit={`/ ${cap}`} sub={`${pct(c.confirmed, cap)}% of capacity`} />
        <Figure label="Waitlist" value={c.waitlisted} sub={c.invited ? `${c.invited} invites open` : 'No open invites'} />
        <Figure label="Checked in" value={c.checkedIn} sub={c.confirmed ? `${pct(c.checkedIn, c.confirmed)}% of confirmed` : 'Opens Friday 5 PM'} />
      </div>

      {actions.length > 0 && (
        <section className="card" aria-labelledby="todo-h">
          <div className="card-head"><h2 id="todo-h">Needs attention</h2></div>
          <ul className="list">
            {actions.map((a) => (
              <li key={a.text} className="row-between" style={{ flexWrap: 'nowrap' }}>
                <span className="row" style={{ flexWrap: 'nowrap', gap: 10 }}><CircleAlert aria-hidden="true" style={{ width: 18, flex: 'none', color: a.tone === 'warn' ? 'var(--warn)' : 'var(--brand-ink)' }} />{a.text}</span>
                <Link href={a.href} className="btn btn-quiet btn-s">Open <ArrowRight aria-hidden="true" /></Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card stack-s" aria-labelledby="funnel-h">
        <h2 id="funnel-h" style={{ fontSize: 19 }}>Where every applicant stands</h2>
        <Bar label="Applicant status" parts={[
          { name: 'Confirmed', value: c.confirmed, cls: 'go' },
          { name: 'Invited', value: c.invited },
          { name: 'Waitlist', value: c.waitlisted, cls: 'warn' },
          { name: 'Not yet reviewed', value: c.applied, cls: 'muted' },
          { name: 'Declined or expired', value: c.declined + c.expired + c.withdrawn, cls: 'flare' },
        ]} />
      </section>

      <div className="layout-2-even">
        <section className="card" aria-labelledby="mis-h">
          <div className="card-head"><h2 id="mis-h">Top mission choice</h2><span className="small faint">All applicants</span></div>
          <ul className="list">
            {missionCounts.map(({ m, n }) => (
              <li key={m.id} className="row" style={{ flexWrap: 'nowrap' }}>
                <Patch mission={m.id} small />
                <div className="grow stack-s" style={{ gap: 4 }}>
                  <div className="row-between"><span className="small" style={{ fontWeight: 600 }}>{m.name}</span><span className="num small">{n}</span></div>
                  <div className="bar" aria-hidden="true"><i style={{ width: `${(n / maxM) * 100}%`, background: `var(${m.hue})` }} /></div>
                </div>
              </li>
            ))}
          </ul>
        </section>
        <section className="card" aria-labelledby="sk-h">
          <div className="card-head"><h2 id="sk-h">Skills survey</h2><span className="small faint">People who picked each skill</span></div>
          <table>
            <caption className="sr">Number of applicants per skill</caption>
            <tbody>
              {skillCounts.map(({ k, n }) => (
                <tr key={k}>
                  <th scope="row" style={{ fontWeight: 600, fontSize: 14, background: 'none', padding: '6px 8px 6px 0', width: '38%', position: 'static' }}>{k}</th>
                  <td style={{ padding: '6px 0' }}><div className="bar" aria-hidden="true"><i style={{ width: `${(n / maxS) * 100}%` }} /></div></td>
                  <td className="num" style={{ padding: '6px 0 6px 10px', width: 48 }}>{n}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      <section className="card" aria-labelledby="log-h">
        <div className="card-head"><h2 id="log-h">Activity</h2><Link href="/admin/data" className="small">Full audit log</Link></div>
        <ul className="list">
          {[...state.log].sort((a, b) => b.at - a.at).slice(0, 8).map((l) => (
            <li key={l.id} className="row-between" style={{ flexWrap: 'nowrap' }}>
              <span className="row" style={{ gap: 10, flexWrap: 'nowrap' }}><span className="tag tag-plain">{l.kind}</span>{l.text}</span>
              <span className="tiny faint" style={{ whiteSpace: 'nowrap' }}>{ago(l.at, state.now)}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
