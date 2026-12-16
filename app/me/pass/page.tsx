'use client';
import { useState } from 'react';
import { CircleCheck, Printer } from 'lucide-react';
import { AppShell, PageHead } from '@/components/AppShell';
import { Dialog, QR, usePageTitle } from '@/components/ui';
import { NeedsConfirmed, useMine } from '@/components/participant';
import { useStore } from '@/lib/store';
import { EVENT, missionById } from '@/lib/data';
import { fmtTime } from '@/lib/format';
import * as E from '@/lib/engine';

type WalletReply = { mode: 'live' | 'preview'; url?: string; needs?: string[]; pass?: Record<string, unknown> };

export default function PassPage() {
  usePageTitle('Event pass');
  return <AppShell role="participant"><Body /></AppShell>;
}

function AppleMark() {
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M16.4 12.6c0-2.4 2-3.5 2-3.6-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.9-3.5.9s-1.8-.9-3-.8C7 7.3 5.6 8.2 4.8 9.6c-1.7 2.9-.4 7.2 1.2 9.6.8 1.2 1.7 2.4 3 2.4 1.2-.1 1.6-.8 3.1-.8 1.4 0 1.8.8 3.1.8 1.3 0 2.1-1.2 2.9-2.3.9-1.3 1.3-2.6 1.3-2.7 0 0-2.5-1-2.5-3.9zM14.2 5.6c.6-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.4-.6.7-1.1 1.8-1 2.9 1 .1 2.1-.6 2.8-1.3z" /></svg>;
}
function GoogleMark() {
  return <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="13" rx="2.5" fill="#4285F4" /><rect x="3" y="9" width="18" height="10" rx="2.5" fill="#34A853" /><rect x="3" y="12" width="18" height="7" rx="2.5" fill="#FBBC04" /><rect x="3" y="15" width="18" height="4" rx="2" fill="#EA4335" /></svg>;
}

function Body() {
  const { state, act } = useStore();
  const { me, team } = useMine();
  const [wallet, setWallet] = useState<{ kind: 'Apple' | 'Google'; reply?: WalletReply; error?: string } | null>(null);
  const [withdraw, setWithdraw] = useState(false);
  if (!me || me.status !== 'confirmed') return <><PageHead title="Event pass" /><NeedsConfirmed me={me} what="Your pass" /></>;

  const addToWallet = async (kind: 'Apple' | 'Google') => {
    setWallet({ kind });
    try {
      const res = await fetch(`/api/wallet/${kind.toLowerCase()}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ code: me.code, name: `${me.first} ${me.last}`, team: team?.name, table: team?.table, mission: team ? missionById(team.mission).short : undefined }),
      });
      const reply = (await res.json()) as WalletReply;
      if (reply.mode === 'live' && reply.url) {
        window.location.href = reply.url;
        return;
      }
      setWallet({ kind, reply });
    } catch {
      setWallet({ kind, error: 'The pass service did not answer. Show the QR code on this page at the door instead.' });
    }
  };

  return (
    <>
      <PageHead title="Event pass" sub="Show this QR code at the door. Staff scan it, check you in and print your badge." />
      {me.checkedInAt && <div className="note note-go"><CircleCheck aria-hidden="true" /><span>You checked in at {fmtTime(me.checkedInAt)}. Welcome to {EVENT.name}.</span></div>}

      <div className="print-area" style={{ maxWidth: 760 }}>
        <div className="ticket">
          <div className="ticket-main">
            <div className="event">BramHacks<span>27</span></div>
            <dl>
              <div><dt>Name</dt><dd>{me.first} {me.last}</dd></div>
              <div><dt>Pronouns</dt><dd>{me.pronouns || 'Not shown'}</dd></div>
              <div><dt>Team</dt><dd>{team?.name ?? 'Not on a team yet'}</dd></div>
              <div><dt>Table</dt><dd>{team?.table ?? 'Assigned Friday'}</dd></div>
              <div><dt>Doors</dt><dd>Fri, Mar 12, 5:00 PM</dd></div>
              <div><dt>Status</dt><dd>{me.checkedInAt ? 'Checked in' : 'Confirmed'}</dd></div>
            </dl>
          </div>
          <div className="ticket-qr">
            <QR value={me.code} label={`QR code for pass ${me.code}`} />
            <span className="code">{me.code}</span>
            <span className="tiny" style={{ color: '#3d4856' }}>Admit one · ID required</span>
          </div>
        </div>
      </div>

      <div className="wallet-btns">
        <button type="button" className="wallet-btn" onClick={() => addToWallet('Apple')}><AppleMark /><span><small>Add to</small>Apple Wallet</span></button>
        <button type="button" className="wallet-btn" onClick={() => addToWallet('Google')}><GoogleMark /><span><small>Add to</small>Google Wallet</span></button>
        <button type="button" className="btn btn-ghost" onClick={() => window.print()}><Printer aria-hidden="true" /> Print pass</button>
      </div>
      <p className="small muted" style={{ maxWidth: '64ch' }}>Your pass updates in your wallet if your team or table changes. Lost your phone? Give your name and photo ID at the door; staff can look you up.</p>

      <div style={{ borderTop: '1px solid var(--line)', paddingTop: 18 }}>
        <button type="button" className="btn btn-quiet btn-s" style={{ color: 'var(--stop)' }} onClick={() => setWithdraw(true)}>I can no longer come</button>
      </div>

      <Dialog open={!!wallet} onClose={() => setWallet(null)} title={`${wallet?.kind ?? ''} Wallet pass`} footer={<button type="button" className="btn btn-primary" onClick={() => setWallet(null)}>Done</button>}>
        {!wallet?.reply && !wallet?.error && <p aria-live="polite">Building your pass</p>}
        {wallet?.error && <p className="err">{wallet.error}</p>}
        {wallet?.reply?.mode === 'preview' && (
          <div className="stack">
            <p>The demo built the pass but cannot add it to a wallet yet. To go live the City needs:</p>
            <ul className="prose" style={{ paddingLeft: 20 }}>{wallet.reply.needs?.map((n) => <li key={n}>{n}</li>)}</ul>
            <details>
              <summary className="small" style={{ cursor: 'pointer' }}>Show the pass data the server built</summary>
              <pre className="mono tiny" style={{ whiteSpace: 'pre-wrap', background: 'var(--sunk)', padding: 12, borderRadius: 6, marginTop: 8 }}>{JSON.stringify(wallet.reply.pass, null, 2)}</pre>
            </details>
          </div>
        )}
      </Dialog>

      <Dialog open={withdraw} onClose={() => setWithdraw(false)} title="Give up your place?" footer={<><button type="button" className="btn btn-ghost" onClick={() => setWithdraw(false)}>Keep my place</button><button type="button" className="btn btn-danger" onClick={() => { act((s) => E.rsvp(s, me.id, false), 'You withdrew. The next person on the waitlist got your place.'); setWithdraw(false); }}>Yes, withdraw</button></>}>
        <p>You leave your team and the next person on the waitlist gets your place right away. You can't undo this.</p>
      </Dialog>
    </>
  );
}
