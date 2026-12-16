// Pure rules for the platform. Every action takes the state and returns a new
// state. The same rules exist as Postgres functions in supabase/migrations so
// production enforces them in the database.
import type {
  Channel, LogEntry, OutboxItem, Person, Score, State, Team, TemplateId, Ticket,
} from './types';
import { RUBRIC } from './data';

export const HOUR = 3600e3;

let MUTATE = false;
/** Run engine calls in place, without copying state. Used to build seed data fast. */
export function mutating<T>(fn: () => T): T {
  MUTATE = true;
  try { return fn(); } finally { MUTATE = false; }
}
const clone = (s: State): State => (MUTATE ? s : structuredClone(s));

export function nextId(s: State, prefix: string) {
  s.seq += 1;
  return `${prefix}${s.seq.toString(36)}`;
}

export function log(s: State, kind: LogEntry['kind'], text: string) {
  s.log.unshift({ id: nextId(s, 'l'), at: s.now, kind, text });
  if (s.log.length > 400) s.log.length = 400;
}

const CODE_CHARS = 'ACDEFGHJKMNPQRTUVWXY34679';
export function makeCode(n: number) {
  // Deterministic, unique and easy to read aloud at the door
  let x = (n * 2654435761) >>> 0;
  let out = '';
  for (let i = 0; i < 4; i++) {
    out += CODE_CHARS[x % CODE_CHARS.length];
    x = Math.floor(x / CODE_CHARS.length) + n * 7;
  }
  return `BH27-${out}`;
}

export function queue(s: State, personId: string, template: TemplateId, channels: Channel[] = ['email', 'sms'], extra?: Partial<OutboxItem>) {
  const p = s.people.find((x) => x.id === personId);
  if (!p) return;
  for (const channel of channels) {
    const blocked = channel === 'sms' && !p.smsConsent;
    const mode = channel === 'email' ? s.settings.emailMode : s.settings.smsMode;
    s.outbox.unshift({
      id: nextId(s, 'o'),
      channel,
      personId,
      template,
      at: s.now,
      state: blocked ? 'blocked-no-consent' : mode === 'live' ? 'sent' : 'preview',
      ...extra,
    });
  }
}

// ---------- Registration ----------

export type ApplyInput = Omit<Person, 'id' | 'code' | 'appliedAt' | 'status' | 'score' | 'lookingForTeam' | 'bio'> & { bio?: string };

export function apply(state: State, input: ApplyInput): { state: State; id: string; error?: string } {
  const s = clone(state);
  const email = input.email.trim().toLowerCase();
  if (s.people.some((p) => p.email.toLowerCase() === email)) {
    return { state, id: '', error: 'An application with this email already exists.' };
  }
  const id = nextId(s, 'p');
  const person: Person = {
    ...input,
    email,
    id,
    code: makeCode(s.people.length + 1000),
    appliedAt: s.now,
    status: 'applied',
    score: 0,
    lookingForTeam: true,
    bio: input.bio ?? '',
  };
  s.people.push(person);
  queue(s, id, 'received', ['email']);
  log(s, 'system', `${person.first} ${person.last} applied`);
  return { state: s, id };
}

// ---------- Waves, waitlist, RSVP ----------

export const counts = (s: State) => {
  const c = { applied: 0, waitlisted: 0, invited: 0, confirmed: 0, declined: 0, expired: 0, withdrawn: 0, checkedIn: 0 };
  for (const p of s.people) {
    c[p.status] += 1;
    if (p.checkedInAt) c.checkedIn += 1;
  }
  return c;
};

/** Places that are taken or held: confirmed plus invites still open. */
export const committed = (s: State) => s.people.filter((p) => p.status === 'confirmed' || p.status === 'invited').length;

/** Rank for acceptance: review score first, then first-time hackers, then earliest application. */
export function rankApplicants(list: Person[]) {
  return [...list].sort((a, b) => b.score - a.score || Number(b.firstHackathon) - Number(a.firstHackathon) || a.appliedAt - b.appliedAt);
}

export function sendWave(state: State, size: number): { state: State; sent: number } {
  const s = clone(state);
  const room = Math.max(0, s.settings.capacity - committed(s));
  const pool = rankApplicants(s.people.filter((p) => p.status === 'applied' || p.status === 'waitlisted'));
  const pick = pool.slice(0, Math.min(size, room));
  const n = s.waves.length + 1;
  s.waves.push({ n, size: pick.length, sentAt: s.now, rsvpHours: s.settings.rsvpHours });
  for (const p of pick) invite(s, p, n, false);
  // Everyone still waiting goes on the waitlist, in rank order
  renumberWaitlist(s, true);
  log(s, 'wave', `Wave ${n} sent: ${pick.length} invitations, RSVP within ${s.settings.rsvpHours} hours`);
  return { state: s, sent: pick.length };
}

