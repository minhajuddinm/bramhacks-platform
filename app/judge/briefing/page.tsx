'use client';
import { CircleCheck } from 'lucide-react';
import { AppShell, PageHead } from '@/components/AppShell';
import { usePageTitle } from '@/components/ui';
import { useStore } from '@/lib/store';
import { RUBRIC } from '@/lib/data';

export default function Briefing() {
  usePageTitle('Judge briefing');
  return <AppShell role="judge"><Body /></AppShell>;
}

function Body() {
  const { state, session, act } = useStore();
  const jid = session?.judgeId ?? 'j1';
  const judge = state.judges.find((j) => j.id === jid);
  return (
    <>
      <PageHead title="Judge briefing" sub="In person Sunday 11:00 AM in the judges' room, 20 minutes, while teams finish submitting. Read this first if you cannot make it." />
      <div className="layout-2" style={{ alignItems: 'start' }}>
        <div className="prose card">
          <h2>How judging works</h2>
          <ol>
            <li>Submissions close Sunday at 11 AM. Organizers assign 3 judges to each project, spread evenly.</li>
            <li>Visit each team's table for a 5 minute demo and 2 minutes of questions. Open the code and video links if you need more.</li>
            <li>Mark each criterion from 1 to 5 on this site. When you submit, your score locks.</li>
            <li>Rounds run 11:30 AM to 2:30 PM, when scores close. Organizers check the top projects, then the panel picks winners per mission.</li>
          </ol>
          <h2>Conflicts of interest</h2>
          <p>If you know a team member personally, work with them, or advised them during the event, tell an organizer before you score. They will swap the project to another judge.</p>
          <h2>Fair scoring</h2>
          <ul>
            <li>Judge what the team built this weekend. Pre-existing code should be disclosed in the submission.</li>
            <li>A rough demo that works beats a polished one that does not.</li>
            <li>Check accessibility: can you use it with a keyboard? Is the text readable?</li>
            <li>Keep notes factual. Teams may ask for feedback after the event.</li>
          </ul>
        </div>
        <aside className="stack">
          <section className="card stack-s" aria-labelledby="rub-h">
            <h2 id="rub-h" style={{ fontSize: 19 }}>Rubric</h2>
            <ul className="list">
              {RUBRIC.map((r) => <li key={r.id}><b>{r.label}</b> <span className="tag num">{r.weight}%</span><br /><span className="small faint">{r.help}</span></li>)}
            </ul>
          </section>
          {judge?.briefed ? (
            <div className="note note-go"><CircleCheck aria-hidden="true" /><div>You confirmed you read the briefing.</div></div>
          ) : (
            <button type="button" className="btn btn-primary btn-block" onClick={() => act((s) => { const n = structuredClone(s); const j = n.judges.find((x) => x.id === jid); if (j) j.briefed = true; return n; }, 'Thanks. Organizers can see you are briefed.')}>I have read the briefing</button>
          )}
        </aside>
      </div>
    </>
  );
}
