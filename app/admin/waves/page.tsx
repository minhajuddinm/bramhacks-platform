'use client';
import { useState } from 'react';
import { BellRing, RefreshCw, Send, Shuffle } from 'lucide-react';
import { AppShell, PageHead } from '@/components/AppShell';
import { Dialog, Figure, StatusTag, usePageTitle } from '@/components/ui';
import { useStore } from '@/lib/store';
import { fmtDateTime, pct, until } from '@/lib/format';
import * as E from '@/lib/engine';

export default function Waves() {
  usePageTitle('Waves and RSVPs');
  return <AppShell role="organizer"><Body /></AppShell>;
}

function Body() {
  const { state, act } = useStore();
  const [size, setSize] = useState(100);
  const [confirm, setConfirm] = useState(false);
  const c = E.counts(state);
  const cap = state.settings.capacity;
  const committed = E.committed(state);
  const room = Math.max(0, cap - committed);
  const pool = c.applied + c.waitlisted;
  const willSend = Math.min(size, room, pool);
  const preview = E.rankApplicants(state.people.filter((p) => p.status === 'applied' || p.status === 'waitlisted')).slice(0, willSend);
  const waitlist = state.people.filter((p) => p.status === 'waitlisted').sort((a, b) => (a.waitlistPos ?? 0) - (b.waitlistPos ?? 0));
  const expiring = state.people.filter((p) => p.status === 'invited' && p.rsvpBy && p.rsvpBy - state.now < 24 * E.HOUR && p.rsvpBy > state.now);

  const setHours = (h: number) => act((s) => ({ ...s, settings: { ...s.settings, rsvpHours: h } }), `New invitations get ${h} hours to RSVP.`);
  const setCap = (n: number) => act((s) => ({ ...s, settings: { ...s.settings, capacity: n } }), `Capacity set to ${n}.`);

  return (
    <>
      <PageHead title="Waves and RSVPs" sub="Send invitations in waves. When someone declines or lets their RSVP expire, the platform invites the next person on the waitlist automatically and emails them." />
      <div className="figures">
        <Figure label="Places held" value={committed} unit={`/ ${cap}`} sub={`${c.confirmed} confirmed, ${c.invited} invited`} />
        <Figure label="Room for the next wave" value={room} />
        <Figure label="Waitlist" value={c.waitlisted} sub={`${c.applied} not yet in a wave`} />
        <Figure label="Auto-refilled" value={state.people.filter((p) => p.refilled).length} sub={`${c.declined + c.withdrawn} declined, ${c.expired} expired`} />
      </div>

      <div className="layout-2">
        <section className="card stack" aria-labelledby="send-h">
          <h2 id="send-h" style={{ fontSize: 22 }}>Send wave {state.waves.length + 1}</h2>
          <div className="grid-2">
            <div className="field">
              <label htmlFor="wsize">Invitations to send</label>
              <input id="wsize" className="input num" type="number" min={1} max={cap} value={size} onChange={(e) => setSize(Math.max(1, Number(e.target.value) || 1))} />
            </div>
            <div className="field">
              <label htmlFor="whours">Hours to RSVP</label>
              <select id="whours" className="select" value={state.settings.rsvpHours} onChange={(e) => setHours(Number(e.target.value))}>
                {[24, 48, 72, 96, 120].map((h) => <option key={h} value={h}>{h} hours</option>)}
              </select>
            </div>
          </div>
          <p className="small muted">{willSend === 0 ? (room === 0 ? 'The event is full. Places open as people decline.' : 'Nobody is left to invite.') : `This sends ${willSend} acceptance emails, ranked by review score, then first-time hackers, then earliest application. Everyone else not invited gets a waitlist email with their position.`}</p>
          {preview.length > 0 && (
            <details>
              <summary className="small" style={{ cursor: 'pointer', fontWeight: 600 }}>See who gets invited ({preview.length})</summary>
              <ol className="small" style={{ columns: 2, marginTop: 8 }}>{preview.slice(0, 40).map((p) => <li key={p.id}>{p.first} {p.last} <span className="faint">({p.score || 'no score'})</span></li>)}</ol>
              {preview.length > 40 && <p className="tiny faint">and {preview.length - 40} more</p>}
            </details>
          )}
          <div><button type="button" className="btn btn-primary" disabled={willSend === 0} onClick={() => setConfirm(true)}><Send aria-hidden="true" /> Send wave of {willSend}</button></div>
        </section>

        <section className="card stack" aria-labelledby="auto-h">
          <h2 id="auto-h" style={{ fontSize: 22 }}>Keep the room full</h2>
          <p className="small muted">The platform checks deadlines every 15 minutes in production. In the demo, use these buttons or the clock in the demo bar.</p>
          <button type="button" className="btn btn-ghost" onClick={() => act((s) => { const r = E.sweep(s); return r.state; }, 'Expired invitations closed and places refilled from the waitlist.')}><RefreshCw aria-hidden="true" /> Expire overdue RSVPs and refill now</button>
          <button type="button" className="btn btn-ghost" disabled={!expiring.length} onClick={() => act((s) => E.remind(s).state, `Reminder queued for ${expiring.length} people.`)}><BellRing aria-hidden="true" /> Remind {expiring.length} people expiring within 24 hours</button>
          <div className="small">
            <div className="row-between"><span>Capacity</span>
              <label className="sr" htmlFor="cap">Capacity</label>
              <select id="cap" className="select" style={{ width: 'auto', minHeight: 38 }} value={cap} onChange={(e) => setCap(Number(e.target.value))}>{[300, 350, 400, 450, 500].map((n) => <option key={n}>{n}</option>)}</select>
            </div>
          </div>
        </section>
      </div>

      <section className="card" aria-labelledby="hist-h">
        <div className="card-head"><h2 id="hist-h">Waves sent</h2></div>
        {state.waves.length === 0 ? <p className="muted">No waves yet. Applications close {fmtDateTime(state.settings.appsClose)}.</p> : (
          <div className="table-wrap" style={{ border: 0 }}>
            <table className="stack-table">
              <caption className="sr">Waves sent and their RSVP results</caption>
              <thead><tr><th scope="col">Wave</th><th scope="col">Sent</th><th scope="col" className="num">Invited</th><th scope="col" className="num">Yes</th><th scope="col" className="num">No</th><th scope="col" className="num">Expired</th><th scope="col" className="num">Waiting</th><th scope="col">RSVP rate</th></tr></thead>
              <tbody>
                {state.waves.map((w) => {
                  const ppl = state.people.filter((p) => p.wave === w.n);
                  const yes = ppl.filter((p) => p.status === 'confirmed' || p.status === 'withdrawn').length;
                  const no = ppl.filter((p) => p.status === 'declined').length;
                  const exp = ppl.filter((p) => p.status === 'expired').length;
                  const wait = ppl.filter((p) => p.status === 'invited').length;
                  return (
                    <tr key={w.n}>
                      <td data-l="Wave"><b>Wave {w.n}</b></td>
                      <td data-l="Sent" className="small">{fmtDateTime(w.sentAt)}</td>
                      <td data-l="Invited" className="num">{ppl.length}</td>
                      <td data-l="Yes" className="num">{yes}</td>
                      <td data-l="No" className="num">{no}</td>
                      <td data-l="Expired" className="num">{exp}</td>
                      <td data-l="Waiting" className="num">{wait}</td>
                      <td data-l="RSVP rate" style={{ minWidth: 140 }}><div className="bar" aria-hidden="true"><i className="go" style={{ width: `${pct(yes, ppl.length)}%` }} /></div><span className="tiny">{pct(yes, ppl.length)}% yes</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <p className="tiny faint" style={{ marginTop: 10 }}>People moved off the waitlist count in the wave that was open when their place came up.</p>
      </section>

      <div className="layout-2-even">
        <section className="card" aria-labelledby="exp-h">
          <div className="card-head"><h2 id="exp-h">Waiting for an RSVP</h2><span className="num small">{c.invited}</span></div>
          <ul className="list">
            {state.people.filter((p) => p.status === 'invited').sort((a, b) => (a.rsvpBy ?? 0) - (b.rsvpBy ?? 0)).slice(0, 10).map((p) => (
              <li key={p.id} className="row-between">
                <span>{p.first} {p.last}{p.refilled && <span className="tag tag-plain" style={{ marginLeft: 8 }}><Shuffle aria-hidden="true" style={{ width: 12 }} /> From waitlist</span>}</span>
                <span className="small">{p.rsvpBy && p.rsvpBy > state.now ? `${until(p.rsvpBy, state.now)} left` : 'Overdue'}</span>
              </li>
            ))}
            {c.invited === 0 && <li className="muted small">Nobody is waiting.</li>}
          </ul>
        </section>
        <section className="card" aria-labelledby="wl-h">
          <div className="card-head"><h2 id="wl-h">Top of the waitlist</h2><span className="num small">{c.waitlisted}</span></div>
          <ol className="list">
            {waitlist.slice(0, 10).map((p) => (
              <li key={p.id} className="row-between"><span><b className="num">{p.waitlistPos}.</b> {p.first} {p.last}</span><StatusTag status={p.status} /></li>
            ))}
            {waitlist.length === 0 && <li className="muted small">The waitlist is empty.</li>}
          </ol>
        </section>
      </div>

      <Dialog open={confirm} onClose={() => setConfirm(false)} title={`Send wave ${state.waves.length + 1}?`}
        footer={<><button type="button" className="btn btn-ghost" onClick={() => setConfirm(false)}>Cancel</button><button type="button" className="btn btn-primary" onClick={() => { act((s) => E.sendWave(s, willSend).state, `Wave sent: ${willSend} invitations. Emails are in the outbox as previews.`); setConfirm(false); }}>Send {willSend} invitations</button></>}>
        <p>{willSend} people get an acceptance email{state.settings.smsMode === 'live' ? ' and text' : ''} with {state.settings.rsvpHours} hours to RSVP. {pool - willSend > 0 ? `${pool - willSend} people get a waitlist email.` : ''} Email is in preview mode, so nothing leaves the platform until sending goes live.</p>
      </Dialog>
    </>
  );
}
