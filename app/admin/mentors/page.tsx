'use client';
import { AppShell, PageHead } from '@/components/AppShell';
import { Figure, usePageTitle } from '@/components/ui';
import { useStore } from '@/lib/store';
import { ago, fmtDay, fmtTime } from '@/lib/format';
import * as E from '@/lib/engine';

export default function MentorsAdmin() {
  usePageTitle('Mentors and help desk');
  return <AppShell role="organizer"><Body /></AppShell>;
}

function Body() {
  const { state, act } = useStore();
  const open = E.openTickets(state);
  const waiting = open.filter((t) => !t.claimedBy);
  const resolved = state.tickets.filter((t) => t.resolvedAt && t.claimedAt);
  const avgWait = resolved.length ? Math.round(resolved.reduce((a, t) => a + (t.claimedAt! - t.createdAt), 0) / resolved.length / 60000) : 0;
  const booked = state.slots.filter((s) => s.teamId);
  const team = (id: string) => state.teams.find((t) => t.id === id)?.name ?? 'Team';
  const mentor = (id?: string) => state.mentors.find((m) => m.id === id)?.name ?? '';
  const toggle = (id: string) => act((s) => { const n = structuredClone(s); const m = n.mentors.find((x) => x.id === id); if (m) m.onShift = !m.onShift; return n; });

  return (
    <>
      <PageHead title="Mentors and help desk" sub="Teams ask for help from their portal. On-shift mentors see the queue on their phones and claim requests. Slack stays the backup channel for chat." />
      <div className="figures">
        <Figure label="Waiting for a mentor" value={waiting.length} sub={waiting[0] ? `Oldest ${ago(waiting[0].createdAt, state.now)}` : 'Queue is clear'} />
        <Figure label="Being helped" value={open.length - waiting.length} />
        <Figure label="Mentors on shift" value={`${state.mentors.filter((m) => m.onShift).length} / ${state.mentors.length}`} />
        <Figure label="Average wait" value={`${avgWait} min`} sub={`${resolved.length} requests closed`} />
      </div>
      <div className="layout-2-even">
        <section className="card stack" aria-labelledby="q-h">
          <h2 id="q-h" style={{ fontSize: 19 }}>Live queue</h2>
          {open.length ? (
            <ol className="list">
              {open.map((t) => (
                <li key={t.id} className="stack-s">
                  <div className="row-between"><b>{team(t.teamId)}</b><span className={`tag ${t.claimedBy ? 'tag-go' : 'tag-warn'}`}>{t.claimedBy ? `With ${mentor(t.claimedBy)}` : 'Waiting'}</span></div>
                  <span className="small">{t.topic}</span>
                  <span className="tiny faint">{t.skill} · {t.where} · {ago(t.createdAt, state.now)}</span>
                </li>
              ))}
            </ol>
          ) : <p className="faint">No open requests.</p>}
        </section>
        <section className="card stack" aria-labelledby="m-h">
          <h2 id="m-h" style={{ fontSize: 19 }}>Mentor roster</h2>
          <ul className="list">
            {state.mentors.map((m) => (
              <li key={m.id} className="row-between">
                <span><b>{m.name}</b><br /><span className="tiny faint">{m.org} · {m.skills.join(', ')}</span></span>
                <label className="check" style={{ margin: 0, flexShrink: 0 }}><input type="checkbox" checked={m.onShift} onChange={() => toggle(m.id)} /><span>On shift</span></label>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <section className="stack-s" aria-labelledby="b-h">
        <h2 id="b-h" style={{ fontSize: 19 }}>Office hour bookings ({booked.length})</h2>
        <div className="table-wrap">
          <table className="stack-table">
            <thead><tr><th scope="col">When</th><th scope="col">Mentor</th><th scope="col">Team</th><th scope="col">Topic</th></tr></thead>
            <tbody>
              {booked.sort((a, b) => a.start - b.start).map((s) => (
                <tr key={s.id}><td data-l="When" className="num">{fmtDay(s.start)} {fmtTime(s.start)}</td><td data-l="Mentor">{mentor(s.mentorId)}</td><td data-l="Team">{team(s.teamId!)}</td><td data-l="Topic">{s.topic}</td></tr>
              ))}
            </tbody>
          </table>
          {!booked.length && <p className="empty">No bookings yet.</p>}
        </div>
      </section>
    </>
  );
}
