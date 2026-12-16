'use client';
import { Hand, MapPin } from 'lucide-react';
import { AppShell, PageHead } from '@/components/AppShell';
import { usePageTitle } from '@/components/ui';
import { useStore } from '@/lib/store';
import { ago } from '@/lib/format';
import * as E from '@/lib/engine';

export default function Mentor() {
  usePageTitle('Help queue');
  return <AppShell role="mentor"><Body /></AppShell>;
}

function Body() {
  const { state, session, act } = useStore();
  const mid = session?.mentorId ?? 'm1';
  const me = state.mentors.find((m) => m.id === mid);
  const open = E.openTickets(state);
  const mine = open.filter((t) => t.claimedBy === mid);
  const waiting = open.filter((t) => !t.claimedBy).sort((a, b) => Number(me?.skills.includes(b.skill)) - Number(me?.skills.includes(a.skill)) || a.createdAt - b.createdAt);
  const team = (id: string) => state.teams.find((t) => t.id === id);
  const who = (id: string) => { const p = state.people.find((x) => x.id === id); return p ? `${p.first} ${p.last}` : ''; };
  const helped = state.tickets.filter((t) => t.claimedBy === mid && t.resolvedAt).length;
  const shift = () => act((s) => { const n = structuredClone(s); const m = n.mentors.find((x) => x.id === mid); if (m) m.onShift = !m.onShift; return n; }, me?.onShift ? 'You are off shift.' : 'You are on shift.');

  return (
    <>
      <PageHead title="Help queue" sub={`${waiting.length} teams waiting. Requests that match your skills (${me?.skills.join(', ')}) come first. You have helped ${helped} teams.`}
        actions={<button type="button" className={`btn ${me?.onShift ? 'btn-ghost' : 'btn-primary'}`} aria-pressed={!!me?.onShift} onClick={shift}>{me?.onShift ? 'End shift' : 'Start shift'}</button>} />
      {!me?.onShift && <div className="note note-warn"><Hand aria-hidden="true" /><div>You are off shift. Start your shift to claim requests.</div></div>}
      {mine.length > 0 && (
        <section className="stack-s" aria-labelledby="mine-h">
          <h2 id="mine-h" style={{ fontSize: 19 }}>You are helping</h2>
          {mine.map((t) => (
            <article key={t.id} className="card stack-s" style={{ borderLeft: '5px solid var(--go)' }}>
              <div className="row-between"><h3 style={{ fontSize: 18 }}>{team(t.teamId)?.name}</h3><span className="tag tag-go">Claimed {ago(t.claimedAt!, state.now)}</span></div>
              <p>{t.topic}</p>
              <p className="small"><MapPin aria-hidden="true" style={{ width: 16, verticalAlign: '-3px' }} /> {t.where} · asked by {who(t.requesterId)}</p>
              <div className="row">
                <button type="button" className="btn btn-primary btn-s" onClick={() => act((s) => E.resolveTicket(s, t.id), 'Marked as helped.')}>Mark as helped</button>
                <button type="button" className="btn btn-ghost btn-s" onClick={() => act((s) => E.releaseTicket(s, t.id), 'Request back in the queue.')}>Put back in queue</button>
              </div>
            </article>
          ))}
        </section>
      )}
      <section className="stack-s" aria-labelledby="wait-h">
        <h2 id="wait-h" style={{ fontSize: 19 }}>Waiting</h2>
        {waiting.length ? waiting.map((t, i) => {
          const match = me?.skills.includes(t.skill);
          return (
            <article key={t.id} className="card card-tight row-between" style={{ flexWrap: 'wrap', gap: 12 }}>
              <div className="stack-s" style={{ minWidth: 0, flex: '1 1 280px' }}>
                <div className="row"><b className="num">#{i + 1}</b><b>{team(t.teamId)?.name}</b>{match && <span className="tag tag-go">Your skill</span>}</div>
                <span>{t.topic}</span>
                <span className="tiny faint">{t.skill} · {t.where} · waiting {ago(t.createdAt, state.now).replace(' ago', '')}</span>
              </div>
              <button type="button" className="btn btn-primary btn-s" disabled={!me?.onShift} onClick={() => act((s) => E.claimTicket(s, t.id, mid), `You are on your way to ${team(t.teamId)?.name}.`)}>Claim</button>
            </article>
          );
        }) : <p className="faint">Nobody is waiting.</p>}
      </section>
    </>
  );
}
