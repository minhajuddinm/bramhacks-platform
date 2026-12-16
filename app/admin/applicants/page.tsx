'use client';
import { useMemo, useState } from 'react';
import { ArrowDownUp, Download, Search } from 'lucide-react';
import { AppShell, PageHead } from '@/components/AppShell';
import { Dialog, StatusTag, usePageTitle, statusLabel } from '@/components/ui';
import { useStore } from '@/lib/store';
import { LEVELS, missionById } from '@/lib/data';
import { download, fmtDate, fmtDateTime, toCsv } from '@/lib/format';
import * as E from '@/lib/engine';
import type { Person, Status } from '@/lib/types';

const PAGE = 40;
type SortKey = 'rank' | 'name' | 'applied' | 'score';

export default function Applicants() {
  usePageTitle('Applicants');
  return <AppShell role="organizer"><Body /></AppShell>;
}

function Body() {
  const { state, act } = useStore();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<'all' | Status>('all');
  const [mission, setMission] = useState('all');
  const [first, setFirst] = useState(false);
  const [sort, setSort] = useState<SortKey>('rank');
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState<Person | null>(null);

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    let list = state.people.filter((p) =>
      (status === 'all' || p.status === status) &&
      (mission === 'all' || p.missions[0] === mission) &&
      (!first || p.firstHackathon) &&
      (!needle || `${p.first} ${p.last} ${p.email} ${p.code} ${p.school}`.toLowerCase().includes(needle)));
    if (sort === 'rank') list = E.rankApplicants(list);
    if (sort === 'name') list = [...list].sort((a, b) => a.last.localeCompare(b.last));
    if (sort === 'applied') list = [...list].sort((a, b) => b.appliedAt - a.appliedAt);
    if (sort === 'score') list = [...list].sort((a, b) => b.score - a.score);
    return list;
  }, [state.people, q, status, mission, first, sort]);

  const shown = rows.slice(page * PAGE, page * PAGE + PAGE);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const unscored = state.people.filter((p) => p.score === 0 && (p.status === 'applied' || p.status === 'waitlisted')).length;
  const live = open ? state.people.find((p) => p.id === open.id) ?? open : null;

  const exportCsv = () => download(`bramhacks-applicants-${new Date(state.now).toISOString().slice(0, 10)}.csv`, toCsv(rows.map((p) => ({
    code: p.code, first: p.first, last: p.last, email: p.email, phone: p.phone, status: p.status, score: p.score, wave: p.wave ?? '', waitlist: p.waitlistPos ?? '',
    level: p.level, school: p.school, city: p.city, skills: p.skills, missions: p.missions, first_hackathon: p.firstHackathon, sms_consent: p.smsConsent, photo_consent: p.photoConsent, applied: new Date(p.appliedAt).toISOString(),
  }))));

  return (
    <>
      <PageHead title="Applicants" sub={`${state.people.length} applications. ${unscored} waiting for a review score. Waves invite the highest score first, then first-time hackers, then earliest application.`}
        actions={<button type="button" className="btn btn-ghost" onClick={exportCsv}><Download aria-hidden="true" /> Export {rows.length} as CSV</button>} />

      <div className="card card-tight">
        <div className="grid-3" style={{ gridTemplateColumns: '2fr 1fr 1fr', alignItems: 'end' }}>
          <div className="field">
            <label htmlFor="aq">Search</label>
            <div style={{ position: 'relative' }}>
              <Search aria-hidden="true" style={{ position: 'absolute', left: 12, top: 13, width: 18, color: 'var(--ink-3)' }} />
              <input id="aq" className="input" style={{ paddingLeft: 38 }} placeholder="Name, email, pass code or school" value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} />
            </div>
          </div>
          <div className="field">
            <label htmlFor="as">Status</label>
            <select id="as" className="select" value={status} onChange={(e) => { setStatus(e.target.value as typeof status); setPage(0); }}>
              <option value="all">All statuses</option>
              {(['applied', 'waitlisted', 'invited', 'confirmed', 'declined', 'expired', 'withdrawn'] as Status[]).map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="am">Top mission</label>
            <select id="am" className="select" value={mission} onChange={(e) => { setMission(e.target.value); setPage(0); }}>
              <option value="all">All missions</option>
              {['orbit', 'health', 'ground', 'launch'].map((m) => <option key={m} value={m}>{missionById(m).short}</option>)}
            </select>
          </div>
        </div>
        <div className="row-between" style={{ marginTop: 12 }}>
          <label className="row small" style={{ gap: 8 }}><input type="checkbox" checked={first} onChange={(e) => { setFirst(e.target.checked); setPage(0); }} style={{ width: 20, height: 20, accentColor: 'var(--brand)' }} /> First-time hackers only</label>
          <label className="row small" style={{ gap: 8 }}><ArrowDownUp aria-hidden="true" style={{ width: 16 }} /> Sort
            <select className="select" style={{ minHeight: 38, width: 'auto' }} value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
              <option value="rank">Wave order</option><option value="score">Review score</option><option value="applied">Newest first</option><option value="name">Last name</option>
            </select>
          </label>
        </div>
      </div>

      <p className="small faint" aria-live="polite">{rows.length} match{rows.length === 1 ? '' : 'es'}. Showing {rows.length ? page * PAGE + 1 : 0} to {Math.min(rows.length, (page + 1) * PAGE)}.</p>
      <div className="table-wrap">
        <table className="stack-table">
          <caption className="sr">Applicants</caption>
          <thead><tr><th scope="col">Name</th><th scope="col">Status</th><th scope="col">Background</th><th scope="col">Top mission</th><th scope="col">Applied</th><th scope="col">Review score</th></tr></thead>
          <tbody>
            {shown.map((p) => (
              <tr key={p.id}>
                <td data-l="Name">
                  <button type="button" className="link-btn" onClick={() => setOpen(p)}>{p.first} {p.last}</button>
                  <br /><span className="tiny faint mono">{p.code}</span>{p.firstHackathon && <span className="tiny faint"> · first hackathon</span>}
                </td>
                <td data-l="Status"><StatusTag status={p.status} />{p.waitlistPos && <span className="tiny faint"> #{p.waitlistPos}</span>}</td>
                <td data-l="Background"><span className="small">{LEVELS.find((l) => l.id === p.level)?.label}</span><br /><span className="tiny faint">{p.school}</span></td>
                <td data-l="Top mission" className="small">{missionById(p.missions[0]).short}</td>
                <td data-l="Applied" className="small">{fmtDate(p.appliedAt)}</td>
                <td data-l="Review score">
                  <label className="sr" htmlFor={`sc-${p.id}`}>Review score for {p.first} {p.last}</label>
                  <select id={`sc-${p.id}`} className="select" style={{ minHeight: 38, width: 90 }} value={p.score} onChange={(e) => act((s) => E.setScore(s, p.id, Number(e.target.value)))}>
                    <option value={0}>None</option>{[1, 2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <nav className="row-between" aria-label="Pages">
        <button type="button" className="btn btn-ghost btn-s" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
        <span className="small">Page {page + 1} of {pages}</span>
        <button type="button" className="btn btn-ghost btn-s" disabled={page >= pages - 1} onClick={() => setPage(page + 1)}>Next</button>
      </nav>

      <Dialog open={!!live} onClose={() => setOpen(null)} title={live ? `${live.first} ${live.last}` : ''}>
        {live && (
          <div className="stack">
            <div className="row"><StatusTag status={live.status} /><span className="mono small">{live.code}</span>{live.pronouns && <span className="small">{live.pronouns}</span>}</div>
            <dl className="grid-2 small" style={{ margin: 0 }}>
              <div><dt className="faint">Email</dt><dd style={{ margin: 0 }}>{live.email}</dd></div>
              <div><dt className="faint">Phone</dt><dd style={{ margin: 0 }}>{live.phone || 'Not given'} {live.smsConsent ? '(texts OK)' : '(no texts)'}</dd></div>
              <div><dt className="faint">School or work</dt><dd style={{ margin: 0 }}>{live.school}, {live.city}</dd></div>
              <div><dt className="faint">Age</dt><dd style={{ margin: 0 }}>{live.age18 ? '18 or older' : `Under 18, guardian ${live.guardianName ?? 'not given'}`}</dd></div>
              <div><dt className="faint">Missions</dt><dd style={{ margin: 0 }}>{live.missions.map((m, i) => `${i + 1}. ${missionById(m).short}`).join(', ')}</dd></div>
              <div><dt className="faint">Applied</dt><dd style={{ margin: 0 }}>{fmtDateTime(live.appliedAt)}</dd></div>
              {live.rsvpBy && <div><dt className="faint">RSVP by</dt><dd style={{ margin: 0 }}>{fmtDateTime(live.rsvpBy)}</dd></div>}
              <div><dt className="faint">Photos</dt><dd style={{ margin: 0 }}>{live.photoConsent ? 'Agreed' : 'Do not photograph'}</dd></div>
            </dl>
            <div><h3 style={{ fontSize: 15, marginBottom: 4 }}>Skills</h3><div className="skill-list">{live.skills.map((k) => <span key={k} className="skill">{k}</span>)}</div></div>
            <div><h3 style={{ fontSize: 15, marginBottom: 4 }}>What would you build for Brampton?</h3><p>{live.answer}</p></div>
            {(live.access || live.dietary) && (
              <div className="note note-brand"><span><b>Organizers only.</b> {live.access && <>Accessibility: {live.access}. </>}{live.dietary && <>Dietary: {live.dietary}.</>}</span></div>
            )}
            <fieldset>
              <legend>Review score</legend>
              <div className="rate">
                {[1, 2, 3, 4, 5].map((n) => (
                  <label key={n}><input type="radio" name="dlg-score" checked={live.score === n} onChange={() => act((s) => E.setScore(s, live.id, n), `Score ${n} saved.`)} /><span>{n}</span></label>
                ))}
              </div>
              <div className="rate-ends"><span>Weak fit</span><span>Strong fit</span></div>
            </fieldset>
          </div>
        )}
      </Dialog>
    </>
  );
}