function invite(s: State, p: Person, wave: number, refilled: boolean) {
  p.status = 'invited';
  p.wave = wave;
  p.invitedAt = s.now;
  p.rsvpBy = s.now + s.settings.rsvpHours * HOUR;
  p.waitlistPos = undefined;
  p.refilled = refilled;
  queue(s, p.id, refilled ? 'spot-opened' : 'accepted');
}

export function renumberWaitlist(s: State, notifyNew: boolean) {
  const waiting = rankApplicants(s.people.filter((p) => p.status === 'applied' || p.status === 'waitlisted'));
  waiting.forEach((p, i) => {
    const wasNew = p.status === 'applied';
    p.status = 'waitlisted';
    p.waitlistPos = i + 1;
    if (wasNew && notifyNew) queue(s, p.id, 'waitlisted', ['email']);
  });
}

/** Fill free places from the top of the waitlist. Runs after every decline or expiry. */
export const released = (s: State) => Math.min(s.settings.capacity, s.waves.reduce((a, w) => a + w.size, 0));

export function refill(s: State): number {
  // Only refill places that a wave already released, so later waves keep their size
  let room = released(s) - committed(s);
  if (room <= 0 || s.waves.length === 0) return 0;
  const waiting = s.people.filter((p) => p.status === 'waitlisted').sort((a, b) => (a.waitlistPos ?? 1e9) - (b.waitlistPos ?? 1e9));
  let moved = 0;
  for (const p of waiting) {
    if (room <= 0) break;
    invite(s, p, s.waves.length, true);
    room -= 1;
    moved += 1;
    log(s, 'refill', `${p.first} ${p.last} moved off the waitlist automatically`);
  }
  if (moved) renumberWaitlist(s, false);
  return moved;
}

export function rsvp(state: State, personId: string, yes: boolean): { state: State; error?: string } {
  const s = clone(state);
  const p = s.people.find((x) => x.id === personId);
  if (!p) return { state, error: 'Person not found.' };
  if (p.status !== 'invited' && !(p.status === 'confirmed' && !yes)) return { state, error: 'There is no open invitation to answer.' };
  if (p.status === 'invited' && p.rsvpBy && s.now > p.rsvpBy) return { state, error: 'The RSVP deadline has passed.' };
  p.respondedAt = s.now;
  if (yes) {
    p.status = 'confirmed';
    queue(s, p.id, 'confirmed');
    log(s, 'rsvp', `${p.first} ${p.last} confirmed`);
  } else {
    const wasConfirmed = p.status === 'confirmed';
    p.status = wasConfirmed ? 'withdrawn' : 'declined';
    if (p.teamId) leaveTeamMut(s, p.id);
    log(s, 'rsvp', `${p.first} ${p.last} ${wasConfirmed ? 'withdrew' : 'declined'}`);
    refill(s);
  }
  return { state: s };
}

/** Expire invitations past their RSVP deadline, then refill. */
export function sweep(state: State): { state: State; expired: number; refilled: number } {
  const s = clone(state);
  let expired = 0;
  for (const p of s.people) {
    if (p.status === 'invited' && p.rsvpBy && s.now > p.rsvpBy) {
      p.status = 'expired';
      expired += 1;
      queue(s, p.id, 'expired', ['email']);
    }
  }
  if (expired) log(s, 'rsvp', `${expired} invitations expired without an RSVP`);
  const refilled = refill(s);
  return { state: s, expired, refilled };
}

export function remind(state: State): { state: State; n: number } {
  const s = clone(state);
  const due = s.people.filter((p) => p.status === 'invited' && p.rsvpBy && p.rsvpBy - s.now < 24 * HOUR && p.rsvpBy > s.now);
  for (const p of due) queue(s, p.id, 'rsvp-reminder');
  log(s, 'comms', `RSVP reminder queued for ${due.length} people`);
  return { state: s, n: due.length };
}

export function setScore(state: State, personId: string, score: number): State {
  const s = clone(state);
  const p = s.people.find((x) => x.id === personId);
  if (p) p.score = score;
  if (s.waves.length) renumberWaitlist(s, false);
  return s;
}

// ---------- Teams ----------

export const teamsLocked = (s: State) => s.settings.teamsLockedManually || s.now >= s.settings.teamLockAt;

