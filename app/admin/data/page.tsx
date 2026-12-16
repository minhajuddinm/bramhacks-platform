'use client';
import { useState } from 'react';
import { Download, ShieldCheck, Trash2 } from 'lucide-react';
import { AppShell, PageHead } from '@/components/AppShell';
import { Dialog, usePageTitle } from '@/components/ui';
import { useStore } from '@/lib/store';
import { RUBRIC, missionById } from '@/lib/data';
import { download, fmtDateTime, toCsv } from '@/lib/format';
import * as E from '@/lib/engine';

export default function DataAdmin() {
  usePageTitle('Data and privacy');
  return <AppShell role="organizer"><Body /></AppShell>;
}

function Body() {
  const { state, act } = useStore();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState('');
  const name = (id?: string) => state.teams.find((t) => t.id === id)?.name ?? '';
  const logExport = (what: string) => act((s) => { const n = structuredClone(s); E.log(n, 'export', `Exported ${what}`); return n; });

  const exports = [
    { id: 'people', label: 'Participants', sub: 'Contact, status, team, check-in. Excludes accessibility and dietary notes.', run: () => download('bramhacks-participants.csv', toCsv(state.people.map((p) => ({ code: p.code, first: p.first, last: p.last, email: p.email, phone: p.phone, status: p.status, wave: p.wave ?? '', team: name(p.teamId), level: p.level, school: p.school, first_hackathon: p.firstHackathon, sms_consent: p.smsConsent, photo_consent: p.photoConsent, checked_in: p.checkedInAt ? fmtDateTime(p.checkedInAt) : '' })))) },
    { id: 'catering', label: 'Catering and access', sub: 'Dietary and accessibility notes for confirmed people only. Share with the venue and caterer, nobody else.', run: () => download('bramhacks-catering-access.csv', toCsv(state.people.filter((p) => p.status === 'confirmed' && (p.dietary || p.access)).map((p) => ({ code: p.code, name: `${p.first} ${p.last}`, dietary: p.dietary, access: p.access, shirt: p.shirt })))) },
    { id: 'teams', label: 'Teams', sub: 'Name, mission, table and members.', run: () => download('bramhacks-teams.csv', toCsv(state.teams.map((t) => ({ team: t.name, mission: missionById(t.mission).short, table: t.table ?? '', members: t.members.map((id) => { const p = state.people.find((x) => x.id === id); return p ? `${p.first} ${p.last}` : id; }) })))) },
    { id: 'subs', label: 'Submissions', sub: 'Project title, links and deck file name.', run: () => download('bramhacks-submissions.csv', toCsv(state.submissions.map((s) => ({ team: name(s.teamId), title: s.title, tagline: s.tagline, repo: s.repo, video: s.video, deck: s.deck?.name ?? '', built_with: s.builtWith, submitted: fmtDateTime(s.submittedAt) })))) },
    { id: 'scores', label: 'Scores', sub: 'Every locked judge score with marks per criterion.', run: () => download('bramhacks-scores.csv', toCsv(state.scores.map((s) => ({ judge: state.judges.find((j) => j.id === s.judgeId)?.name ?? '', team: name(s.teamId), ...Object.fromEntries(RUBRIC.map((r) => [r.id, s.marks[r.id]])), weighted: E.weighted(s.marks).toFixed(1), note: s.note, locked: fmtDateTime(s.lockedAt) })))) },
    { id: 'log', label: 'Audit log', sub: 'Every wave, refill, lock, export and deletion with time.', run: () => download('bramhacks-audit-log.csv', toCsv(state.log.map((l) => ({ time: fmtDateTime(l.at), kind: l.kind, text: l.text })))) },
  ];

  return (
    <>
      <PageHead title="Data and privacy" sub="Exports for the City and the venue, plus the deletion step required after the event." />
      <div className="note note-go"><ShieldCheck aria-hidden="true" /><div><b>MFIPPA notice shown on the application form.</b> Data is stored in Canada (Supabase, Canada Central). Organizers see accessibility notes; judges, mentors and door staff do not. Retention: delete personal data 90 days after the event unless the City sets a different schedule.</div></div>
      <section className="stack-s" aria-labelledby="ex-h">
        <h2 id="ex-h" style={{ fontSize: 19 }}>Exports (CSV)</h2>
        <div className="cards-3">
          {exports.map((x) => (
            <div key={x.id} className="card stack-s">
              <h3 style={{ fontSize: 16 }}>{x.label}</h3>
              <p className="small faint grow">{x.sub}</p>
              <div><button type="button" className="btn btn-ghost btn-s" onClick={() => { x.run(); logExport(x.label.toLowerCase()); }}><Download aria-hidden="true" /> Download</button></div>
            </div>
          ))}
        </div>
      </section>
      <section className="stack-s" aria-labelledby="log-h">
        <h2 id="log-h" style={{ fontSize: 19 }}>Audit log</h2>
        <div className="table-wrap" style={{ maxHeight: 360, overflow: 'auto' }}>
          <table className="stack-table">
            <thead><tr><th scope="col">Time</th><th scope="col">Type</th><th scope="col">What happened</th></tr></thead>
            <tbody>{[...state.log].sort((a, b) => b.at - a.at).slice(0, 60).map((l) => <tr key={l.id}><td data-l="Time" className="num" style={{ whiteSpace: 'nowrap' }}>{fmtDateTime(l.at)}</td><td data-l="Type"><span className="tag">{l.kind}</span></td><td data-l="What">{l.text}</td></tr>)}</tbody>
          </table>
        </div>
      </section>
      <section className="card stack-s" style={{ borderColor: 'var(--stop)' }} aria-labelledby="del-h">
        <h2 id="del-h" style={{ fontSize: 19 }}>Delete personal data</h2>
        <p className="small">Wipes names, contact details, answers, dietary and accessibility notes, team chat and the message log. Counts, team names, projects and scores stay for the City's report. In this demo it only clears your browser copy.</p>
        <div><button type="button" className="btn btn-danger" onClick={() => { setTyped(''); setOpen(true); }}><Trash2 aria-hidden="true" /> Delete personal data</button></div>
      </section>
      <Dialog open={open} onClose={() => setOpen(false)} title="Delete all personal data?"
        footer={<><button type="button" className="btn btn-ghost" onClick={() => setOpen(false)}>Cancel</button><button type="button" className="btn btn-danger" disabled={typed !== 'DELETE'} onClick={() => { act((s) => E.deleteAll(s), 'Personal data deleted.'); setOpen(false); }}>Delete {state.people.length} records</button></>}>
        <p>You cannot undo this. Download the exports you need first.</p>
        <div className="field"><label htmlFor="del-typed">Type DELETE to confirm</label><input id="del-typed" className="input mono" autoComplete="off" value={typed} onChange={(e) => setTyped(e.target.value)} /></div>
      </Dialog>
    </>
  );
}
