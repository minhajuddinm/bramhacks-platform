'use client';
import type { Channel } from '@/lib/types';

export function MailPreview({ channel, to, subject, body, state }: { channel: Channel; to: string; subject?: string; body: string; state?: string }) {
  if (channel === 'sms') {
    return (
      <div className="sms" aria-label={`Text message to ${to}`}>
        <span className="tiny faint">Text to {to}{state ? ` · ${state}` : ''}</span>
        <div className="bubble">{body}</div>
      </div>
    );
  }
  return (
    <div className="mail" aria-label={`Email to ${to}`}>
      <div className="mail-brand" />
      <div className="mail-head">
        <span><span className="faint">From</span> BramHacks, City of Brampton</span>
        <span><span className="faint">To</span> {to}</span>
        <strong>{subject}</strong>
        {state && <span className="tiny faint">{state}</span>}
      </div>
      <div className="mail-body">{body}</div>
    </div>
  );
}
