'use client';
import { useRouter } from 'next/navigation';
import type { ComponentType } from 'react';
import { Gavel, Hourglass, LifeBuoy, MailOpen, ScanLine, ShieldCheck, UserRound } from 'lucide-react';
import { PublicShell } from '@/components/PublicShell';
import { usePageTitle } from '@/components/ui';
import { useStore } from '@/lib/store';
import type { Role } from '@/lib/types';

interface Option { role: Role; personId?: string; title: string; who: string; body: string; goes: string; href: string; icon: ComponentType<{ 'aria-hidden'?: boolean }> }

export default function Login() {
  usePageTitle('Demo sign-in');
  const { state, signIn } = useStore();
  const router = useRouter();
  const invited = state.people.find((p) => p.status === 'invited' && p.id !== 'p-demo');
  const waitlisted = state.people.filter((p) => p.status === 'waitlisted').sort((a, b) => (a.waitlistPos ?? 0) - (b.waitlistPos ?? 0))[0];

  const options: Option[] = [
    { role: 'participant', personId: 'p-demo', title: 'Participant', who: 'Aisha Rahman, confirmed', body: 'Team, chat, pass for Apple or Google Wallet, mentor booking, help queue, project submission.', goes: '/me', href: '/me', icon: UserRound },
    ...(invited ? [{ role: 'participant' as Role, personId: invited.id, title: 'Invited applicant', who: `${invited.first} ${invited.last}, waiting to RSVP`, body: 'See the RSVP screen with the deadline. Say no and watch the waitlist refill.', goes: '/me', href: '/me', icon: MailOpen }] : []),
    ...(waitlisted ? [{ role: 'participant' as Role, personId: waitlisted.id, title: 'Waitlisted applicant', who: `${waitlisted.first} ${waitlisted.last}, number ${waitlisted.waitlistPos}`, body: 'See the waitlist position and what happens when a place opens.', goes: '/me', href: '/me', icon: Hourglass }] : []),
    { role: 'organizer', title: 'Organizer', who: 'City staff', body: 'Review applicants, send waves, preview every email and text, lock teams, run judging, answer questions, export data.', goes: '/admin', href: '/admin', icon: ShieldCheck },
    { role: 'judge', title: 'Judge', who: 'Priya Sandhu', body: 'Briefing, rubric and the projects assigned to you. Scores lock once you submit them.', goes: '/judge', href: '/judge', icon: Gavel },
    { role: 'mentor', title: 'Mentor', who: 'Daniel Okafor', body: 'Claim help requests from the queue and see your booked office hours.', goes: '/mentor', href: '/mentor', icon: LifeBuoy },
    { role: 'door', title: 'Door staff', who: 'Station 2', body: 'Scan passes with the camera or type a code, check people in and print badges.', goes: '/door', href: '/door', icon: ScanLine },
  ];

  return (
    <PublicShell>
      <section className="band">
        <div className="wrap stack-l">
          <div className="stack" style={{ maxWidth: 720 }}>
            <span className="eyebrow">Demo sign-in</span>
            <h1 style={{ textTransform: 'uppercase', fontSize: 'clamp(40px, 6vw, 76px)', lineHeight: .9 }}>Pick who you want to be</h1>
            <p className="muted" style={{ fontSize: 18 }}>Press one of the cards below. You land on that person&rsquo;s home screen with a yellow box telling you what to do next. You can switch roles any time from the yellow bar at the top.</p>
          </div>
          <ol className="how" aria-label="How the demo works">
            <li><b>Pick a role</b> below</li>
            <li><b>Follow the yellow box</b> on each screen</li>
            <li><b>Change the phase</b> in the top bar to jump to Friday or judging</li>
          </ol>
          <p className="small muted">No passwords here. The live platform signs people in with a one-time email link, and organizers sign in with City accounts. Everything you do stays in this browser.</p>
          <div className="roles">
            {options.map((o) => {
              const Icon = o.icon;
              return (
                <button key={o.title} type="button" className="role" onClick={() => { signIn(o.role, o.personId); router.push(o.href); }}>
                  <span className="ic"><Icon aria-hidden={true} /></span>
                  <strong>{o.title}</strong>
                  <span className="small" style={{ fontWeight: 600 }}>{o.who}</span>
                  <p>{o.body}</p>
                  <span className="goes" aria-hidden="true">{o.goes}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
