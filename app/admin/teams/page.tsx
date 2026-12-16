'use client';
import { useMemo, useState } from 'react';
import { CircleAlert, Download, Lock, Search } from 'lucide-react';
import { AppShell, PageHead } from '@/components/AppShell';
import { Dialog, Figure, Patch, usePageTitle } from '@/components/ui';
import { useStore } from '@/lib/store';
import { MISSIONS, missionById } from '@/lib/data';
import { download, fmtDateTime, toCsv, until } from '@/lib/format';
import * as E from '@/lib/engine';

export default function TeamsAdmin() {
  usePageTitle('Teams');
  return <AppShell role="organizer"><Body /></AppShell>;
}

function Body() {
  const { state, act } = useStore();
  const [q, setQ] = useState('');
  const [onlyShort, setOnlyShort] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const { teamMin, teamMax } = state.settings;
  const locked = E.teamsLocked(state);
  const confirmed = state.people.filter((p) => p.status === 'confirmed');
  const solo = confirmed.filter((p) => !p.teamId);
  const short = state.teams.filter((t) => t.members.length < teamMin);
  const avg = state.teams.length ? (state.teams.reduce((a, t) => a + t.members.length, 0) / state.teams.length).toFixed(1) : '0';

  const rows = useMemo(() => state.teams
    .filter((t) => (!onlyShort || t.members.length < teamMin) && (!q.trim() || t.name.toLowerCase().includes(q.trim().toLowerCase())))
    .sort((a, b) => a.members.length - b.members.length || a.name.localeCompare(b.name)), [state.teams, q, onlyShort, teamMin]);

  const exportCsv = () => download('bramhacks-teams.csv', toCsv(state.teams.map((t) => ({
    team: t.name, mission: missionById(t.mission).short, table: t.table ?? '', size: t.members.length,
    members: t.members.map((id) => { const p = state.people.find((x) => x.id === id); return p ? `${p.first} ${p.last}` : id; }),
  }))));

  return (
    <>
      <PageHead title="Teams" sub={locked ? 'Team lists are locked. Rosters are final for judging.' : `Team lists lock ${fmtDateTime(state.settings.teamLockAt)}, in ${until(state.settings.teamLockAt, state.now)}. Lock early from here if you need to.`}
        actions={<>
          <button type="button" className="btn btn-ghost" onClick={exportCsv}><Download aria-hidden="true" /> Export</button>
          {!locked && <button type="button" className="btn btn-primary" onClick={() => setConfirm(true)}><Lock aria-hidden="true" /> Lock team lists now</button>}
        </>} />
      <div className="figures">
        <Figure label="Teams" value={state.teams.length} sub={`Average ${avg} people`} />
        <Figure label={`Below ${teamMin} people`} value={short.length} sub={short.length ? 'Need a member before lock' : 'All teams meet the rule'} />
        <Figure label="Confirmed without a team" value={solo.length} />
        <Figure label="Status" value={locked ? 'Locked' : 'Open'} />
      </div>

      <section className="card stack-s" aria-labelledby="mm-h">
        <h2 id="mm-h" style={{ fontSize: 19 }}>Teams per mission</h2>
        <div className="cards-2" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))' }}>
          {MISSIONS.map((m) => (
            <div key={m.id} className="row" style={{ flexWrap: 'nowrap' }}>
              <Patch mission={m.id} small />
              <span><b className="num" style={{ fontSize: 22 }}>{state.teams.filter((t) => t.mission === m.id).length}</b><br /><span className="tiny faint">{m.short}</span></span>
            </div>
          ))}
        </div>
      </section>

      {solo.length > 0 && !locked && (
        <div className="note note-warn"><CircleAlert aria-hidden="true" /><span>{solo.length} confirmed people have no team. Send them a reminder from Email and text using the segment &ldquo;Confirmed, no team yet&rdquo;, and point them to the 7 PM matching session in Hall B.</span></div>
      )}

      <div className="row-between">
        <div style={{ position: 'relative', minWidth: 260 }}>
          <label htmlFor="tq" className="sr">Search teams</label>
          <Search aria-hidden="true" style={{ position: 'absolute', left: 12, top: 13, width: 18, color: 'var(--ink-3)' }} />
          <input id="tq" className="input" style={{ paddingLeft: 38 }} placeholder="Search teams" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <label className="row small" style={{ gap: 8 }}><input type="checkbox" checked={onlyShort} onChange={(e) => setOnlyShort(e.target.checked)} style={{ width: 20, height: 20, accentColor: 'var(--brand)' }} /> Only teams below {teamMin}</label>
      </div>

      <div className="table-wrap">
        <table className="stack-table">
          <caption className="sr">Teams</caption>
          <thead><tr><th scope="col">Team</th><th scope="col">Mission</th><th scope="col">Members</th><th scope="col" className="num">Size</th><th scope="col">Table</th></tr></thead>
          <tbody>
            {rows.slice(0, 80).map((t) => {
              const ok = t.members.length >= teamMin && t.members.length <= teamMax;
              return (
                <tr key={t.id}>
                  <td data-l="Team"><b>{t.name}</b>{state.submissions.some((s) => s.teamId === t.id) && <span className="tag tag-go" style={{ marginLeft: 8 }}>Submitted</span>}</td>
                  <td data-l="Mission" className="small">{missionById(t.mission).short}</td>
                  <td data-l="Members" className="small">{t.members.map((id) => state.people.find((p) => p.id === id)?.first).join(', ')}</td>
                  <td data-l="Size" className="num"><span className={`tag ${ok ? 'tag-go' : 'tag-warn'}`}>{t.members.length}</span></td>
                  <td data-l="Table">
                    <label className="sr" htmlFor={`tb-${t.id}`}>Table for {t.name}</label>
                    <input id={`tb-${t.id}`} className="input mono" style={{ minHeight: 36, width: 88, padding: '4px 8px' }} defaultValue={t.table ?? ''} onBlur={(e) => { if (e.target.value !== (t.table ?? '')) act((s) => E.updateTeam(s, t.id, { table: e.target.value.toUpperCase() }), `Table saved for ${t.name}.`); }} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {rows.length > 80 && <p className="small faint">Showing 80 of {rows.length}. Search to narrow the list.</p>}

      <Dialog open={confirm} onClose={() => setConfirm(false)} title="Lock team lists now?"
        footer={<><button type="button" className="btn btn-ghost" onClick={() => setConfirm(false)}>Cancel</button><button type="button" className="btn btn-primary" onClick={() => { act((s) => E.lockTeamsNow(s), 'Team lists locked. Every member got a confirmation email.'); setConfirm(false); }}>Lock {state.teams.length} teams</button></>}>
        <p>Nobody can join, leave or create a team after this. Every member gets an email with their team and table. {short.length > 0 && <b>{short.length} teams have fewer than {teamMin} people.</b>} {solo.length > 0 && <>{solo.length} confirmed people have no team; staff place them at the help desk.</>}</p>
      </Dialog>
    </>
  );
}