function leaveTeamMut(s: State, personId: string) {
  const p = s.people.find((x) => x.id === personId);
  if (!p?.teamId) return;
  const t = s.teams.find((x) => x.id === p.teamId);
  p.teamId = undefined;
  p.lookingForTeam = true;
  if (!t) return;
  t.members = t.members.filter((m) => m !== personId);
  if (t.members.length === 0) s.teams = s.teams.filter((x) => x.id !== t.id);
  else if (t.captain === personId) t.captain = t.members[0];
}

export function createTeam(state: State, personId: string, name: string, mission: string, lookingFor: string[]): { state: State; error?: string } {
  if (teamsLocked(state)) return { state, error: 'Team lists are locked.' };
  const s = clone(state);
  const p = s.people.find((x) => x.id === personId);
  if (!p || p.status !== 'confirmed') return { state, error: 'Only confirmed participants can create a team.' };
  if (!name.trim()) return { state, error: 'Give your team a name.' };
  if (s.teams.some((t) => t.name.toLowerCase() === name.trim().toLowerCase())) return { state, error: 'Another team already uses that name.' };
  leaveTeamMut(s, personId);
  const id = nextId(s, 't');
  const team: Team = { id, name: name.trim(), mission, members: [personId], captain: personId, open: true, lookingFor, createdAt: s.now, joinCode: makeCode(s.seq + 77).slice(5) };
  s.teams.push(team);
  p.teamId = id;
  p.lookingForTeam = false;
  log(s, 'team', `${p.first} created team ${team.name}`);
  return { state: s };
}

export function joinTeam(state: State, personId: string, teamId: string): { state: State; error?: string } {
  if (teamsLocked(state)) return { state, error: 'Team lists are locked.' };
  const s = clone(state);
  const p = s.people.find((x) => x.id === personId);
  const t = s.teams.find((x) => x.id === teamId);
  if (!p || !t) return { state, error: 'Team not found.' };
  if (p.status !== 'confirmed') return { state, error: 'Only confirmed participants can join a team.' };
  if (t.members.length >= s.settings.teamMax) return { state, error: `This team already has ${s.settings.teamMax} people.` };
  leaveTeamMut(s, personId);
  const team = s.teams.find((x) => x.id === teamId)!;
  team.members.push(personId);
  p.teamId = teamId;
  p.lookingForTeam = false;
  if (team.members.length >= s.settings.teamMax) team.open = false;
  log(s, 'team', `${p.first} joined ${team.name}`);
  return { state: s };
}

export function leaveTeam(state: State, personId: string): { state: State; error?: string } {
  if (teamsLocked(state)) return { state, error: 'Team lists are locked.' };
  const s = clone(state);
  leaveTeamMut(s, personId);
  return { state: s };
}

export function updateTeam(state: State, teamId: string, patch: Partial<Pick<Team, 'open' | 'lookingFor' | 'mission' | 'table'>>): State {
  const s = clone(state);
  const t = s.teams.find((x) => x.id === teamId);
  if (t) Object.assign(t, patch);
  return s;
}

export function lockTeamsNow(state: State): State {
  const s = clone(state);
  s.settings.teamsLockedManually = true;
  const short = s.teams.filter((t) => t.members.length < s.settings.teamMin).length;
  for (const t of s.teams) for (const m of t.members) queue(s, m, 'team-locked', ['email']);
  log(s, 'team', `Team lists locked: ${s.teams.length} teams, ${short} below ${s.settings.teamMin} people`);
  return s;
}

export function postChat(state: State, teamId: string, authorId: string, body: string): State {
  const s = clone(state);
  s.chat.push({ id: nextId(s, 'c'), teamId, authorId, body: body.trim(), at: s.now });
  return s;
}

/** Match score between a solo participant and a team or another person. */
export function matchScore(me: Person, skills: string[], mission: string, need: string[] = []) {
  const fresh = skills.filter((k) => !me.skills.includes(k)).length;
  const fills = need.filter((k) => me.skills.includes(k)).length;
  const sameMission = me.missions[0] === mission ? 3 : me.missions.includes(mission) ? 1.5 : 0;
  return fills * 3 + sameMission + Math.min(fresh, 3) * 0.5;
}

// ---------- Check-in ----------

export type CheckResult =
  | { kind: 'ok'; person: Person }
  | { kind: 'already'; person: Person }
  | { kind: 'not-confirmed'; person: Person }
  | { kind: 'unknown'; code: string };

