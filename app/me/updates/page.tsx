'use client';
import { useState } from 'react';
import { ChevronUp, Megaphone, Pin } from 'lucide-react';
import { AppShell, PageHead } from '@/components/AppShell';
import { Field, Tabs, usePageTitle } from '@/components/ui';
import { useMine } from '@/components/participant';
import { useStore } from '@/lib/store';
import { ago } from '@/lib/format';
import * as E from '@/lib/engine';

export default function UpdatesPage() {
  usePageTitle('Updates and Q&A');
  return <AppShell role="participant"><Body /></AppShell>;
}

function Body() {
  const { state, act } = useStore();
  const { me } = useMine();
  const [tab, setTab] = useState<'news' | 'qa'>('news');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<'top' | 'new'>('top');
  const news = state.announcements.filter((a) => a.audience === 'everyone' || a.audience === 'participants').sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.at - a.at);
  const qs = [...state.questions].sort((a, b) => (sort === 'top' ? b.votes.length - a.votes.length : 0) || b.at - a.at);
  if (!me) return null;

  return (
    <>
      <PageHead title="Updates and Q&A" sub="Announcements from organizers, and answers to questions everyone can see." />
      <Tabs label="Sections" value={tab} onChange={setTab} tabs={[{ id: 'news', label: 'Announcements', count: news.length }, { id: 'qa', label: 'Questions', count: state.questions.length }]} />
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === 'news' ? (
          <ul className="list" style={{ maxWidth: 760 }}>
            {news.map((a) => (
              <li key={a.id} className="stack-s">
                <div className="row" style={{ gap: 8 }}>
                  {a.pinned ? <Pin aria-label="Pinned" style={{ width: 16, color: 'var(--flare)' }} /> : <Megaphone aria-hidden="true" style={{ width: 16 }} />}
                  <h2 style={{ fontSize: 18 }}>{a.title}</h2>
                </div>
                <p>{a.body}</p>
                <p className="tiny faint">{a.author} · {ago(a.at, state.now)}</p>
              </li>
            ))}
            {news.length === 0 && <li className="muted">No announcements yet.</li>}
          </ul>
        ) : (
          <div className="layout-2">
            <div className="stack">
              <div className="row-between">
                <span className="small faint">{state.questions.filter((x) => !x.answer).length} waiting for an answer</span>
                <label className="row small" style={{ gap: 8 }}>Sort
                  <select className="select" style={{ minHeight: 38, width: 'auto' }} value={sort} onChange={(e) => setSort(e.target.value as 'top' | 'new')}><option value="top">Most votes</option><option value="new">Newest</option></select>
                </label>
              </div>
              <ul className="list">
                {qs.map((x) => {
                  const voted = x.votes.includes(me.id);
                  return (
                    <li key={x.id} className="row" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
                      <button type="button" className="chip" aria-pressed={voted} onClick={() => act((s) => E.vote(s, x.id, me.id))} aria-label={`${voted ? 'Remove vote' : 'Vote'}: ${x.body}. ${x.votes.length} votes`} style={{ flexDirection: 'column', minWidth: 52, borderRadius: 8, padding: '4px 8px' }}>
                        <ChevronUp aria-hidden="true" /><b className="num">{x.votes.length}</b>
                      </button>
                      <div className="stack-s grow">
                        <strong>{x.body}</strong>
                        {x.answer ? (
                          <p className="small" style={{ borderLeft: '3px solid var(--go)', paddingLeft: 10 }}>{x.answer}<br /><span className="tiny faint">{x.answeredBy} · {ago(x.answeredAt!, state.now)}</span></p>
                        ) : <span className="tag tag-warn" style={{ width: 'fit-content' }}>Waiting for an answer</span>}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
            <form className="card stack" onSubmit={(e) => { e.preventDefault(); if (q.trim().length < 8) return; act((s) => E.ask(s, me.id, q), 'Question posted. Organizers get notified.'); setQ(''); setSort('new'); }}>
              <h2 style={{ fontSize: 18 }}>Ask a question</h2>
              <Field label="Your question" hint="Everyone sees questions and answers. Your name is not shown.">{(a) => <textarea id={a.id} aria-describedby={a.describedBy} className="textarea" minLength={8} required value={q} onChange={(e) => setQ(e.target.value)} />}</Field>
              <div><button type="submit" className="btn btn-primary">Post question</button></div>
            </form>
          </div>
        )}
      </div>
    </>
  );
}
