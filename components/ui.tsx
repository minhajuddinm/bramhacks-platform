'use client';
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import QRCode from 'qrcode';
import { X } from 'lucide-react';
import { missionById } from '@/lib/data';
import type { Status } from '@/lib/types';

export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = `${title} · BramHacks 2027`;
  }, [title]);
}

/** Wordmark: a yellow hazard tile with a black orbit and a rising dot. */
export function Mark({ sub = true }: { sub?: boolean }) {
  return (
    <>
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <rect x="1" y="1" width="30" height="30" rx="3" fill="#ffd400" />
        <ellipse cx="16" cy="17" rx="11" ry="4.4" fill="none" stroke="#0a0a0a" strokeWidth="2" transform="rotate(-28 16 17)" />
        <circle cx="16" cy="17" r="4.2" fill="#0a0a0a" />
        <circle cx="24.6" cy="10.4" r="2.6" fill="#0a0a0a" />
      </svg>
      <span>
        BramHacks<span style={{ color: 'var(--brand)' }}>27</span>
        {sub && <small>City of Brampton</small>}
      </span>
    </>
  );
}

const GLYPHS: Record<string, ReactNode> = {
  orbit: (
    <>
      <ellipse cx="32" cy="32" rx="17" ry="7" fill="none" stroke="currentColor" strokeWidth="2.4" transform="rotate(-24 32 32)" />
      <circle cx="32" cy="32" r="6" fill="currentColor" />
      <circle cx="47" cy="25" r="3" fill="currentColor" />
    </>
  ),
  pulse: <path d="M14 34h9l4-10 6 18 5-12 3 4h9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />,
  antenna: (
    <>
      <path d="M22 40a14 14 0 0 1 20-20" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <path d="M27 35a7 7 0 0 1 10-10" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      <circle cx="32" cy="30" r="3" fill="currentColor" />
      <path d="M32 33v14M25 47h14" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  rocket: (
    <>
      <path d="M32 13c7 6 9 15 6 25H26c-3-10-1-19 6-25z" fill="currentColor" />
      <circle cx="32" cy="26" r="3.2" fill="#0a0a0a" />
      <path d="M26 38l-5 6 6-1M38 38l5 6-6-1" fill="currentColor" />
      <path d="M29 42l3 8 3-8" fill="#ffd400" />
    </>
  ),
};

/** Circular mission patch, the badge each team wears. */
export function Patch({ mission, small }: { mission: string; small?: boolean }) {
  const m = missionById(mission);
  return (
    <svg viewBox="0 0 64 64" className={small ? 'patch patch-s' : 'patch'} role="img" aria-label={`${m.name} mission`} style={{ color: `var(${m.hue})` }}>
      <circle cx="32" cy="32" r="31" fill="#0a0a0a" />
      <circle cx="32" cy="32" r="29.5" fill="none" stroke="currentColor" strokeWidth="3" />
      <circle cx="32" cy="32" r="25" fill="none" stroke="currentColor" strokeOpacity=".45" strokeWidth="1.2" strokeDasharray="2 3" />
      {GLYPHS[m.glyph]}
    </svg>
  );
}

const STATUS: Record<Status, { label: string; tone: string }> = {
  applied: { label: 'Applied', tone: '' },
  waitlisted: { label: 'Waitlist', tone: 'tag-warn' },
  invited: { label: 'Invited', tone: 'tag-brand' },
  confirmed: { label: 'Confirmed', tone: 'tag-go' },
  declined: { label: 'Declined', tone: 'tag-stop' },
  expired: { label: 'Expired', tone: 'tag-stop' },
  withdrawn: { label: 'Withdrawn', tone: 'tag-stop' },
};
export const statusLabel = (s: Status) => STATUS[s].label;
export function StatusTag({ status }: { status: Status }) {
  const v = STATUS[status];
  return <span className={`tag ${v.tone}`}>{v.label}</span>;
}

export function Figure({ label, value, unit, sub }: { label: string; value: ReactNode; unit?: string; sub?: ReactNode }) {
  return (
    <div>
      <div className="figure-label">{label}</div>
      <div className="figure-value">
        {value}
        {unit && <small>{unit}</small>}
      </div>
      {sub && <div className="figure-sub">{sub}</div>}
    </div>
  );
}

export function Field({ label, hint, error, children, optional, id: fixedId }: { label: string; hint?: string; error?: string; optional?: boolean; id?: string; children: (ids: { id: string; describedBy?: string; invalid: boolean }) => ReactNode }) {
  const auto = useId();
  const id = fixedId ?? auto;
  const hintId = hint ? `${id}-h` : undefined;
  const errId = error ? `${id}-e` : undefined;
  const describedBy = [hintId, errId].filter(Boolean).join(' ') || undefined;
  return (
    <div className="field">
      <label htmlFor={id}>
        {label}
        {optional && <span className="faint" style={{ fontWeight: 500 }}> (optional)</span>}
      </label>
      {hint && <p className="hint" id={hintId}>{hint}</p>}
      {children({ id, describedBy, invalid: !!error })}
      {error && <p className="err" id={errId}>{error}</p>}
    </div>
  );
}

/** Native dialog with focus return. */
export function Dialog({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      const back = document.activeElement as HTMLElement | null;
      d.showModal();
      const restore = () => back?.focus();
      d.addEventListener('close', restore, { once: true });
    } else if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} className="dlg" aria-labelledby={titleId} onClose={onClose} onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <div className="dlg-head">
        <h2 id={titleId} style={{ fontSize: 22 }}>{title}</h2>
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
          <X aria-hidden="true" />
        </button>
      </div>
      <div className="dlg-body">{children}</div>
      {footer && <div className="dlg-foot">{footer}</div>}
    </dialog>
  );
}

