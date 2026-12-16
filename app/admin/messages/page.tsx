'use client';
import { useMemo, useState } from 'react';
import { CircleAlert, Mail, MessageSquareText, Send } from 'lucide-react';
import { AppShell, PageHead } from '@/components/AppShell';
import { MailPreview } from '@/components/MailPreview';
import { Dialog, Field, Figure, Tabs, usePageTitle } from '@/components/ui';
import { useStore } from '@/lib/store';
import { TEMPLATE_INFO, render, renderItem } from '@/lib/templates';
import { ago } from '@/lib/format';
import * as E from '@/lib/engine';
import type { Channel, Person, TemplateId } from '@/lib/types';

const SEGMENTS: { id: string; label: string; test: (p: Person) => boolean }[] = [
  { id: 'confirmed', label: 'Everyone confirmed', test: (p) => p.status === 'confirmed' },
  { id: 'noteam', label: 'Confirmed, no team yet', test: (p) => p.status === 'confirmed' && !p.teamId },
  { id: 'notin', label: 'Confirmed, not checked in', test: (p) => p.status === 'confirmed' && !p.checkedInAt },
  { id: 'invited', label: 'Invited, no RSVP yet', test: (p) => p.status === 'invited' },
  { id: 'waitlisted', label: 'Waitlist', test: (p) => p.status === 'waitlisted' },
];

const STATE_LABEL = { preview: 'Preview, not sent', sent: 'Sent', 'blocked-no-consent': 'Not sent: no text consent', failed: 'Failed' } as const;

export default function Messages() {
  usePageTitle('Email and text');
  return <AppShell role="organizer"><Body /></AppShell>;
}

