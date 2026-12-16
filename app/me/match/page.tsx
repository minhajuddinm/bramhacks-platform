'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { CalendarClock, Lock, UserPlus } from 'lucide-react';
import { AppShell, PageHead } from '@/components/AppShell';
import { Patch, Tabs, usePageTitle } from '@/components/ui';
import { NeedsConfirmed, useMine } from '@/components/participant';
import { useStore } from '@/lib/store';
import { MISSIONS, missionById } from '@/lib/data';
import { fmtDateTime, initials, until } from '@/lib/format';
import * as E from '@/lib/engine';

export default function MatchPage() {
  usePageTitle('Find teammates');
  return <AppShell role="participant"><Body /></AppShell>;
}

function Body() {
  const { state, act } = useStore();
  const { me, team } = useMine();
  const [tab, setTab] = useState<'teams' | 'people'>('teams');
  const [mission, setMission] = useState('all');

  const teams = useMemo(() => {
    if (!me) return [];
    return state.teams
      .filter((t) => t.open && t.members.length < state.settings.teamMax && t.id !== me.teamId)
      .filter((t) => mission === 'all' || t.mission === mission)
      .map((t) => {
        const skills = t.members.flatMap((id) => state.people.find((p) => p.id === id)?.skills ?? []);
        return { t, skills, score: E.matchScore(me, skills, t.mission, t.lookingFor) };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 24);
  }, [state, me, mission]);

  const people = useMemo(() => {
    if (!me) return [];
    return state.people
      .filter((p) => p.status === 'confirmed' && !p.teamId && p.id !== me.id)
      .filter((p) => mission === 'all' || p.missions[0] === mission)
      .map((p) => ({ p, score: E.matchScore(me, p.skills, p.missions[0], team?.lookingFor ?? []) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 30);
  }, [state, me, mission, team]);

  if (!me || me.status !== 'confirmed') return <><PageHead title="Find teammates" /><NeedsConfirmed me={me} what="Team matching" /></>;
  const locked = E.teamsLocked(state);

  return (
    <>
      <PageHead title="Find teammates" sub="Ranked by how well your skills fill each team's gaps and how close your mission choices are." />
      {locked ? (
        <div className="note note-warn"><Lock aria-hidden="true" /><span>Team lists are locked. Matching is closed.</span></div>
      ) : (
        <div className="note note-brand"><CalendarClock aria-hidden="true" /><span>Lists lock {fmtDateTime(state.settings.teamLockAt)} ({until(state.settings.teamLockAt, state.now)}). In-person matching session: Friday 7 PM, Hall B.</span></div>
      )}
      <div className="row-between">
        <Tabs label="Browse" value={tab} onChange={setTab} tabs={[{ id: 'teams', label: 'Open teams', count: teams.length }, { id: 'people', label: 'People without a team', count: people.length }]} />
        <label className="row small" style={{ gap: 8 }}>
          Mission
          <select className="select" style={{ minHeight: 40, width: 'auto' }} value={mission} onChange={(e) => setMission(e.target.value)}>
            <option value="all">All missions</option>
            {MISSIONS.map((m) => <option key={m.id} value={m.id}>{m.short}</option>)}
          </select>
        </label>
      </div>

      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
        {tab === 'teams' ? (
          <div className="cards-2">
            {teams.map(({ t, skills, score }, i) => {
              const fills = t.lookingFor.filter((k) => me.skills.includes(k));
              return (
                <article key={t.id} className="card stack-s">
                  <div className="row" style={{ flexWrap: 'nowrap' }}>
                    <Patch mission={t.mission} small />
                    <div className="grow">
                      <h2 style={{ fontSize: 19 }}>{t.name}</h2>
                      <span className="small faint">{missionById(t.mission).short} · {t.members.length} of {state.settings.teamMax}</span>
                    </div>
                    {i < 3 && score > 3 && <span className="tag tag-go">Strong match</span>}
                  </div>
                  {t.lookingFor.length > 0 && (
                    <div className="small">
                      <span className="faint">Looking for </span>
                      <span className="skill-list" style={{ display: 'inline-flex' }}>
                        {t.lookingFor.map((k) => <span key={k} className={`skill ${me.skills.includes(k) ? 'skill-hit' : ''}`}>{k}{me.skills.includes(k) && <span className="sr"> (you have this)</span>}</span>)}
                      </span>
                    </div>
                  )}
                  <div className="small faint">Team has: {Array.from(new Set(skills)).slice(0, 6).join(', ')}</div>
                  <div className="row-between" style={{ marginTop: 4 }}>
                    <span className="small">{fills.length ? `You fill ${fills.length} gap${fills.length > 1 ? 's' : ''}` : ' '}</span>
                    <button type="button" className="btn btn-primary btn-s" disabled={locked} onClick={() => act((s) => E.joinTeam(s, me.id, t.id), `You joined ${t.name}.`)}>
                      <UserPlus aria-hidden="true" /> {team ? 'Switch to this team' : 'Join'}
                    </button>
                  </div>
                </article>
              );
            })}
            {teams.length === 0 && <p className="muted">No open teams match this filter.</p>}
          </div>
        ) : (
          <div className="table-wrap">
            <table className="stack-table">
              <caption className="sr">Confirmed participants without a team</caption>
              <thead><tr><th scope="col">Name</th><th scope="col">Skills</th><th scope="col">Top mission</th><th scope="col">Experience</th></tr></thead>
              <tbody>
                {people.map(({ p }) => (
                  <tr key={p.id}>
                    <td data-l="Name"><span className="row" style={{ gap: 10, flexWrap: 'nowrap' }}><span className="avatar avatar-s" aria-hidden="true">{initials(p.first, p.last)}</span><span><b>{p.first} {p.last[0]}.</b><br /><span className="tiny faint">{p.school}</span></span></span></td>
                    <td data-l="Skills"><span className="skill-list">{p.skills.map((k) => <span key={k} className={`skill ${team?.lookingFor.includes(k) ? 'skill-need' : ''}`}>{k}</span>)}</span></td>
                    <td data-l="Top mission">{missionById(p.missions[0]).short}</td>
                    <td data-l="Experience">{p.firstHackathon ? 'First hackathon' : 'Has hacked before'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {tab === 'people' && <p className="small muted">{team ? <>Share your join code from <Link href="/me/team">your team page</Link> with anyone here. Highlighted skills are ones your team is looking for.</> : 'Start a team on your team page, then share the join code with people here.'} The platform never shows email or phone numbers to other participants.</p>}
    </>
  );
}
