'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { CircleAlert, CircleCheck, FileText, GitBranch, Lock, Video } from 'lucide-react';
import { AppShell, PageHead } from '@/components/AppShell';
import { Field, usePageTitle } from '@/components/ui';
import { NeedsConfirmed, useMine } from '@/components/participant';
import { useStore } from '@/lib/store';
import { fmtDateTime, until } from '@/lib/format';
import * as E from '@/lib/engine';

const TECH = ['React', 'Next.js', 'Python', 'Flask', 'Node.js', 'Flutter', 'Swift', 'Arduino', 'Raspberry Pi', 'Supabase', 'Firebase', 'TensorFlow', 'QGIS', 'Unity'];

export default function SubmitPage() {
  usePageTitle('Submit project');
  return <AppShell role="participant"><Body /></AppShell>;
}

function Body() {
  const { state, act } = useStore();
  const { me, team } = useMine();
  const existing = team ? state.submissions.find((s) => s.teamId === team.id) : undefined;
  const [f, setF] = useState({ title: '', tagline: '', repo: '', video: '', builtWith: [] as string[], deck: undefined as { name: string; size: number } | undefined });
  const [err, setErr] = useState<Record<string, string>>({});

  useEffect(() => {
    if (existing) setF({ title: existing.title, tagline: existing.tagline, repo: existing.repo, video: existing.video, builtWith: existing.builtWith, deck: existing.deck });
  }, [existing?.submittedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!me || me.status !== 'confirmed') return <><PageHead title="Submit project" /><NeedsConfirmed me={me} what="Project submission" /></>;
  if (!team) return <><PageHead title="Submit project" /><div className="note note-warn"><CircleAlert aria-hidden="true" /><span>Join a team first. Each team submits one project. <Link href="/me/team">Go to my team</Link>.</span></div></>;

  const closed = state.now > state.settings.submitBy;
  const check = () => {
    const e: Record<string, string> = {};
    if (!f.title.trim()) e.title = 'Give the project a title.';
    if (!/^https:\/\/\S+$/.test(f.repo)) e.repo = 'Paste a link that starts with https://, for example your GitHub repo.';
    if (!/^https:\/\/\S+$/.test(f.video)) e.video = 'Paste a link that starts with https://, for example YouTube or Google Drive.';
    if (!f.deck) e.deck = 'Upload your pitch deck as a PDF or PowerPoint file.';
    setErr(e);
    if (Object.keys(e).length) requestAnimationFrame(() => (document.querySelector('[aria-invalid="true"]') as HTMLElement | null)?.focus());
    return !Object.keys(e).length;
  };

  return (
    <>
      <PageHead title="Submit project" sub={closed ? `Submissions closed ${fmtDateTime(state.settings.submitBy)}.` : `Due ${fmtDateTime(state.settings.submitBy)}, in ${until(state.settings.submitBy, state.now)}. Anyone on ${team.name} can submit and edit until then.`} />
      {existing && <div className="note note-go"><CircleCheck aria-hidden="true" /><span>{team.name} submitted <b>{existing.title}</b> on {fmtDateTime(existing.submittedAt)}. {closed ? 'Judges have it now.' : 'You can still edit it.'}</span></div>}
      {closed && !existing && <div className="note note-stop"><Lock aria-hidden="true" /><span>Submissions are closed and {team.name} did not submit. Talk to the help desk.</span></div>}

      <form className="layout-2" noValidate onSubmit={(e) => {
        e.preventDefault();
        if (!check()) return;
        act((s) => E.submit(s, team.id, { title: f.title.trim(), tagline: f.tagline.trim(), repo: f.repo.trim(), video: f.video.trim(), deck: f.deck, builtWith: f.builtWith }), existing ? 'Submission updated.' : 'Project submitted. Judges see it after submissions close.');
      }}>
        <fieldset className="card stack" disabled={closed}>
          <legend className="sr">Project details</legend>
          <Field label="Project title" error={err.title}>{(a) => <input id={a.id} aria-describedby={a.describedBy} aria-invalid={a.invalid} className="input" maxLength={60} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />}</Field>
          <Field label="One-line description" optional hint="Judges see this first.">{(a) => <input id={a.id} aria-describedby={a.describedBy} className="input" maxLength={140} value={f.tagline} onChange={(e) => setF({ ...f, tagline: e.target.value })} />}</Field>
          <Field label="Code repository link" hint="Public GitHub, GitLab or Bitbucket link." error={err.repo}>{(a) => <input id={a.id} aria-describedby={a.describedBy} aria-invalid={a.invalid} className="input" type="url" inputMode="url" placeholder="https://github.com/your-team/project" value={f.repo} onChange={(e) => setF({ ...f, repo: e.target.value })} />}</Field>
          <Field label="Demo video link" hint="Three minutes or less. Unlisted YouTube or a shared Google Drive file works." error={err.video}>{(a) => <input id={a.id} aria-describedby={a.describedBy} aria-invalid={a.invalid} className="input" type="url" inputMode="url" placeholder="https://youtu.be/..." value={f.video} onChange={(e) => setF({ ...f, video: e.target.value })} />}</Field>
          <Field label="Pitch deck" hint="PDF or PowerPoint, up to 25 MB. Stored in Canada." error={err.deck}>{(a) => (
            <div className="row">
              <input id={a.id} aria-describedby={a.describedBy} aria-invalid={a.invalid} type="file" accept=".pdf,.ppt,.pptx,application/pdf" className="input" style={{ maxWidth: 380 }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  if (file.size > 25 * 1024 * 1024) { setErr({ ...err, deck: 'That file is over 25 MB. Export a smaller PDF.' }); return; }
                  setErr({ ...err, deck: '' });
                  setF({ ...f, deck: { name: file.name, size: file.size } });
                }} />
              {f.deck && <span className="small row" style={{ gap: 6 }}><FileText aria-hidden="true" style={{ width: 16 }} /> {f.deck.name} ({Math.max(1, Math.round(f.deck.size / 1024))} KB)</span>}
            </div>
          )}</Field>
          <fieldset>
            <legend>Built with</legend>
            <div className="chips">
              {TECH.map((t) => <button key={t} type="button" className="chip" aria-pressed={f.builtWith.includes(t)} onClick={() => setF({ ...f, builtWith: f.builtWith.includes(t) ? f.builtWith.filter((x) => x !== t) : [...f.builtWith, t] })}>{t}</button>)}
            </div>
          </fieldset>
          <div><button type="submit" className="btn btn-primary">{existing ? 'Save changes' : 'Submit project'}</button></div>
        </fieldset>

        <aside className="stack">
          <div className="card stack-s">
            <h2 style={{ fontSize: 18 }}>What judges score</h2>
            <p className="small muted">Impact for Brampton 30%, technical execution 25%, design and accessibility 15%, fit to the mission 15%, pitch 15%. Three judges score each project.</p>
            <Link href="/handbook#rules" className="small">Read the rules</Link>
          </div>
          <div className="card stack-s">
            <h2 style={{ fontSize: 18 }}>Checklist</h2>
            <ul className="list small">
              <li className="row" style={{ gap: 8 }}><GitBranch aria-hidden="true" style={{ width: 16 }} /> Repo is public and has a README</li>
              <li className="row" style={{ gap: 8 }}><Video aria-hidden="true" style={{ width: 16 }} /> Video shows the product working, with captions if you can</li>
              <li className="row" style={{ gap: 8 }}><FileText aria-hidden="true" style={{ width: 16 }} /> Deck names the problem, the users and what you built</li>
            </ul>
          </div>
        </aside>
      </form>
    </>
  );
}
