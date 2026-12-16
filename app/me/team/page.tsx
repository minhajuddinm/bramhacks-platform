'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Copy, Crown, Lock, LogOut, Send, UserPlus } from 'lucide-react';
import { AppShell, PageHead } from '@/components/AppShell';
import { Dialog, Field, Patch, usePageTitle } from '@/components/ui';
import { NeedsConfirmed, useMine } from '@/components/participant';
import { useStore } from '@/lib/store';
import { MISSIONS, SKILLS, missionById } from '@/lib/data';
import { fmtDateTime, fmtTime, initials, until } from '@/lib/format';
import * as E from '@/lib/engine';

export default function TeamPage() {
  usePageTitle('My team');
  return <AppShell role="participant"><Body /></AppShell>;
}

function Body() {
  const { state, act, toast } = useStore();
  const { me, team } = useMine();
  const [name, setName] = useState('');
  const [mission, setMission] = useState(me?.missions[0] ?? 'orbit');
  const [need, setNeed] = useState<string[]>([]);
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState('');
  const [leaving, setLeaving] = useState(false);
  const chatEnd = useRef<HTMLDivElement>(null);
  const chat = team ? state.chat.filter((c) => c.teamId === team.id) : [];
  useEffect(() => { chatEnd.current?.scrollIntoView({ block: 'nearest' }); }, [chat.length]);

  if (!me || me.status !== 'confirmed') return <><PageHead title="My team" /><NeedsConfirmed me={me} what="Team building" /></>;
  const locked = E.teamsLocked(state);
  const { teamMin, teamMax } = state.settings;

  if (!team) {
    return (
      <>
        <PageHead title="My team" sub={locked ? 'Team lists are locked.' : `Teams have ${teamMin} to ${teamMax} people. Lists lock ${fmtDateTime(state.settings.teamLockAt)}, in ${until(state.settings.teamLockAt, state.now)}.`} />
        {locked ? (
          <div className="note note-warn"><Lock aria-hidden="true" /><span>Team lists locked before you joined a team. Go to the help desk and staff will place you.</span></div>
        ) : (
          <div className="layout-2-even">
            <form className="card stack" onSubmit={(e) => { e.preventDefault(); act((s) => E.createTeam(s, me.id, name, mission, need), `Team ${name.trim()} created. Share the join code with your teammates.`); }}>
              <h2 style={{ fontSize: 22 }}>Start a team</h2>
              <Field label="Team name">{(a) => <input id={a.id} className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} required />}</Field>
              <Field label="Mission">{(a) => (
                <select id={a.id} className="select" value={mission} onChange={(e) => setMission(e.target.value)}>
                  {MISSIONS.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                </select>
              )}</Field>
              <fieldset>
                <legend>Skills you are looking for</legend>
                <div className="chips">
                  {SKILLS.filter((s) => !me.skills.includes(s)).map((s) => (
                    <button key={s} type="button" className="chip" aria-pressed={need.includes(s)} onClick={() => setNeed((n) => (n.includes(s) ? n.filter((x) => x !== s) : [...n, s]))}>{s}</button>
                  ))}
                </div>
              </fieldset>
              <div><button className="btn btn-primary" type="submit">Create team</button></div>
            </form>
            <div className="stack">
              <form className="card stack" onSubmit={(e) => {
                e.preventDefault();
                const t = state.teams.find((x) => x.joinCode.toUpperCase() === code.trim().toUpperCase());
                if (!t) { toast('No team has that join code. Check it with your captain.', 'bad'); return; }
                act((s) => E.joinTeam(s, me.id, t.id), `You joined ${t.name}.`);
              }}>
                <h2 style={{ fontSize: 22 }}>Join with a code</h2>
                <Field label="Join code" hint="Your captain finds it on their team page.">{(a) => <input id={a.id} aria-describedby={a.describedBy} className="input mono" value={code} onChange={(e) => setCode(e.target.value)} autoCapitalize="characters" style={{ maxWidth: 200 }} />}</Field>
                <div><button className="btn btn-ghost" type="submit">Join team</button></div>
              </form>
              <div className="card card-flare stack-s">
                <h2 style={{ fontSize: 18 }}>No team yet?</h2>
                <p className="small">See open teams ranked by how well your skills fill their gaps, or come to the matching session Friday at 7 PM in Hall B.</p>
                <div><Link href="/me/match" className="btn btn-primary btn-s"><UserPlus aria-hidden="true" /> Find teammates</Link></div>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  const members = team.members.map((id) => state.people.find((p) => p.id === id)!).filter(Boolean);
  const isCaptain = team.captain === me.id;
  const covered = new Set(members.flatMap((m) => m.skills));
  const sizeOk = members.length >= teamMin && members.length <= teamMax;

  return (
    <>
      <PageHead
        title={team.name}
        sub={<span className="row" style={{ gap: 10 }}><Patch mission={team.mission} small /> {missionById(team.mission).name}{team.table && <> · Table <b>{team.table}</b></>}</span>}
        actions={!locked && <button type="button" className="btn btn-ghost btn-s" onClick={() => setLeaving(true)}><LogOut aria-hidden="true" /> Leave team</button>}
      />

      {locked ? (
        <div className="note note-brand"><Lock aria-hidden="true" /><span>Team lists locked {fmtDateTime(state.settings.teamsLockedManually ? state.now : state.settings.teamLockAt)}. This roster is final for judging.</span></div>
      ) : (
        <div className={`note ${sizeOk ? 'note-go' : 'note-warn'}`}>
          <Lock aria-hidden="true" />
          <span>{sizeOk ? `Your team meets the ${teamMin} to ${teamMax} person rule.` : `You need at least ${teamMin} people before lists lock.`} Lists lock {fmtTime(state.settings.teamLockAt)} Friday, in {until(state.settings.teamLockAt, state.now)}.</span>
        </div>
      )}

      <div className="layout-2">
        <section className="card" aria-labelledby="chat-h">
          <div className="card-head"><h2 id="chat-h">Team chat</h2><span className="small faint">Only your team sees this</span></div>
          <div className="chat" role="log" aria-live="polite" aria-label="Team messages">
            {chat.length === 0 && <p className="muted small">No messages yet. Say hi.</p>}
            {chat.map((c) => {
              const a = state.people.find((p) => p.id === c.authorId);
              const mine = c.authorId === me.id;
              return (
                <div key={c.id} className={`msg${mine ? ' me' : ''}`}>
                  {!mine && <span className="avatar avatar-s" aria-hidden="true">{a ? initials(a.first, a.last) : '?'}</span>}
                  <div className="bubble">
                    <div className="meta">{mine ? 'You' : a?.first} · {fmtTime(c.at)}</div>
                    {c.body}
                  </div>
                </div>
              );
            })}
            <div ref={chatEnd} />
          </div>
          <form className="row" style={{ marginTop: 14, flexWrap: 'nowrap' }} onSubmit={(e) => { e.preventDefault(); if (!msg.trim()) return; act((s) => E.postChat(s, team.id, me.id, msg)); setMsg(''); }}>
            <label htmlFor="chat-in" className="sr">Message your team</label>
            <input id="chat-in" className="input" placeholder="Message your team" value={msg} onChange={(e) => setMsg(e.target.value)} maxLength={500} />
            <button type="submit" className="btn btn-primary" aria-label="Send message"><Send aria-hidden="true" /></button>
          </form>
        </section>

        <div className="stack">
          <section className="card" aria-labelledby="mem-h">
            <div className="card-head"><h2 id="mem-h">Members</h2><span className="num small">{members.length} of {teamMax}</span></div>
            <ul className="list">
              {members.map((m) => (
                <li key={m.id} className="person-row">
                  <span className="avatar" aria-hidden="true">{initials(m.first, m.last)}</span>
                  <span>
                    <strong>{m.first} {m.last}{m.id === me.id && ' (you)'}</strong>
                    <span className="sub">{[m.pronouns, m.school].filter(Boolean).join(' · ')}</span>
                    <span className="skill-list" style={{ marginTop: 6 }}>{m.skills.map((s) => <span key={s} className="skill">{s}</span>)}</span>
                  </span>
                  {team.captain === m.id && <span className="tag tag-plain"><Crown aria-hidden="true" style={{ width: 14, height: 14 }} /> Captain</span>}
                </li>
              ))}
            </ul>
          </section>

          {!locked && (
            <section className="card stack-s" aria-labelledby="inv-h">
              <h2 id="inv-h" style={{ fontSize: 18 }}>Invite people</h2>
              <p className="small muted">Share this join code. Anyone confirmed can use it until lists lock.</p>
              <div className="row">
                <span className="mono" style={{ fontSize: 26, fontWeight: 600, letterSpacing: '.12em' }}>{team.joinCode}</span>
                <button type="button" className="btn btn-ghost btn-s" onClick={() => { navigator.clipboard?.writeText(team.joinCode); toast('Join code copied.'); }}><Copy aria-hidden="true" /> Copy</button>
              </div>
              {isCaptain && (
                <>
                  <label className="check" style={{ marginTop: 6 }}>
                    <input type="checkbox" checked={team.open} disabled={members.length >= teamMax} onChange={(e) => act((s) => E.updateTeam(s, team.id, { open: e.target.checked }))} />
                    <span><strong>List us on Find teammates</strong><span>People looking for a team can join without a code.</span></span>
                  </label>
                  <fieldset>
                    <legend className="small">Skills we still need</legend>
                    <div className="chips">
                      {SKILLS.map((s) => (
                        <button key={s} type="button" className="chip" aria-pressed={team.lookingFor.includes(s)} onClick={() => act((st) => E.updateTeam(st, team.id, { lookingFor: team.lookingFor.includes(s) ? team.lookingFor.filter((x) => x !== s) : [...team.lookingFor, s] }))}>
                          {s}{covered.has(s) && <span className="sr"> (already on team)</span>}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                </>
              )}
            </section>
          )}
        </div>
      </div>

      <Dialog open={leaving} onClose={() => setLeaving(false)} title={`Leave ${team.name}?`} footer={<><button type="button" className="btn btn-ghost" onClick={() => setLeaving(false)}>Stay</button><button type="button" className="btn btn-danger" onClick={() => { act((s) => E.leaveTeam(s, me.id), `You left ${team.name}.`); setLeaving(false); }}>Leave team</button></>}>
        <p>You can join another team until lists lock {fmtDateTime(state.settings.teamLockAt)}.{isCaptain && members.length > 1 ? ' Captain moves to the next member.' : ''}</p>
      </Dialog>
    </>
  );
}
