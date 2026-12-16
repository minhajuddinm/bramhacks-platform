'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { ScanLine, Search } from 'lucide-react';
import { AppShell, PageHead } from '@/components/AppShell';
import { Bar, Figure, usePageTitle } from '@/components/ui';
import { useStore } from '@/lib/store';
import { fmtTime, pct } from '@/lib/format';
import * as E from '@/lib/engine';

export default function CheckinAdmin() {
  usePageTitle('Check-in');
  return <AppShell role="organizer"><Body /></AppShell>;
}

function Body() {
  const { state, act } = useStore();
  const [q, setQ] = useState('');
  const c = E.counts(state);
  const confirmed = state.people.filter((p) => p.status === 'confirmed');
  const inside = confirmed.filter((p) => p.checkedInAt).sort((a, b) => b.checkedInAt! - a.checkedInAt!);
  const out = useMemo(() => confirmed.filter((p) => !p.checkedInAt && (!q.trim() || `${p.first} ${p.last} ${p.code} ${p.email}`.toLowerCase().includes(q.trim().toLowerCase()))), [confirmed, q]);
  const badges = inside.filter((p) => p.badgePrintedAt).length;
  const minors = inside.filter((p) => !p.age18).length;

  return (
    <>
      <PageHead title="Check-in" sub="Live count from every door station. Door staff use the scanner; you can check someone in by hand from the list below."
        actions={<Link className="btn btn-primary" href="/door"><ScanLine aria-hidden="true" /> Open door scanner</Link>} />
      <div className="figures">
        <Figure label="Checked in" value={c.checkedIn} sub={`${pct(c.checkedIn, c.confirmed)} of confirmed`} />
        <Figure label="Not arrived" value={c.confirmed - c.checkedIn} />
        <Figure label="Badges printed" value={badges} sub={`${inside.length - badges} still to print`} />
        <Figure label="Under 18 inside" value={minors} sub="Guardian forms collected at door" />
      </div>
      <div className="card stack-s">
        <Bar label="Arrivals" parts={[{ name: 'Checked in', value: c.checkedIn, cls: 'go' }, { name: 'Not arrived', value: c.confirmed - c.checkedIn, cls: 'muted' }]} />
      </div>
      <div className="layout-2-even">
        <section className="card stack" aria-labelledby="out-h">
          <h2 id="out-h" style={{ fontSize: 19 }}>Not arrived ({c.confirmed - c.checkedIn})</h2>
          <div className="field">
            <label htmlFor="q">Search name, email or code</label>
            <div className="input-icon"><Search aria-hidden="true" /><input id="q" className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          </div>
          <ul className="list">
            {out.slice(0, 30).map((p) => (
              <li key={p.id} className="row-between">
                <span><b>{p.first} {p.last}</b><br /><span className="tiny faint mono">{p.code}</span></span>
                <button type="button" className="btn btn-ghost btn-s" onClick={() => act((s) => E.checkIn(s, p.code).state, `${p.first} ${p.last} checked in.`)}>Check in</button>
              </li>
            ))}
          </ul>
          {out.length > 30 && <p className="tiny faint">Showing 30 of {out.length}. Search to narrow.</p>}
        </section>
        <section className="card stack" aria-labelledby="in-h">
          <h2 id="in-h" style={{ fontSize: 19 }}>Latest arrivals</h2>
          <div className="table-wrap"><table className="stack-table">
            <thead><tr><th scope="col">Name</th><th scope="col">Time</th><th scope="col">Badge</th></tr></thead>
            <tbody>
              {inside.slice(0, 15).map((p) => (
                <tr key={p.id}>
                  <td data-l="Name">{p.first} {p.last}{!p.age18 && <span className="tag tag-warn" style={{ marginLeft: 6 }}>Under 18</span>}</td>
                  <td data-l="Time" className="num">{fmtTime(p.checkedInAt!)}</td>
                  <td data-l="Badge">{p.badgePrintedAt ? 'Printed' : <span className="faint">Not yet</span>}</td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </section>
      </div>
    </>
  );
}
