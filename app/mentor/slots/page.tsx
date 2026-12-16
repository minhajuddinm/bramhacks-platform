'use client';
import { AppShell, PageHead } from '@/components/AppShell';
import { usePageTitle } from '@/components/ui';
import { useStore } from '@/lib/store';
import { fmtDay, fmtTime } from '@/lib/format';

export default function Slots() {
  usePageTitle('Office hours');
  return <AppShell role="mentor"><Body /></AppShell>;
}

function Body() {
  const { state, session } = useStore();
  const mid = session?.mentorId ?? 'm1';
  const slots = state.slots.filter((s) => s.mentorId === mid).sort((a, b) => a.start - b.start);
  const booked = slots.filter((s) => s.teamId).length;
  return (
    <>
      <PageHead title="Office hours" sub={`${booked} of ${slots.length} slots booked. Teams book from their portal; each team can hold 2 at a time.`} />
      <div className="table-wrap">
        <table className="stack-table">
          <thead><tr><th scope="col">When</th><th scope="col">Length</th><th scope="col">Team</th><th scope="col">Topic</th></tr></thead>
          <tbody>
            {slots.map((s) => {
              const t = state.teams.find((x) => x.id === s.teamId);
              return (
                <tr key={s.id}>
                  <td data-l="When" className="num">{fmtDay(s.start)} {fmtTime(s.start)}{s.start < state.now && <span className="tag" style={{ marginLeft: 6 }}>Past</span>}</td>
                  <td data-l="Length">{s.minutes} min</td>
                  <td data-l="Team">{t ? <b>{t.name}</b> : <span className="faint">Open</span>}{t?.table && <span className="tiny faint"> · table {t.table}</span>}</td>
                  <td data-l="Topic">{s.topic ?? ''}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!slots.length && <p className="empty">No slots set for you yet.</p>}
      </div>
    </>
  );
}
