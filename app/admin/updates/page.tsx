'use client';
import { useState } from 'react';
import { Megaphone, Pin } from 'lucide-react';
import { AppShell, PageHead } from '@/components/AppShell';
import { Field, Tabs, usePageTitle } from '@/components/ui';
import { useStore } from '@/lib/store';
import { ago } from '@/lib/format';
import * as E from '@/lib/engine';
import type { Announcement } from '@/lib/types';

const AUD: { id: Announcement['audience']; label: string }[] = [
  { id: 'everyone', label: 'Everyone' }, { id: 'participants', label: 'Participants' }, { id: 'mentors', label: 'Mentors' }, { id: 'judges', label: 'Judges' },
];

export default function UpdatesAdmin() {
  usePageTitle('Announcements and Q&A');
  return <AppShell role="organizer"><Body /></AppShell>;
}

function Body() {
  const { state } = useStore();
  const open = state.questions.filter((q) => !q.answer);
  const [tab, setTab] = useState<'post' | 'qa'>(open.length ? 'qa' : 'post');
  return (
    <>
      <PageHead title="Announcements and Q&A" sub="Posts show in every portal at once. Pinned posts stay at the top. For urgent changes, follow up with a text from Messages." />
      <Tabs label="Sections" value={tab} onChange={setTab} tabs={[{ id: 'post', label: 'Announcements', count: state.announcements.length }, { id: 'qa', label: 'Questions to answer', count: open.length }]} />
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === 'post' ? <Post /> : <Answer />}
      </div>
    </>
  );
}

function Post() {
  const { state, act } = useStore();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [aud, setAud] = useState<Announcement['audience']>('everyone');
  const [pinned, setPinned] = useState(false);
  const [err, setErr] = useState<{ title?: string; body?: string }>({});
  const list = [...state.announcements].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.at - a.at);

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    const er = { title: title.trim() ? undefined : 'Add a title.', body: body.trim() ? undefined : 'Write the announcement.' };
    setErr(er);
    if (er.title || er.body) { document.getElementById(er.title ? 'a-title' : 'a-body')?.focus(); return; }
    act((s) => E.announce(s, title.trim(), body.trim(), aud, pinned, 'Organizers'), 'Announcement posted.');
    setTitle(''); setBody(''); setPinned(false);
  };

  return (
    <div className="layout-2">
      <form className="card stack" onSubmit={send} noValidate aria-labelledby="new-h">
        <h2 id="new-h" style={{ fontSize: 19 }}>New announcement</h2>
        <Field id="a-title" label="Title" error={err.title}>{(a) => <input id={a.id} aria-describedby={a.describedBy} aria-invalid={a.invalid} className="input" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={80} />}</Field>
        <Field id="a-body" label="Message" hint="Plain words. Say what changed, where and when." error={err.body}>{(a) => <textarea id={a.id} aria-describedby={a.describedBy} aria-invalid={a.invalid} className="textarea" rows={5} value={body} onChange={(e) => setBody(e.target.value)} />}</Field>
        <Field id="a-aud" label="Who sees it">{(a) => <select id={a.id} className="select" value={aud} onChange={(e) => setAud(e.target.value as Announcement['audience'])}>{AUD.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select>}</Field>
        <label className="check"><input type="checkbox" checked={pinned} onChange={(e) => setPinned(e.target.checked)} /><span>Pin to the top</span></label>
        <div><button type="submit" className="btn btn-primary"><Megaphone aria-hidden="true" /> Post announcement</button></div>
      </form>
      <section className="stack" aria-labelledby="posted-h">
        <h2 id="posted-h" style={{ fontSize: 19 }}>Posted</h2>
        {list.map((a) => (
          <article key={a.id} className="card card-tight stack-s">
            <div className="row-between"><h3 style={{ fontSize: 16 }}>{a.pinned && <Pin aria-label="Pinned" style={{ width: 16, verticalAlign: '-2px', marginRight: 6 }} />}{a.title}</h3><span className="tag">{AUD.find((x) => x.id === a.audience)?.label}</span></div>
            <p className="small">{a.body}</p>
            <p className="tiny faint">{a.author} · {ago(a.at, state.now)}</p>
          </article>
        ))}
      </section>
    </div>
  );
}

function Answer() {
  const { state, act } = useStore();
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const qs = [...state.questions].sort((a, b) => Number(!!a.answer) - Number(!!b.answer) || b.votes.length - a.votes.length);
  const who = (id: string) => { const p = state.people.find((x) => x.id === id); return p ? `${p.first} ${p.last[0]}.` : 'Participant'; };
  return (
    <div className="stack">
      {qs.map((q) => (
        <article key={q.id} className="card stack-s">
          <div className="row-between"><p style={{ fontWeight: 600 }}>{q.body}</p><span className="tag num">{q.votes.length} votes</span></div>
          <p className="tiny faint">{who(q.authorId)} · {ago(q.at, state.now)}</p>
          {q.answer ? (
            <div className="note note-go small"><b>Answered by {q.answeredBy}:</b> {q.answer}</div>
          ) : (
            <form className="stack-s" onSubmit={(e) => { e.preventDefault(); const t = (drafts[q.id] ?? '').trim(); if (!t) return; act((s) => E.answer(s, q.id, t, 'Organizers'), 'Answer posted. Everyone can see it.'); setDrafts((d) => ({ ...d, [q.id]: '' })); }}>
              <label htmlFor={`ans-${q.id}`} className="small" style={{ fontWeight: 700 }}>Your answer</label>
              <textarea id={`ans-${q.id}`} className="textarea" rows={2} value={drafts[q.id] ?? ''} onChange={(e) => setDrafts((d) => ({ ...d, [q.id]: e.target.value }))} />
              <div><button type="submit" className="btn btn-primary btn-s" disabled={!(drafts[q.id] ?? '').trim()}>Post answer</button></div>
            </form>
          )}
        </article>
      ))}
    </div>
  );
}
