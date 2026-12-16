'use client';
import Link from 'next/link';
import { useStore } from '@/lib/store';
import { PHASES } from '@/lib/seed';
import { fmtDateTime } from '@/lib/format';
import * as E from '@/lib/engine';
import type { Phase } from '@/lib/types';

export function DemoBar() {
  const { state, loadPhase, act, session } = useStore();
  const jump = (ms: number, label: string) =>
    act((s) => {
      const r = E.sweep({ ...s, now: s.now + ms });
      return r.state;
    }, `Clock moved ${label}. Expired invitations were swept and places refilled.`);

  return (
    <div className="demo-bar" role="region" aria-label="Demo controls">
      <div className="wrap">
        <span className="demo-tag">Demo build with sample data</span>
        <span className="demo-clock" aria-label={`Simulated time ${fmtDateTime(state.now)}`}>
          {fmtDateTime(state.now)} ET
        </span>
        <label>
          <span className="sr">Demo phase</span>
          <select value={state.phase} onChange={(e) => loadPhase(e.target.value as Phase)}>
            {PHASES.map((p) => (
              <option key={p.id} value={p.id}>{p.label}: {p.when}</option>
            ))}
          </select>
        </label>
        <button type="button" className="demo-btn" onClick={() => jump(E.HOUR, 'forward 1 hour')}>+1 hour</button>
        <button type="button" className="demo-btn" onClick={() => jump(24 * E.HOUR, 'forward 1 day')}>+1 day</button>
        <span className="push" />
        <Link href="/login" className="demo-btn" style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}>
          {session ? `Viewing as ${session.name}` : 'Choose a demo role'}
        </Link>
      </div>
    </div>
  );
}
