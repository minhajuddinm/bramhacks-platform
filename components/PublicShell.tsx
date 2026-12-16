'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { Mark } from './ui';
import { EVENT } from '@/lib/data';

const LINKS = [
  { href: '/#missions', label: 'Missions' },
  { href: '/#schedule', label: 'Schedule' },
  { href: '/handbook', label: 'Handbook' },
  { href: '/handbook#faq', label: 'FAQ' },
];

export function PublicShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <>
      <header className="pnav">
        <div className="wrap">
          <Link href="/" className="mark" aria-label="BramHacks 2027 home">
            <Mark />
          </Link>
          <button type="button" className="icon-btn menu-btn" aria-expanded={open} aria-controls="pnav-links" onClick={() => setOpen((o) => !o)} aria-label={open ? 'Close menu' : 'Open menu'}>
            {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </button>
          <nav id="pnav-links" className={open ? 'open' : ''} aria-label="Main">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} aria-current={path === l.href ? 'page' : undefined} onClick={() => setOpen(false)}>{l.label}</Link>
            ))}
            <Link href="/login" onClick={() => setOpen(false)} aria-current={path === '/login' ? 'page' : undefined}>Sign in</Link>
            <Link href="/apply" className="btn btn-primary btn-s" onClick={() => setOpen(false)}>Apply</Link>
          </nav>
        </div>
      </header>
      <main id="main" tabIndex={-1}>{children}</main>
      <footer className="foot">
        <div className="wrap">
          <div className="stack-s">
            <Link href="/" className="mark" aria-label="BramHacks 2027 home"><Mark /></Link>
            <p>{EVENT.dates}. {EVENT.venue}.</p>
            <p>Run by the {EVENT.host}. Questions: {EVENT.contact}.</p>
            <p className="tiny faint">Personal information on this site is collected under the Municipal Freedom of Information and Protection of Privacy Act (MFIPPA) to run BramHacks 2027. This demo stores sample data in your browser only.</p>
          </div>
          <div>
            <h2 className="foot-h">Event</h2>
            <ul>
              <li><Link href="/apply">Apply</Link></li>
              <li><Link href="/handbook">Participant handbook</Link></li>
              <li><Link href="/handbook#conduct">Code of conduct</Link></li>
              <li><Link href="/handbook#directions">Getting there</Link></li>
            </ul>
          </div>
          <div>
            <h2 className="foot-h">Platform</h2>
            <ul>
              <li><Link href="/login">Demo sign-in</Link></li>
              <li><Link href="/handbook#privacy">Privacy and your data</Link></li>
              <li><Link href="/handbook#accessibility">Accessibility</Link></li>
            </ul>
          </div>
        </div>
      </footer>
    </>
  );
}
