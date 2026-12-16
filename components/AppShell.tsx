'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { ComponentType, ReactNode } from 'react';
import {
  BarChart3, ClipboardCheck, Database, Gavel, Inbox, LayoutDashboard, LifeBuoy, ListChecks, LogOut, Mail, Megaphone,
  QrCode, ScanLine, Send, Ticket, Upload, UserPlus, Users, Waves, BookOpen, CalendarClock, ArrowRight, CheckCircle2, Clock,
} from 'lucide-react';
import { guide, type NextInfo } from '@/lib/guide';
import { Mark } from './ui';
import { PERSONAS, useStore } from '@/lib/store';
import * as E from '@/lib/engine';
import type { Role, State } from '@/lib/types';

interface Item { href: string; label: string; icon: ComponentType<{ 'aria-hidden'?: boolean }>; count?: (s: State, id?: string) => number }

const NAV: Record<Role, { title: string; items: Item[] }> = {
  participant: {
    title: 'Participant',
    items: [
      { href: '/me', label: 'Home', icon: LayoutDashboard },
      { href: '/me/team', label: 'My team', icon: Users },
      { href: '/me/match', label: 'Find teammates', icon: UserPlus },
      { href: '/me/pass', label: 'Event pass', icon: Ticket },
      { href: '/me/submit', label: 'Submit project', icon: Upload },
      { href: '/me/help', label: 'Mentors and help', icon: LifeBuoy },
      { href: '/me/updates', label: 'Updates and Q&A', icon: Megaphone },
      { href: '/me/inbox', label: 'Messages', icon: Inbox },
    ],
  },
  organizer: {
    title: 'Organizer',
    items: [
      { href: '/admin', label: 'Overview', icon: BarChart3 },
      { href: '/admin/applicants', label: 'Applicants', icon: ListChecks },
      { href: '/admin/waves', label: 'Waves and RSVPs', icon: Waves },
      { href: '/admin/messages', label: 'Email and text', icon: Send },
      { href: '/admin/teams', label: 'Teams', icon: Users },
      { href: '/admin/checkin', label: 'Check-in', icon: QrCode },
      { href: '/admin/judging', label: 'Judging', icon: Gavel },
      { href: '/admin/updates', label: 'Announcements and Q&A', icon: Megaphone, count: (s) => s.questions.filter((q) => !q.answer).length },
      { href: '/admin/mentors', label: 'Mentors', icon: LifeBuoy, count: (s) => E.openTickets(s).filter((t) => !t.claimedBy).length },
      { href: '/admin/data', label: 'Data and privacy', icon: Database },
    ],
  },
  judge: {
    title: 'Judge',
    items: [
      { href: '/judge', label: 'My projects', icon: ClipboardCheck },
      { href: '/judge/briefing', label: 'Briefing and rubric', icon: BookOpen },
    ],
  },
  mentor: {
    title: 'Mentor',
    items: [
      { href: '/mentor', label: 'Help queue', icon: LifeBuoy, count: (s) => E.openTickets(s).filter((t) => !t.claimedBy).length },
      { href: '/mentor/slots', label: 'My office hours', icon: CalendarClock },
    ],
  },
  door: {
    title: 'Door staff',
    items: [{ href: '/door', label: 'Scan passes', icon: ScanLine }],
  },
};

const ROLE_COPY: Record<Role, string> = {
  participant: 'This page is for participants. The demo signs you in as Aisha Rahman, a confirmed participant.',
  organizer: 'This page is for City staff running the event.',
  judge: 'This page is for judges. The demo signs you in as Priya Sandhu.',
  mentor: 'This page is for mentors. The demo signs you in as Daniel Okafor.',
  door: 'This page is for door staff scanning passes.',
};

