'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, CameraOff, CircleAlert, CircleCheck, CircleX, Printer, ScanLine } from 'lucide-react';
import { AppShell, PageHead } from '@/components/AppShell';
import { QR, usePageTitle } from '@/components/ui';
import { useStore } from '@/lib/store';
import { missionById } from '@/lib/data';
import { fmtTime } from '@/lib/format';
import * as E from '@/lib/engine';
import type { Person } from '@/lib/types';

type Scan = { at: number; result: E.CheckResult };

export default function Door() {
  usePageTitle('Door check-in');
  return <AppShell role="door"><Body /></AppShell>;
}

declare global {
  interface Window { BarcodeDetector?: new (o: { formats: string[] }) => { detect: (v: HTMLVideoElement) => Promise<{ rawValue: string }[]> } }
}

function Body() {
  const { state, act } = useStore();
  const [code, setCode] = useState('');
  const [last, setLast] = useState<Scan | null>(null);
  const [history, setHistory] = useState<Scan[]>([]);
  const [cam, setCam] = useState<'off' | 'starting' | 'on' | 'denied' | 'none'>('off');
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const lastCode = useRef<{ v: string; t: number }>({ v: '', t: 0 });
  const resultRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const run = useCallback((raw: string) => {
    if (!raw.trim()) return;
    let res: E.CheckResult | null = null;
    act((s) => { const r = E.checkIn(s, raw); res = r.result; return r.state; });
    if (res) {
      const scan = { at: Date.now(), result: res as E.CheckResult };
      setLast(scan);
      setHistory((h) => [scan, ...h].slice(0, 12));
      requestAnimationFrame(() => resultRef.current?.focus());
    }
    setCode('');
  }, [act]);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCam('off');
  }, []);

  useEffect(() => () => stop(), [stop]);

  const start = async () => {
    if (!navigator.mediaDevices?.getUserMedia) { setCam('none'); return; }
    setCam('starting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      streamRef.current = stream;
      const v = videoRef.current!;
      v.srcObject = stream;
      await v.play();
      setCam('on');
      const detector = window.BarcodeDetector ? new window.BarcodeDetector({ formats: ['qr_code'] }) : null;
      const jsQR = detector ? null : (await import('jsqr')).default;
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      const tick = async () => {
        if (!streamRef.current) return;
        let value = '';
        try {
          if (detector) {
            const found = await detector.detect(v);
            value = found[0]?.rawValue ?? '';
          } else if (jsQR && ctx && v.videoWidth) {
            canvas.width = v.videoWidth; canvas.height = v.videoHeight;
            ctx.drawImage(v, 0, 0);
            const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
            value = jsQR(img.data, img.width, img.height)?.data ?? '';
          }
        } catch { /* keep scanning */ }
        const now = Date.now();
        if (value && (value !== lastCode.current.v || now - lastCode.current.t > 4000)) {
          lastCode.current = { v: value, t: now };
          run(value);
        }
        setTimeout(tick, 250);
      };
      tick();
    } catch {
      setCam('denied');
    }
  };

  const c = E.counts(state);
  const samples = state.people.filter((p) => p.status === 'confirmed' && !p.checkedInAt).slice(0, 3);
  const notConfirmed = state.people.find((p) => p.status === 'waitlisted');

  return (
    <>
      <PageHead title="Door check-in" sub="Scan the QR code on a pass, or type the code under it. Check the person's photo ID matches the name." actions={<span className="tag tag-go num">{c.checkedIn} of {c.confirmed} in</span>} />
      <div className="layout-2-even">
        <div className="stack">
          <div className="scanner">
            <video ref={videoRef} playsInline muted aria-hidden="true" style={{ display: cam === 'on' ? 'block' : 'none' }} />
            {cam === 'on' ? (
              <div className="reticle" aria-hidden="true"><span className="scan-line" /></div>
            ) : (
              <div className="stack" style={{ textAlign: 'center', justifyItems: 'center', padding: 20, position: 'relative' }}>
                <ScanLine aria-hidden="true" style={{ width: 48, height: 48 }} />
                <p>{cam === 'denied' ? 'Camera blocked. Allow camera access in the browser, or type codes below.' : cam === 'none' ? 'This browser has no camera access. Type codes below.' : cam === 'starting' ? 'Starting camera' : 'Camera is off'}</p>
              </div>
            )}
          </div>
          <div className="row">
            {cam === 'on' ? <button type="button" className="btn btn-ghost" onClick={stop}><CameraOff aria-hidden="true" /> Stop camera</button> : <button type="button" className="btn btn-primary" onClick={start}><Camera aria-hidden="true" /> Start camera</button>}
          </div>
          <form className="row" style={{ flexWrap: 'nowrap', alignItems: 'end' }} onSubmit={(e) => { e.preventDefault(); run(code); }}>
            <div className="field grow">
              <label htmlFor="code">Pass code</label>
              <input ref={inputRef} id="code" className="input mono" style={{ fontSize: 20, letterSpacing: '.06em' }} placeholder="BH27-XXXX" autoCapitalize="characters" autoComplete="off" value={code} onChange={(e) => setCode(e.target.value)} />
            </div>
            <button type="submit" className="btn btn-primary">Check in</button>
          </form>
          <div className="card card-tight stack-s">
            <span className="small" style={{ fontWeight: 700 }}>Demo codes</span>
            <div className="row">
              {samples.map((p) => <button key={p.id} type="button" className="btn btn-ghost btn-s mono" onClick={() => run(p.code)}>{p.code}</button>)}
              {notConfirmed && <button type="button" className="btn btn-ghost btn-s mono" onClick={() => run(notConfirmed.code)}>{notConfirmed.code} (waitlist)</button>}
              <button type="button" className="btn btn-ghost btn-s mono" onClick={() => run('BH27-ZZZZ')}>BH27-ZZZZ (fake)</button>
            </div>
            <p className="tiny faint">Or open a participant pass on a phone and point the camera at it.</p>
          </div>
        </div>

        <div className="stack">
          <div ref={resultRef} tabIndex={-1} aria-live="assertive" aria-atomic="true">
            {last ? <Result scan={last} onPrint={(p) => act((s) => E.markBadge(s, p.id), 'Badge sent to the printer.')} /> : (
              <div className="card empty"><ScanLine aria-hidden="true" /><strong>Waiting for the first scan</strong></div>
            )}
          </div>
          {history.length > 1 && (
            <section className="card" aria-labelledby="hist-h">
              <h2 id="hist-h" style={{ fontSize: 16, marginBottom: 8 }}>This station</h2>
              <ul className="list small">
                {history.slice(1).map((h) => {
                  const r = h.result;
                  const name = r.kind === 'unknown' ? r.code : `${r.person.first} ${r.person.last}`;
                  return <li key={h.at} className="row-between"><span>{name}</span><span className={`tag ${r.kind === 'ok' ? 'tag-go' : r.kind === 'already' ? 'tag-warn' : 'tag-stop'}`}>{r.kind === 'ok' ? 'Checked in' : r.kind === 'already' ? 'Already in' : r.kind === 'unknown' ? 'Unknown code' : 'Not confirmed'}</span></li>;
                })}
              </ul>
            </section>
          )}
        </div>
      </div>
    </>
  );
}