function Body() {
  const { state, act } = useStore();
  const [tab, setTab] = useState<'compose' | 'templates' | 'log'>('compose');
  const [seg, setSeg] = useState('noteam');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [channels, setChannels] = useState<Channel[]>(['email']);
  const [tpl, setTpl] = useState<TemplateId>('accepted');
  const [chFilter, setChFilter] = useState<'all' | Channel>('all');
  const [confirm, setConfirm] = useState(false);

  const segment = SEGMENTS.find((s) => s.id === seg)!;
  const audience = useMemo(() => state.people.filter(segment.test), [state.people, segment]);
  const smsOk = audience.filter((p) => p.smsConsent).length;
  const sample = audience[0] ?? state.people.find((p) => p.status === 'confirmed') ?? state.people[0];
  const tplSample = state.people.find((p) => p.id === 'p-demo') ?? state.people[0];
  const outbox = useMemo(() => [...state.outbox].filter((o) => chFilter === 'all' || o.channel === chFilter).sort((a, b) => b.at - a.at).slice(0, 60), [state.outbox, chFilter]);

  const emails = state.outbox.filter((o) => o.channel === 'email').length;
  const texts = state.outbox.filter((o) => o.channel === 'sms' && o.state !== 'blocked-no-consent').length;
  const blocked = state.outbox.filter((o) => o.state === 'blocked-no-consent').length;
  const consent = state.people.filter((p) => p.smsConsent).length;
  const r = render(tpl, tplSample, state);

  return (
    <>
      <PageHead title="Email and text" sub="Every message the platform sends, with the exact words people receive." />
      <div className="note note-warn">
        <CircleAlert aria-hidden="true" />
        <span><b>Preview mode.</b> Messages go to this outbox and nowhere else. Real sending starts when the City adds Amazon SES (Canada Central) and Twilio keys and switches sending on. Texts only go to people who agreed to texts on sign-up.</span>
      </div>
      <div className="figures">
        <Figure label="Emails queued" value={emails} />
        <Figure label="Texts queued" value={texts} />
        <Figure label="Agreed to texts" value={consent} sub={`of ${state.people.length} applicants`} />
        <Figure label="Texts held back" value={blocked} sub="No consent on file" />
      </div>
      <Tabs label="Messages" value={tab} onChange={setTab} tabs={[{ id: 'compose', label: 'Send a message' }, { id: 'templates', label: 'Automatic messages', count: 9 }, { id: 'log', label: 'Outbox', count: state.outbox.length }]} />

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === 'compose' && (
          <div className="layout-2-even">
            <form className="card stack" onSubmit={(e) => { e.preventDefault(); if (subject.trim() && body.trim() && audience.length) setConfirm(true); }}>
              <Field label="Send to">{(a) => (
                <select id={a.id} className="select" value={seg} onChange={(e) => setSeg(e.target.value)}>
                  {SEGMENTS.map((s) => <option key={s.id} value={s.id}>{s.label} ({state.people.filter(s.test).length})</option>)}
                </select>
              )}</Field>
              <fieldset>
                <legend>Channels</legend>
                <div className="row">
                  {(['email', 'sms'] as Channel[]).map((c) => (
                    <label key={c} className="check" style={{ flex: 1 }}>
                      <input type="checkbox" checked={channels.includes(c)} onChange={(e) => setChannels(e.target.checked ? [...channels, c] : channels.filter((x) => x !== c))} />
                      <span><strong>{c === 'email' ? 'Email' : 'Text'}</strong><span>{c === 'email' ? `${audience.length} people` : `${smsOk} with consent`}</span></span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <Field label="Subject" hint="Email only.">{(a) => <input id={a.id} aria-describedby={a.describedBy} className="input" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={90} required />}</Field>
              <Field label="Message" hint="Texts include the first 300 characters and an opt-out line.">{(a) => <textarea id={a.id} aria-describedby={a.describedBy} className="textarea" value={body} onChange={(e) => setBody(e.target.value)} required />}</Field>
              <div><button type="submit" className="btn btn-primary" disabled={!channels.length || !audience.length}><Send aria-hidden="true" /> Queue for {audience.length} people</button></div>
            </form>
            <div className="stack-s">
              <h2 style={{ fontSize: 16 }}>What {sample?.first ?? 'they'} would get</h2>
              {sample && channels.includes('email') && <MailPreview channel="email" to={sample.email} subject={subject || '(subject)'} body={render('custom', sample, state, { subject, body: body || '(message)' }).text} />}
              {sample && channels.includes('sms') && <MailPreview channel="sms" to={sample.phone || 'no phone'} body={render('custom', sample, state, { body: body || '(message)' }).sms + ' Reply STOP to opt out.'} />}
            </div>
          </div>
        )}

        {tab === 'templates' && (
          <div className="layout-2-even">
            <ul className="list card" aria-label="Automatic messages">
              {(Object.keys(TEMPLATE_INFO) as TemplateId[]).filter((t) => t !== 'custom').map((t) => (
                <li key={t}>
                  <button type="button" className="list-btn" aria-current={tpl === t ? 'true' : undefined} onClick={() => setTpl(t)}>
                    <Mail aria-hidden="true" style={{ width: 18 }} />
                    <span><span>{TEMPLATE_INFO[t].name}</span><br /><span className="tiny faint" style={{ fontWeight: 400 }}>{TEMPLATE_INFO[t].when}</span></span>
                  </button>
                </li>
              ))}
              <li>
                <button type="button" className="btn btn-ghost btn-s" onClick={() => act((s) => E.preEvent(s).state, 'Pre-event information queued for every confirmed participant.')}>Queue pre-event information now</button>
              </li>
            </ul>
            <div className="stack">
              <MailPreview channel="email" to={tplSample.email} subject={r.subject} body={r.text} />
              <MailPreview channel="sms" to={tplSample.phone} body={r.sms} />
              <p className="tiny faint">Sample shown with {tplSample.first} {tplSample.last}. Templates live in lib/templates.ts and render the same way on the server when sending goes live.</p>
            </div>
          </div>
        )}

        {tab === 'log' && (
          <div className="stack">
            <label className="row small" style={{ gap: 8 }}>Channel
              <select className="select" style={{ width: 'auto', minHeight: 38 }} value={chFilter} onChange={(e) => setChFilter(e.target.value as typeof chFilter)}><option value="all">All</option><option value="email">Email</option><option value="sms">Text</option></select>
            </label>
            <div className="table-wrap">
              <table className="stack-table">
                <caption className="sr">Latest 60 outbox messages</caption>
                <thead><tr><th scope="col">When</th><th scope="col">To</th><th scope="col">Message</th><th scope="col">State</th></tr></thead>
                <tbody>
                  {outbox.map((o) => {
                    const x = renderItem(o, state);
                    return (
                      <tr key={o.id}>
                        <td data-l="When" className="small">{ago(o.at, state.now)}</td>
                        <td data-l="To"><span className="row" style={{ gap: 6, flexWrap: 'nowrap' }}>{o.channel === 'email' ? <Mail aria-label="Email" style={{ width: 16 }} /> : <MessageSquareText aria-label="Text" style={{ width: 16 }} />}{x?.person.first} {x?.person.last}</span></td>
                        <td data-l="Message" className="small">{TEMPLATE_INFO[o.template].name}{o.subject ? `: ${o.subject}` : ''}</td>
                        <td data-l="State"><span className={`tag ${o.state === 'blocked-no-consent' ? 'tag-stop' : o.state === 'sent' ? 'tag-go' : ''}`}>{STATE_LABEL[o.state]}</span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      <Dialog open={confirm} onClose={() => setConfirm(false)} title="Queue this message?" footer={<><button type="button" className="btn btn-ghost" onClick={() => setConfirm(false)}>Cancel</button><button type="button" className="btn btn-primary" onClick={() => { act((s) => E.broadcast(s, segment.test, subject.trim(), body.trim(), channels).state, `Queued for ${audience.length} people in preview mode.`); setConfirm(false); setSubject(''); setBody(''); setTab('log'); }}>Queue message</button></>}>
        <p>&ldquo;{subject}&rdquo; goes to {audience.length} people in &ldquo;{segment.label}&rdquo; by {channels.map((c) => (c === 'email' ? 'email' : `text (${smsOk} with consent)`)).join(' and ')}. In preview mode it stays in the outbox.</p>
      </Dialog>
    </>
  );
}
