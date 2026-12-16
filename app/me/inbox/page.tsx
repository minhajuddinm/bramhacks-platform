'use client';
import { useState } from 'react';
import { Mail, MessageSquareText } from 'lucide-react';
import { AppShell, PageHead } from '@/components/AppShell';
import { MailPreview } from '@/components/MailPreview';
import { usePageTitle } from '@/components/ui';
import { useMine } from '@/components/participant';
import { useStore } from '@/lib/store';
import { renderItem } from '@/lib/templates';
import { fmtDateTime } from '@/lib/format';

export default function InboxPage() {
  usePageTitle('Messages');
  return <AppShell role="participant"><Body /></AppShell>;
}

function Body() {
  const { state } = useStore();
  const { me } = useMine();
  const items = me ? state.outbox.filter((o) => o.personId === me.id && o.state !== 'blocked-no-consent').sort((a, b) => b.at - a.at) : [];
  const [open, setOpen] = useState<string | null>(null);
  const sel = items.find((i) => i.id === open) ?? items[0];
  const r = sel ? renderItem(sel, state) : null;
  if (!me) return null;
  return (
    <>
      <PageHead title="Messages" sub={`Every email${me.smsConsent ? ' and text' : ''} the platform sent you, in one place. In this demo nothing leaves the browser.`} />
      {items.length === 0 ? <p className="muted">No messages yet.</p> : (
        <div className="layout-2-even">
          <ul className="list card" aria-label="Messages">
            {items.map((o) => {
              const x = renderItem(o, state);
              return (
                <li key={o.id}>
                  <button type="button" onClick={() => setOpen(o.id)} aria-current={sel?.id === o.id ? 'true' : undefined} className="list-btn">
                    {o.channel === 'email' ? <Mail aria-hidden="true" style={{ width: 18 }} /> : <MessageSquareText aria-hidden="true" style={{ width: 18 }} />}
                    <span><span>{o.channel === 'email' ? x?.subject : 'Text message'}</span><br /><span className="tiny faint">{fmtDateTime(o.at)}</span></span>
                  </button>
                </li>
              );
            })}
          </ul>
          {sel && r && <MailPreview channel={sel.channel} to={sel.channel === 'email' ? me.email : me.phone} subject={r.subject} body={r.body} state={sel.state === 'preview' ? 'Preview, not sent' : 'Sent'} />}
        </div>
      )}
    </>
  );
}