export function checkIn(state: State, raw: string): { state: State; result: CheckResult } {
  const code = raw.trim().toUpperCase().replace(/^BH27-?/, 'BH27-');
  const s = clone(state);
  const p = s.people.find((x) => x.code === code);
  if (!p) return { state, result: { kind: 'unknown', code } };
  if (p.status !== 'confirmed') return { state, result: { kind: 'not-confirmed', person: p } };
  if (p.checkedInAt) return { state, result: { kind: 'already', person: p } };
  p.checkedInAt = s.now;
  log(s, 'checkin', `${p.first} ${p.last} checked in`);
  return { state: s, result: { kind: 'ok', person: p } };
}

export function markBadge(state: State, personId: string): State {
  const s = clone(state);
  const p = s.people.find((x) => x.id === personId);
  if (p) p.badgePrintedAt = s.now;
  return s;
}

// ---------- Submissions ----------

export function submit(state: State, teamId: string, data: Omit<State['submissions'][number], 'teamId' | 'submittedAt'>): { state: State; error?: string } {
  if (state.now > state.settings.submitBy) return { state, error: 'Submissions closed on Sunday at 11 AM.' };
  if (!/^https:\/\/\S+$/.test(data.repo)) return { state, error: 'Add a repo link that starts with https://' };
  if (!/^https:\/\/\S+$/.test(data.video)) return { state, error: 'Add a demo video link that starts with https://' };
  if (!data.title.trim()) return { state, error: 'Give the project a title.' };
  const s = clone(state);
  const existing = s.submissions.find((x) => x.teamId === teamId);
  const entry = { ...data, teamId, submittedAt: s.now };
  if (existing) Object.assign(existing, entry);
  else s.submissions.push(entry);
  const t = s.teams.find((x) => x.id === teamId);
  log(s, 'judging', `${t?.name ?? 'A team'} ${existing ? 'updated' : 'submitted'} ${data.title}`);
  return { state: s };
}

// ---------- Judging ----------

/** Each project gets `per` judges, spreading load evenly. Keeps existing assignments. */
export function assignJudges(state: State, per = 3): State {
  const s = clone(state);
  const load = new Map(s.judges.map((j) => [j.id, s.assignments.filter((a) => a.judgeId === j.id).length]));
  for (const sub of s.submissions) {
    const have = s.assignments.filter((a) => a.teamId === sub.teamId).map((a) => a.judgeId);
    const pool = s.judges.filter((j) => !have.includes(j.id)).sort((a, b) => (load.get(a.id)! - load.get(b.id)!) || a.id.localeCompare(b.id));
    for (const j of pool.slice(0, Math.max(0, per - have.length))) {
      s.assignments.push({ judgeId: j.id, teamId: sub.teamId });
      load.set(j.id, load.get(j.id)! + 1);
    }
  }
  log(s, 'judging', `Judges assigned: ${s.assignments.length} reviews across ${s.judges.length} judges`);
  return s;
}

export function scoreProject(state: State, judgeId: string, teamId: string, marks: Record<string, number>, note: string): { state: State; error?: string } {
  if (state.settings.judgingClosed) return { state, error: 'Judging is closed.' };
  if (state.scores.some((x) => x.judgeId === judgeId && x.teamId === teamId)) return { state, error: 'You already submitted this score. Scores lock once entered.' };
  if (!state.assignments.some((a) => a.judgeId === judgeId && a.teamId === teamId)) return { state, error: 'This project is not assigned to you.' };
  for (const r of RUBRIC) {
    const v = marks[r.id];
    if (!(v >= 1 && v <= 5)) return { state, error: `Give a mark from 1 to 5 for ${r.label}.` };
  }
  const s = clone(state);
  const score: Score = { judgeId, teamId, marks, note: note.trim(), lockedAt: s.now };
  s.scores.push(score);
  return { state: s };
}

export function weighted(marks: Record<string, number>) {
  return RUBRIC.reduce((sum, r) => sum + (marks[r.id] / 5) * r.weight, 0);
}

export function leaderboard(s: State) {
  return s.submissions
    .map((sub) => {
      const sc = s.scores.filter((x) => x.teamId === sub.teamId);
      const total = sc.length ? sc.reduce((a, x) => a + weighted(x.marks), 0) / sc.length : 0;
      const need = s.assignments.filter((a) => a.teamId === sub.teamId).length;
      return { sub, team: s.teams.find((t) => t.id === sub.teamId), total, n: sc.length, need };
    })
    .sort((a, b) => b.total - a.total);
}

// ---------- Help queue and mentor booking ----------

