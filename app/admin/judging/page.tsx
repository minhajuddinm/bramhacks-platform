'use client';
import { useState } from 'react';
import { Download, Gavel, Lock, Shuffle } from 'lucide-react';
import { AppShell, PageHead } from '@/components/AppShell';
import { Dialog, Figure, Patch, Tabs, usePageTitle } from '@/components/ui';
import { useStore } from '@/lib/store';
import { RUBRIC, missionById } from '@/lib/data';
import { download, fmtDateTime, toCsv, until } from '@/lib/format';
import * as E from '@/lib/engine';

export default function JudgingAdmin() {
  usePageTitle('Judging');
  return <AppShell role="organizer"><Body /></AppShell>;
}

function Body() {
  const { state, act } = useStore();
  const [tab, setTab] = useState('board');
  const [closeOpen, setCloseOpen] = useState(false);
  const closed = state.settings.judgingClosed;
  const board = E.leaderboard(state);
  const needed = state.assignments.length;
  const done = state.scores.length;
  const briefed = state.judges.filter((j) => j.briefed).length;
  const unassigned = state.submissions.filter((s) => state.assignments.filter((a) => a.teamId === s.teamId).length < 3).length;

  const toggleBriefed = (id: string) => act((s) => {
    const n = structuredClone(s);
    const j = n.judges.find((x) => x.id === id);
    if (j) j.briefed = !j.briefed;
    return n;
  });

  const exportCsv = () => download('bramhacks-results.csv', toCsv(board.map((r, i) => ({
    rank: i + 1, team: r.team?.name ?? '', project: r.sub.title, mission: r.team ? missionById(r.team.mission).short : '',
    score: r.total.toFixed(1), judges_scored: r.n, judges_assigned: r.need, repo: r.sub.repo, video: r.sub.video,
  }))));

  return (
    <>
      <PageHead title="Judging" sub={closed ? 'Judging is closed. Scores are final.' : `Each project gets 3 judges. Scores lock once a judge submits. Judging closes ${fmtDateTime(state.settings.judgingLocksAt)}${state.now < state.settings.judgingLocksAt ? `, in ${until(state.settings.judgingLocksAt, state.now)}` : ''}.`}
        actions={<>
          <button type="button" className="btn btn-ghost" onClick={exportCsv}><Download aria-hidden="true" /> Export results</button>
          {!closed && <button type="button" className="btn btn-ghost" onClick={() => act((s) => E.assignJudges(s, 3), 'Judges assigned.')} disabled={!state.submissions.length}><Shuffle aria-hidden="true" /> Assign judges</button>}
          {!closed && <button type="button" className="btn btn-primary" onClick={() => setCloseOpen(true)}><Lock aria-hidden="true" /> Close judging</button>}
        </>} />
      <div className="figures">
        <Figure label="Projects submitted" value={state.submissions.length} sub={`${state.teams.length} teams`} />
        <Figure label="Scores in" value={`${done} / ${needed || 0}`} sub={needed ? `${Math.round((done / needed) * 100)}% done` : 'Assign judges first'} />
        <Figure label="Judges briefed" value={`${briefed} / ${state.judges.length}`} />
        <Figure label="Projects short of judges" value={unassigned} />
      </div>

      <Tabs label="Judging views" value={tab} onChange={setTab} tabs={[{ id: 'board', label: 'Leaderboard' }, { id: 'judges', label: 'Judges' }, { id: 'rubric', label: 'Rubric' }]} />

      {tab === 'board' && (
        <div className="table-wrap" role="tabpanel" id="panel-board" aria-labelledby="tab-board">
          <table className="stack-table">
            <caption className="sr-only">Projects ranked by average weighted score out of 100</caption>
            <thead><tr><th scope="col">Rank</th><th scope="col">Project</th><th scope="col">Mission</th><th scope="col" className="num">Score</th><th scope="col">Judges</th></tr></thead>
            <tbody>
              {board.map((r, i) => (
                <tr key={r.sub.teamId}>
                  <td data-l="Rank" className="num"><b>{r.n ? i + 1 : '–'}</b></td>
                  <td data-l="Project"><b>{r.sub.title}</b><br /><span className="tiny faint">{r.team?.name} · {r.sub.tagline}</span></td>
                  <td data-l="Mission">{r.team && <span className="row" style={{ flexWrap: 'nowrap', gap: 8 }}><Patch mission={r.team.mission} small />{missionById(r.team.mission).short}</span>}</td>
                  <td data-l="Score" className="num"><b style={{ fontSize: 18 }}>{r.n ? r.total.toFixed(1) : '–'}</b></td>
                  <td data-l="Judges"><span className={`tag ${r.n >= r.need && r.need ? 'tag-go' : r.need ? 'tag-warn' : 'tag-stop'}`}>{r.n} of {r.need || 0}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
          {!board.length && <p className="empty">No projects submitted yet. Switch the demo to the judging phase to see scores.</p>}
        </div>
      )}

      {tab === 'judges' && (
        <div className="table-wrap" role="tabpanel" id="panel-judges" aria-labelledby="tab-judges">
          <table className="stack-table">
            <thead><tr><th scope="col">Judge</th><th scope="col">Assigned</th><th scope="col">Scored</th><th scope="col">Briefing</th></tr></thead>
            <tbody>
              {state.judges.map((j) => {
                const a = state.assignments.filter((x) => x.judgeId === j.id).length;
                const s = state.scores.filter((x) => x.judgeId === j.id).length;
                return (
                  <tr key={j.id}>
                    <td data-l="Judge"><b>{j.name}</b><br /><span className="tiny faint">{j.org}</span></td>
                    <td data-l="Assigned" className="num">{a}</td>
                    <td data-l="Scored" className="num">{s}</td>
                    <td data-l="Briefing">
                      <label className="check" style={{ margin: 0 }}>
                        <input type="checkbox" checked={j.briefed} onChange={() => toggleBriefed(j.id)} />
                        <span>{j.briefed ? 'Attended' : 'Not yet'}</span>
                      </label>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'rubric' && (
        <section className="card stack" role="tabpanel" id="panel-rubric" aria-labelledby="tab-rubric">
          <p>Judges mark each criterion from 1 to 5. The score out of 100 is the weighted average across a project's judges. Judges see the same text on their scoring screen.</p>
          <div className="table-wrap">
            <table>
              <thead><tr><th scope="col">Criterion</th><th scope="col" className="num">Weight</th><th scope="col">What judges look for</th></tr></thead>
              <tbody>{RUBRIC.map((r) => <tr key={r.id}><td><b>{r.label}</b></td><td className="num">{r.weight}%</td><td>{r.help}</td></tr>)}</tbody>
            </table>
          </div>
          <p className="small faint">Briefing: Sunday 11:30 AM in the judges' room, 20 minutes. Covers the rubric, conflicts of interest and how to score on a phone.</p>
        </section>
      )}

      <Dialog open={closeOpen} onClose={() => setCloseOpen(false)} title="Close judging?"
        footer={<><button type="button" className="btn btn-ghost" onClick={() => setCloseOpen(false)}>Keep it open</button><button type="button" className="btn btn-primary" onClick={() => { act((s) => { const n = structuredClone(s); n.settings.judgingClosed = true; E.log(n, 'judging', 'Judging closed'); return n; }, 'Judging closed. Results are final.'); setCloseOpen(false); }}><Gavel aria-hidden="true" /> Close judging</button></>}>
        <p>Judges can no longer submit scores. {needed - done > 0 ? `${needed - done} assigned reviews are still missing.` : 'All assigned reviews are in.'} The leaderboard becomes final.</p>
      </Dialog>
    </>
  );
}