export function QR({ value, size = 180, label }: { value: string; size?: number; label: string }) {
  const [svg, setSvg] = useState('');
  useEffect(() => {
    let live = true;
    QRCode.toString(value, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#0a0a0a', light: '#ffffff' } }).then((s) => live && setSvg(s));
    return () => { live = false; };
  }, [value]);
  return (
    <div role="img" aria-label={label} style={{ width: size, height: size, background: '#fff' }}>
      {svg && <div aria-hidden="true" style={{ width: size, height: size }} dangerouslySetInnerHTML={{ __html: svg }} />}
    </div>
  );
}

export function Empty({ icon, title, children }: { icon?: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      {icon}
      <strong>{title}</strong>
      {children && <div className="small">{children}</div>}
    </div>
  );
}

export function Bar({ parts, label }: { parts: { value: number; cls?: string; name: string }[]; label: string }) {
  const total = Math.max(1, parts.reduce((a, p) => a + p.value, 0));
  return (
    <div>
      <div className="bar bar-lg" role="img" aria-label={`${label}: ${parts.map((p) => `${p.name} ${p.value}`).join(', ')}`}>
        {parts.map((p) => <i key={p.name} className={p.cls} style={{ width: `${(p.value / total) * 100}%` }} />)}
      </div>
      <div className="legend" aria-hidden="true">
        {parts.map((p) => (
          <span key={p.name}>
            <i style={{ background: p.cls === 'go' ? 'var(--go)' : p.cls === 'flare' ? 'var(--flare)' : p.cls === 'warn' ? 'var(--warn)' : p.cls === 'muted' ? 'var(--line-2)' : p.cls === 'stop' ? 'var(--stop)' : 'var(--brand)' }} />
            {p.name} <b className="num">{p.value}</b>
          </span>
        ))}
      </div>
    </div>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange, label }: { tabs: { id: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void; label: string }) {
  return (
    <div className="tabs" role="tablist" aria-label={label}>
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          role="tab"
          id={`tab-${t.id}`}
          aria-controls={`panel-${t.id}`}
          aria-selected={value === t.id}
          tabIndex={value === t.id ? 0 : -1}
          onClick={() => onChange(t.id)}
          onKeyDown={(e) => {
            const i = tabs.findIndex((x) => x.id === value);
            if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
              const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
              onChange(n.id);
              requestAnimationFrame(() => (e.currentTarget.parentElement?.querySelector('[aria-selected="true"]') as HTMLElement | null)?.focus());
            }
          }}
        >
          {t.label}
          {t.count !== undefined && <span className="faint num"> {t.count}</span>}
        </button>
      ))}
    </div>
  );
}