function Result({ scan, onPrint }: { scan: Scan; onPrint: (p: Person) => void }) {
  const { state } = useStore();
  const r = scan.result;
  if (r.kind === 'unknown') {
    return <div className="scan-result scan-bad"><CircleX aria-hidden="true" style={{ width: 36, height: 36, color: 'var(--stop)' }} /><h2>No pass with code {r.code}</h2><p>Check the code with the person. If it still fails, send them to the help desk with photo ID.</p></div>;
  }
  const p = state.people.find((x) => x.id === r.person.id) ?? r.person;
  const team = p.teamId ? state.teams.find((t) => t.id === p.teamId) : undefined;
  if (r.kind === 'not-confirmed') {
    return <div className="scan-result scan-bad"><CircleX aria-hidden="true" style={{ width: 36, height: 36, color: 'var(--stop)' }} /><h2>{p.first} {p.last} is not confirmed</h2><p>Their status is {p.status}. Do not admit. Send them to the help desk; staff can check if a place is free.</p></div>;
  }
  return (
    <div className="stack">
      <div className={`scan-result ${r.kind === 'ok' ? 'scan-ok' : 'scan-warn'}`}>
        {r.kind === 'ok' ? <CircleCheck aria-hidden="true" style={{ width: 36, height: 36, color: 'var(--go)' }} /> : <CircleAlert aria-hidden="true" style={{ width: 36, height: 36, color: 'var(--warn)' }} />}
        <h2>{r.kind === 'ok' ? `Welcome, ${p.first} ${p.last}` : `${p.first} ${p.last} is already in`}</h2>
        <p>{r.kind === 'ok' ? `Checked in at ${fmtTime(p.checkedInAt ?? state.now)}.` : `Checked in at ${fmtTime(p.checkedInAt!)}. Check photo ID before you let them through again.`}</p>
        <ul className="small" style={{ margin: 0, paddingLeft: 18 }}>
          {!p.age18 && <li><b>Under 18:</b> collect the signed guardian consent form ({p.guardianName ?? 'guardian name missing'}).</li>}
          {p.access && <li><b>Accessibility need on file.</b> Point them to the help desk.</li>}
          {!p.photoConsent && <li><b>No photos.</b> Badge carries the no-photo marker.</li>}
          <li>Team: {team ? `${team.name}, table ${team.table ?? 'TBD'}` : 'No team yet. Matching session at 7 PM, Hall B.'}</li>
        </ul>
      </div>
      <div className="card stack" style={{ justifyItems: 'start' }}>
        <h3 style={{ fontSize: 16 }}>Badge</h3>
        <div className="print-area">
          <div className="badge-print">
            <div className="b-top"><span>BramHacks 27</span><span style={{ fontSize: 12, fontFamily: 'var(--f-body)' }}>{team ? missionById(team.mission).short : 'Participant'}</span></div>
            <div className="b-name"><strong>{p.first}</strong><span style={{ fontSize: 18 }}>{p.last}</span>{p.pronouns && <div style={{ fontSize: 13, marginTop: 4 }}>{p.pronouns}</div>}</div>
            <div className="b-foot">
              <span>{team ? `${team.name} · ${team.table ?? ''}` : 'No team'}{!p.photoConsent && <><br /><b>NO PHOTOS</b></>}</span>
              <QR value={p.code} size={64} label={`Badge QR ${p.code}`} />
            </div>
            <div className="b-band" />
          </div>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => { onPrint(p); window.print(); }}><Printer aria-hidden="true" /> {p.badgePrintedAt ? 'Print again' : 'Print badge'}</button>
        {p.badgePrintedAt && <span className="tiny faint">Last printed {fmtTime(p.badgePrintedAt)}</span>}
      </div>
    </div>
  );
}