export function bookSlot(state: State, slotId: string, teamId: string, topic: string): { state: State; error?: string } {
  const s = clone(state);
  const slot = s.slots.find((x) => x.id === slotId);
  if (!slot) return { state, error: 'Slot not found.' };
  if (slot.teamId) return { state, error: 'Someone booked this slot a moment ago. Pick another.' };
  if (slot.start < s.now) return { state, error: 'This slot has already started.' };
  if (s.slots.filter((x) => x.teamId === teamId && x.start > s.now).length >= 2) return { state, error: 'Each team can hold 2 upcoming bookings at a time.' };
  slot.teamId = teamId;
  slot.topic = topic.trim() || 'General help';
  return { state: s };
}

export function cancelSlot(state: State, slotId: string): State {
  const s = clone(state);
  const slot = s.slots.find((x) => x.id === slotId);
  if (slot) { slot.teamId = undefined; slot.topic = undefined; }
  return s;
}

export function openTicket(state: State, t: Omit<Ticket, 'id' | 'createdAt'>): { state: State; error?: string } {
  if (state.tickets.some((x) => x.teamId === t.teamId && !x.resolvedAt)) return { state, error: 'Your team already has a request in the queue.' };
  const s = clone(state);
  s.tickets.push({ ...t, id: nextId(s, 'h'), createdAt: s.now });
  return { state: s };
}

export function claimTicket(state: State, id: string, mentorId: string): { state: State; error?: string } {
  const s = clone(state);
  const t = s.tickets.find((x) => x.id === id);
  if (!t || t.resolvedAt) return { state, error: 'That request is closed.' };
  if (t.claimedBy && t.claimedBy !== mentorId) return { state, error: 'Another mentor took this request.' };
  t.claimedBy = mentorId;
  t.claimedAt = s.now;
  return { state: s };
}

export function resolveTicket(state: State, id: string): State {
  const s = clone(state);
  const t = s.tickets.find((x) => x.id === id);
  if (t) t.resolvedAt = s.now;
  return s;
}

export function releaseTicket(state: State, id: string): State {
  const s = clone(state);
  const t = s.tickets.find((x) => x.id === id);
  if (t) { t.claimedBy = undefined; t.claimedAt = undefined; }
  return s;
}

export const openTickets = (s: State) => s.tickets.filter((t) => !t.resolvedAt).sort((a, b) => a.createdAt - b.createdAt);

// ---------- Announcements and Q&A ----------

export function announce(state: State, title: string, body: string, audience: State['announcements'][number]['audience'], pinned: boolean, author: string): State {
  const s = clone(state);
  s.announcements.unshift({ id: nextId(s, 'a'), title: title.trim(), body: body.trim(), at: s.now, author, pinned, audience });
  log(s, 'comms', `Announcement posted: ${title.trim()}`);
  return s;
}

export function ask(state: State, authorId: string, body: string): State {
  const s = clone(state);
  s.questions.unshift({ id: nextId(s, 'q'), authorId, body: body.trim(), at: s.now, votes: [authorId] });
  return s;
}

export function answer(state: State, id: string, text: string, by: string): State {
  const s = clone(state);
  const q = s.questions.find((x) => x.id === id);
  if (q) { q.answer = text.trim(); q.answeredBy = by; q.answeredAt = s.now; }
  return s;
}

export function vote(state: State, id: string, who: string): State {
  const s = clone(state);
  const q = s.questions.find((x) => x.id === id);
  if (q) q.votes = q.votes.includes(who) ? q.votes.filter((v) => v !== who) : [...q.votes, who];
  return s;
}

// ---------- Comms ----------

export function broadcast(state: State, filter: (p: Person) => boolean, subject: string, body: string, channels: Channel[]): { state: State; n: number } {
  const s = clone(state);
  const who = s.people.filter(filter);
  for (const p of who) queue(s, p.id, 'custom', channels, { subject, body });
  log(s, 'comms', `Message "${subject}" queued for ${who.length} people`);
  return { state: s, n: who.length };
}

export function preEvent(state: State): { state: State; n: number } {
  const s = clone(state);
  const who = s.people.filter((p) => p.status === 'confirmed');
  for (const p of who) queue(s, p.id, 'pre-event');
  log(s, 'comms', `Pre-event information queued for ${who.length} confirmed people`);
  return { state: s, n: who.length };
}

// ---------- Close-out ----------

export function deleteAll(state: State): State {
  const s = clone(state);
  for (const p of s.people) {
    p.first = 'Deleted';
    p.last = 'record';
    p.email = `${p.id}@deleted.invalid`;
    p.phone = '';
    p.answer = '';
    p.access = '';
    p.dietary = '';
    p.bio = '';
    p.guardianName = undefined;
  }
  s.chat = [];
  s.outbox = [];
  log(s, 'export', 'Personal data deleted from the platform copy');
  return s;
}
