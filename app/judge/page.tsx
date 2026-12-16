'use client';
import { useState } from 'react';
import { CircleCheck, ExternalLink, FileText, Lock } from 'lucide-react';
import Link from 'next/link';
import { AppShell, PageHead } from '@/components/AppShell';
import { Patch, usePageTitle } from '@/components/ui';
import { useStore } from '@/lib/store';
import { RUBRIC, missionById } from '@/lib/data';
import { fmtDateTime, fmtTime } from '@/lib/format';
import * as E from '@/lib/engine';

export default function Judge() {
  usePageTitle('Judging');
  return <AppShell role="judge"><Body /></AppShell>;
}

function Body() {
  const { state, session } = useStore();
  const jid = session?.judgeId ?? 'j1';
  const judge = state.judges.find((j) => j.id === jid);
  const mine = state.assignments.filter((a) => a.judgeId === jid).map((a) => a.teamId);
  const [sel, setSel] = useState<string | null>(null);
  const current = sel ?? mine.find((t) => !state.scores.some((s) => s.judgeId === jid && s.teamId === t)) ?? mine[0];
  const done = state.scores.filter((s) => s.judgeId === jid).length;

  if (!mine.length) {
    return (
      <>
        <PageHead title={`Hi ${judge?.name.split(' ')[0] ?? ''}`} sub="Your projects appear here once organizers assign judges, usually right after submissions close Sunday at 11 AM." />
        <div className="card stack-s">
          <p>No projects assigned yet.</p>
          <p className="small faint">To see a full judging round in this demo, switch the phase in the top bar to Judging.</p>
          {!judge?.briefed && <div><Link className="btn btn-primary" href="/judge/briefing">Read the briefing</Link></div>}
        </div>
      </>
    );
  }

  return (
    <>
      <PageHead title="Your projects" sub={`${done} of ${mine.length} scored. Scores lock when you submit. ${state.settings.judgingClosed ? 'Judging is closed.' : `Judging closes ${fmtDateTime(state.settings.judgingLocksAt)}.`}`} />
      {!judge?.briefed && <div className="note note-warn"><FileText aria-hidden="true" /><div>Read the <Link href="/judge/briefing">briefing and rubric</Link> before you score.</div></div>}
      <div className="layout-2" style={{ alignItems: 'start' }}>
        <nav aria-label="Assigned projects" className="card card-tight">
          <ul className="list">
            {mine.map((tid) => {
              const sub = state.submissions.find((s) => s.teamId === tid);
              const scored = state.scores.some((s) => s.judgeId === jid && s.teamId === tid);
              return (
                <li key={tid}>
                  <button type="button" className="list-btn" aria-current={current === tid ? 'true' : undefined} onClick={() => setSel(tid)}>
                    <span className="row-between" style={{ width: '100%' }}>
                      <span><b>{sub?.title ?? 'Project'}</b><br /><span className="tiny faint">{state.teams.find((t) => t.id === tid)?.name}</span></span>
                      {scored ? <CircleCheck aria-label="Scored" style={{ color: 'var(--go)', width: 20, flexShrink: 0 }} /> : <span className="tag tag-warn">To score</span>}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
        {current && <ScoreCard key={current} teamId={current} judgeId={jid} />}
      </div>
    </>
  );
}

function ScoreCard({ teamId, judgeId }: { teamId: string; judgeId: string }) {
  const { state, act } = useStore();
  const sub = state.submissions.find((s) => s.teamId === teamId);
  const team = state.teams.find((t) => t.id === teamId);
  const locked = state.scores.find((s) => s.judgeId === judgeId && s.teamId === teamId);
  const [marks, setMarks] = useState<Record<string, number>>(locked?.marks ?? {});
  const [note, setNote] = useState(locked?.note ?? '');
  const [err, setErr] = useState('');
  const complete = RUBRIC.every((r) => marks[r.id]);
  const closed = state.settings.judgingClosed;
  const ro = !!locked || closed;

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    const miss = RUBRIC.find((r) => !marks[r.id]);
    if (miss) { setErr(`Give a mark for ${miss.label}.`); document.querySelector<HTMLInputElement>(`input[name="r-${miss.id}"]`)?.focus(); return; }
    setErr('');
    act((s) => E.scoreProject(s, judgeId, teamId, marks, note), 'Score submitted and locked.');
  };

  if (!sub) return <div className="card">This team has not submitted.</div>;
  return (
    <form className="card stack" onSubmit={save} aria-labelledby="proj-h" noValidate>
      <div className="row" style={{ flexWrap: 'nowrap', alignItems: 'start' }}>
        {team && <Patch mission={team.mission} small />}
        <div>
          <h2 id="proj-h" style={{ fontSize: 22 }}>{sub.title}</h2>
          <p className="small">{sub.tagline}</p>
          <p className="tiny faint">{team?.name} · {team ? missionById(team.mission).name : ''} · table {team?.table ?? 'TBD'} · submitted {fmtTime(sub.submittedAt)}</p>
        </div>
      </div>
      <div className="row">
        <a className="btn btn-ghost btn-s" href={sub.repo} target="_blank" rel="noreferrer">Code <ExternalLink aria-hidden="true" /><span className="sr-only">(opens in a new tab)</span></a>
        <a className="btn btn-ghost btn-s" href={sub.video} target="_blank" rel="noreferrer">Demo video <ExternalLink aria-hidden="true" /><span className="sr-only">(opens in a new tab)</span></a>
        {sub.deck && <span className="tag">Deck: {sub.deck.name}</span>}
      </div>
      {locked && <div className="note note-go"><Lock aria-hidden="true" /><div>You submitted this score at {fmtTime(locked.lockedAt)}. It counts {E.weighted(locked.marks).toFixed(1)} out of 100. Ask an organizer if you need it reopened.</div></div>}
      {err && <div className="note note-warn" role="alert">{err}</div>}
      {RUBRIC.map((r) => (
        <fieldset key={r.id} disabled={ro}>
          <legend><b>{r.label}</b> <span className="faint small">({r.weight}%)</span></legend>
          <p className="hint" id={`h-${r.id}`}>{r.help}</p>
          <div className="rate" aria-describedby={`h-${r.id}`}>
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n}><input type="radio" name={`r-${r.id}`} value={n} checked={marks[r.id] === n} onChange={() => setMarks((m) => ({ ...m, [r.id]: n }))} /><span>{n}<span className="sr-only"> out of 5</span></span></label>
            ))}
          </div>
          <div className="rate-ends" aria-hidden="true"><span>Weak</span><span>Excellent</span></div>
        </fieldset>
      ))}
      <div className="field">
        <label htmlFor="note">Note for organizers <span className="faint" style={{ fontWeight: 500 }}>(optional)</span></label>
        <textarea id="note" className="textarea" rows={3} value={note} onChange={(e) => setNote(e.target.value)} disabled={ro} />
      </div>
      {!ro && (
        <div className="row-between">
          <span className="small num">{complete ? `Score: ${E.weighted(marks).toFixed(1)} / 100` : `${RUBRIC.filter((r) => marks[r.id]).length} of ${RUBRIC.length} marked`}</span>
          <button type="submit" className="btn btn-primary"><Lock aria-hidden="true" /> Submit and lock</button>
        </div>
      )}
    </form>
  );
}