export function AppShell({ role, children }: { role: Role; children: ReactNode }) {
  const { session, signIn, signOut, state } = useStore();
  const path = usePathname();
  const nav = NAV[role];

  if (!session || session.role !== role) {
    return (
      <main id="main" tabIndex={-1} className="wrap" style={{ paddingBlock: '72px' }}>
        <div className="card stack" style={{ maxWidth: 560, marginInline: 'auto' }}>
          <Link href="/" className="mark" aria-label="BramHacks 2027 home"><Mark /></Link>
          <h1 style={{ fontSize: 30 }}>Sign in as {nav.title.toLowerCase()}</h1>
          <p className="muted">{ROLE_COPY[role]}</p>
          <div className="row">
            <button type="button" className="btn btn-primary" onClick={() => signIn(role)}>
              Continue as {PERSONAS[role].name}
            </button>
            <Link href="/login" className="btn btn-ghost">Pick another role</Link>
          </div>
        </div>
      </main>
    );
  }

  const isOn = (href: string) => (href === '/me' || href === '/admin' || href === '/judge' || href === '/mentor' || href === '/door' ? path === href : path.startsWith(href));
  const id = session.personId ?? session.judgeId ?? session.mentorId;

  const links = (cls?: string) =>
    nav.items.map((it) => {
      const n = it.count?.(state, id) ?? 0;
      const Icon = it.icon;
      return (
        <Link key={it.href} href={it.href} className={cls} aria-current={isOn(it.href) ? 'page' : undefined}>
          <Icon aria-hidden={true} />
          <span>{it.label}</span>
          {n > 0 && <span className="count" aria-label={`${n} waiting`}>{n}</span>}
        </Link>
      );
    });

  const initials = session.name.replace(/\(.*?\)|,.*$/g, '').split(/\s+/).filter((w) => /^[A-Za-z]/.test(w)).map((w) => w[0]).slice(0, 2).join('').toUpperCase();

  return (
    <div className="app">
      <aside className="side" aria-label={`${nav.title} navigation`}>
        <Link href="/" className="mark" aria-label="BramHacks 2027 home"><Mark /></Link>
        <nav className="side-nav" aria-label={nav.title}>
          <div className="side-group">{nav.title}</div>
          {links()}
        </nav>
        <div className="side-foot">
          <div className="who">
            <span className="avatar avatar-brand" aria-hidden="true">{initials}</span>
            <span><strong>{session.name}</strong><span>{nav.title}</span></span>
          </div>
          <div className="row" style={{ gap: 6 }}>
            <Link href="/handbook" className="btn btn-quiet btn-s"><BookOpen aria-hidden="true" /> Handbook</Link>
            <button type="button" className="btn btn-quiet btn-s" onClick={signOut}><LogOut aria-hidden="true" /> Sign out</button>
          </div>
        </div>
      </aside>
      <div>
        <div className="mob-nav">
          <div className="top">
            <Link href="/" className="mark" aria-label="BramHacks 2027 home"><Mark sub={false} /></Link>
            <span className="row" style={{ gap: 8 }}>
              <span className="tag tag-plain">{nav.title}</span>
              <button type="button" className="icon-btn" onClick={signOut} aria-label="Sign out"><LogOut aria-hidden="true" /></button>
            </span>
          </div>
          <nav aria-label={`${nav.title} sections`}>{links()}</nav>
        </div>
        <main id="main" tabIndex={-1} className="main">{children}</main>
      </div>
    </div>
  );
}

export function PageHead({ title, sub, actions, steps }: { title: string; sub?: ReactNode; actions?: ReactNode; steps?: string[] }) {
  const pathname = usePathname();
  const { state, session } = useStore();
  const g = guide(pathname, state, session);
  const how = steps ?? g.how;
  return (
    <>
      <div className="page-head">
        <div>
          <h1>{title}</h1>
          {sub && <p>{sub}</p>}
        </div>
        {actions && <div className="row">{actions}</div>}
      </div>
      {g.next && <NextStep {...g.next} />}
      {how && how.length > 0 && (
        <ol className="how" aria-label="How this page works">
          {how.map((h) => <li key={h}>{h}</li>)}
        </ol>
      )}
    </>
  );
}

export function NextStep({ tone, title, body, href, cta }: NextInfo) {
  const Icon = tone === 'done' ? CheckCircle2 : tone === 'wait' ? Clock : ArrowRight;
  return (
    <section className={`next${tone === 'done' ? ' next-done' : tone === 'wait' ? ' next-wait' : ''}`} aria-label="Next step">
      <span className="next-ic"><Icon aria-hidden={true} /></span>
      <div>
        <div className="next-label">{tone === 'done' ? 'Done' : tone === 'wait' ? 'Nothing to do yet' : 'Your next step'}</div>
        <h2>{title}</h2>
        <p>{body}</p>
      </div>
      {href && cta && (
        <div className="next-act">
          {href.startsWith('#') ? <a className={tone === 'act' ? 'btn btn-black' : 'btn'} href={href}>{cta}</a> : <Link className={tone === 'act' ? 'btn btn-black' : 'btn'} href={href}>{cta}</Link>}
        </div>
      )}
    </section>
  );
}

export { Mail };
