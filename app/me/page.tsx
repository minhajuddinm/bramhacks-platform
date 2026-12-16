'use client';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowRight, CalendarClock, CircleAlert, Clock, Hourglass, LifeBuoy, Megaphone, Ticket, Upload, Users } from 'lucide-react';
import { AppShell, PageHead } from '@/components/AppShell';
import { Dialog, Patch, StatusTag, usePageTitle } from '@/components/ui';
import { useMine } from '@/components/participant';
import { useStore } from '@/lib/store';
import { SCHEDULE, missionById } from '@/lib/data';
import { fmtDate, fmtDateTime, fmtTime, until } from '@/lib/format';
import * as E from '@/lib/engine';
import type { Person } from '@/lib/types';

function Pipeline({ me }: { me: Person }) {
  const stages = ['Applied', 'Invited', 'Confirmed', 'Checked in', 'Submitted'];
  const { state } = useStore();
  const submitted = me.teamId && state.submissions.some((s) => s.teamId === me.teamId);
  const reached = me.status === 'applied' || me.status === 'waitlisted' ? 0 : me.status === 'invited' ? 1 : me.status === 'confirmed' ? (submitted ? 4 : me.checkedInAt ? 3 : 2) : -1;
  if (reached < 0) return null;
  return (
    <ol className="pipeline" aria-label="Your progress">
      {stages.map((s, i) => (
        <li key={s} data-s={i < reached ? 'done' : i === reached ? 'now' : undefined} aria-current={i === reached ? 'step' : undefined}>
          <strong>{s}</strong>
          <span>{i < reached ? 'Done' : i === reached ? 'You are here' : ''}</span>
        </li>
      ))}
    </ol>
  );
}

export default function MeHome() {
  usePageTitle('My BramHacks');
  return (
    <AppShell role="participant">
      <Body />
    </AppShell>
  );
}

function Body() {
  const { state, act } = useStore();
  const { me, team } = useMine();
  const [confirmNo, setConfirmNo] = useState(false);
  if (!me) return <p>We could not find this participant. Pick a role again from the demo bar.</p>;

  const answer = (yes: boolean) => {
    act((s) => E.rsvp(s, me.id, yes), yes ? 'You are confirmed. Your pass is ready.' : 'Thanks for telling us. Your place went to the next person on the waitlist.');
    setConfirmNo(false);
  };

  const all = SCHEDULE.flatMap((d) => d.items);
  const nextUp = all.find((it) => (it.end ?? it.at) > state.now);
  const pinned = state.announcements.filter((a) => a.audience === 'everyone' || a.audience === 'participants').slice(0, 2);
  const sub = team && state.submissions.find((s) => s.teamId === team.id);

  return (
    <>
      <PageHead
        title={`Hi, ${me.first}`}
        sub={<span className="row" style={{ gap: 10 }}><StatusTag status={me.status} /> <span className="mono small">{me.code}</span></span>}
      />
      <Pipeline me={me} />

      {me.status === 'applied' && (
        <div className="card stack">
          <div className="row"><Clock aria-hidden="true" /><h2 style={{ fontSize: 22 }}>Your application is under review</h2></div>
          <p className="muted">Applications close {fmtDateTime(state.settings.appsClose)}. We send invitations in waves after that and email you the day your wave goes out. Nothing to do until then.</p>
          <p className="small">Applied {fmtDate(me.appliedAt)}. Missions: {me.missions.map((m) => missionById(m).short).join(', ')}.</p>
        </div>
      )}

      {me.status === 'waitlisted' && (
        <div className="layout-2">
          <div className="card stack">
            <div className="row"><Hourglass aria-hidden="true" /><h2 style={{ fontSize: 22 }}>You are on the waitlist</h2></div>
            <p className="muted">When an invited person declines or their RSVP expires, the platform offers the place to the next person right away and emails you{me.smsConsent ? ' and texts you' : ''}. You then have {state.settings.rsvpHours} hours to say yes.</p>
          </div>
          <div className="card card-brand" style={{ textAlign: 'center' }}>
            <div className="figure-label" style={{ color: '#d3dafc' }}>Your position</div>
            <div className="figure-value" style={{ fontSize: 88 }}>{me.waitlistPos}</div>
            <div className="small muted">of {E.counts(state).waitlisted} waiting</div>
          </div>
        </div>
      )}

      {me.status === 'invited' && me.rsvpBy && (
        <section className="card stack" style={{ borderTop: '5px solid var(--flare)' }} aria-labelledby="rsvp-h">
          <span className="tag tag-brand">{me.refilled ? 'A place opened up for you' : `Wave ${me.wave}`}</span>
          <h2 id="rsvp-h" style={{ fontSize: 'clamp(26px, 3vw, 34px)' }}>You are in. Can you come?</h2>
          <p className="muted" style={{ fontSize: 17 }}>RSVP by <b>{fmtDateTime(me.rsvpBy)}</b>, which is {until(me.rsvpBy, state.now)} from now. If you can't come, say so and the next person on the waitlist gets your place right away.</p>
          <div className="row">
            <button type="button" className="btn btn-primary" onClick={() => answer(true)}>Yes, I'll be there</button>
            <button type="button" className="btn btn-ghost" onClick={() => setConfirmNo(true)}>I can't make it</button>
          </div>
        </section>
      )}

      {(me.status === 'declined' || me.status === 'withdrawn' || me.status === 'expired') && (
        <div className="note note-stop"><CircleAlert aria-hidden="true" /><span>{me.status === 'expired' ? 'Your invitation expired before we got an RSVP, so the place went to the next person on the waitlist. Email the organizers if this was a mistake.' : 'You told us you can\'t come. Thanks for letting us know. Your place went to someone on the waitlist.'}</span></div>
      )}

      {me.status === 'confirmed' && (
        <>
          <div className="cards-3">
            <Link href="/me/pass" className="card stack-s" style={{ textDecoration: 'none', color: 'inherit' }}>
              <Ticket aria-hidden="true" />
              <h2 style={{ fontSize: 19 }}>Event pass</h2>
              <p className="small muted">{me.checkedInAt ? `Checked in ${fmtTime(me.checkedInAt)}` : 'Show the QR code at the door. Add it to Apple or Google Wallet.'}</p>
            </Link>
            <Link href={team ? '/me/team' : '/me/match'} className="card stack-s" style={{ textDecoration: 'none', color: 'inherit' }}>
              <Users aria-hidden="true" />
              <h2 style={{ fontSize: 19 }}>{team ? team.name : 'Find a team'}</h2>
              <p className="small muted">{team ? `${team.members.length} of ${state.settings.teamMax} people · ${missionById(team.mission).short}${team.table ? ` · table ${team.table}` : ''}` : `Team lists lock ${fmtDateTime(state.settings.teamLockAt)}.`}</p>
            </Link>
            <Link href="/me/submit" className="card stack-s" style={{ textDecoration: 'none', color: 'inherit' }}>
              <Upload aria-hidden="true" />
              <h2 style={{ fontSize: 19 }}>Project</h2>
              <p className="small muted">{sub ? `${sub.title}, submitted ${fmtDateTime(sub.submittedAt)}` : `Due ${fmtDateTime(state.settings.submitBy)}`}</p>
            </Link>
          </div>

          {!team && !E.teamsLocked(state) && (
            <div className="note note-warn"><CircleAlert aria-hidden="true" /><span>You are not on a team yet. Team lists lock in {until(state.settings.teamLockAt, state.now)}. <Link href="/me/match">See teams that need your skills</Link> or come to the matching session in Hall B at 7 PM Friday.</span></div>
          )}

          <div className="layout-2">
            <section className="card" aria-labelledby="next-h">
              <div className="card-head"><h2 id="next-h">Coming up</h2><Link href="/handbook#schedule" className="small">Full schedule</Link></div>
              {nextUp ? (
                <div className="row" style={{ alignItems: 'flex-start', flexWrap: 'nowrap' }}>
                  <div style={{ minWidth: 92 }}>
                    <div className="figure-value" style={{ fontSize: 30 }}>{fmtTime(nextUp.at)}</div>
                    <div className="small faint">{until(nextUp.at, state.now) === 'now' ? 'On now' : `in ${until(nextUp.at, state.now)}`}</div>
                  </div>
                  <div><strong style={{ fontSize: 18 }}>{nextUp.title}</strong><p className="muted small">{nextUp.where}</p>{nextUp.note && <p className="small">{nextUp.note}</p>}</div>
                </div>
              ) : <p className="muted">The event has ended. Thanks for building with us.</p>}
              <hr className="divider" style={{ margin: '18px 0' }} />
              <div className="row">
                <Link href="/me/help" className="btn btn-ghost btn-s"><LifeBuoy aria-hidden="true" /> Ask a mentor</Link>
                <Link href="/me/help#book" className="btn btn-ghost btn-s"><CalendarClock aria-hidden="true" /> Book office hours</Link>
              </div>
            </section>
            <section className="card" aria-labelledby="ann-h">
              <div className="card-head"><h2 id="ann-h">Latest updates</h2><Link href="/me/updates" className="small">All updates</Link></div>
              {pinned.length ? (
                <ul className="list">
                  {pinned.map((a) => (
                    <li key={a.id}>
                      <div className="row" style={{ gap: 8 }}><Megaphone aria-hidden="true" style={{ width: 16, height: 16 }} /><strong>{a.title}</strong></div>
                      <p className="small muted">{a.body}</p>
                    </li>
                  ))}
                </ul>
              ) : <p className="muted small">No updates yet.</p>}
            </section>
          </div>

          {team && (
            <section className="card row" aria-label="Your team" style={{ flexWrap: 'nowrap' }}>
              <Patch mission={team.mission} />
              <div className="grow">
                <strong style={{ fontSize: 18 }}>{team.name}</strong>
                <p className="small muted">{team.members.map((id) => state.people.find((p) => p.id === id)?.first).join(', ')}</p>
              </div>
              <Link href="/me/team" className="btn btn-quiet">Open team <ArrowRight aria-hidden="true" /></Link>
            </section>
          )}
        </>
      )}

      <Dialog
        open={confirmNo}
        onClose={() => setConfirmNo(false)}
        title="Give up your place?"
        footer={<><button type="button" className="btn btn-ghost" onClick={() => setConfirmNo(false)}>Keep my place</button><button type="button" className="btn btn-danger" onClick={() => answer(false)}>Yes, give it up</button></>}
      >
        <p>The next person on the waitlist gets your place right away. You can't undo this.</p>
      </Dialog>
    </>
  );
}
