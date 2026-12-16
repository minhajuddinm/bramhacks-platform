// Builds believable sample data for each demo phase by running the real rules
// in order, so every number on screen comes from the same engine.
import type { Person, Phase, State } from './types';
import { CITIES, FIRST, LAST, MISSIONS, ORGS, PROJECT_WORDS, SCHOOLS, SKILLS, et } from './data';
import * as E from './engine';

function rng(seed: number) {
  let m = seed >>> 0;
  return () => {
    m = (m * 1664525 + 1013904223) >>> 0;
    return m / 4294967296;
  };
}

export const PHASES: { id: Phase; label: string; when: string; now: number }[] = [
  { id: 'applications', label: 'Applications open', when: 'Mon, Jan 25', now: et('2027-01-25T10:30') },
  { id: 'waves', label: 'Waves and RSVPs', when: 'Thu, Feb 18', now: et('2027-02-18T14:00') },
  { id: 'event', label: 'Event Friday', when: 'Fri, Mar 12, 7:15 PM', now: et('2027-03-12T19:15') },
  { id: 'judging', label: 'Sunday judging', when: 'Sun, Mar 14, 12:40 PM', now: et('2027-03-14T12:40') },
];

export const DEMO_PERSON = 'p-demo';

const ANSWERS = [
  'A map that shows which streets get hottest in summer so the City can plant trees there first.',
  'An app that helps my grandparents book a ride to medical appointments in Punjabi and English.',
  'A low-cost sensor that warns residents on my street before the creek floods.',
  'A game that teaches grade 6 students orbital mechanics with real satellite positions.',
  'A dashboard for Brampton Transit riders that predicts crowded buses using open data.',
  'A tool that lets newcomers find free coding programs near them.',
];

export function emptyState(now: number, phase: Phase): State {
  return {
    version: 3,
    phase,
    now,
    settings: {
      capacity: 400,
      teamMin: 3,
      teamMax: 5,
      rsvpHours: 72,
      appsClose: et('2027-02-07T23:59'),
      teamLockAt: et('2027-03-12T21:00'),
      submitBy: et('2027-03-14T11:00'),
      judgingLocksAt: et('2027-03-14T14:30'),
      emailMode: 'preview',
      smsMode: 'preview',
      teamsLockedManually: false,
      judgingClosed: false,
    },
    people: [], waves: [], teams: [], chat: [], announcements: [], questions: [], outbox: [],
    submissions: [], judges: [], assignments: [], scores: [], mentors: [], slots: [], tickets: [], log: [], seq: 0,
  };
}

function makePerson(r: () => number, i: number, appliedAt: number): Person {
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const first = pick(FIRST);
  const last = pick(LAST);
  const skills = [...SKILLS].sort(() => r() - 0.5).slice(0, 2 + Math.floor(r() * 3));
  const missions = [...MISSIONS.map((m) => m.id)].sort(() => r() - 0.5).slice(0, 2);
  const lv = r();
  const level = lv < 0.18 ? 'high-school' : lv < 0.42 ? 'college' : lv < 0.78 ? 'university' : lv < 0.88 ? 'graduate' : 'professional';
  return {
    id: `p${i}`,
    code: E.makeCode(i),
    first,
    last,
    pronouns: pick(['she/her', 'he/him', 'they/them', '', '']),
    email: `${first}.${last}${i}@example.com`.toLowerCase(),
    phone: `+1 905 555 ${String(1000 + i).slice(-4)}`,
    smsConsent: r() < 0.72,
    photoConsent: r() < 0.85,
    age18: level !== 'high-school',
    guardianName: level === 'high-school' ? `${pick(FIRST)} ${last}` : undefined,
    level,
    school: pick(SCHOOLS),
    city: pick(CITIES),
    skills,
    missions,
    firstHackathon: r() < 0.38,
    answer: pick(ANSWERS),
    dietary: pick(['', '', '', 'Halal', 'Vegetarian', 'Vegan', 'No nuts', 'Gluten free']),
    access: r() < 0.06 ? pick(['Step-free access to all rooms', 'Quiet room breaks', 'Sign language interpreter for the opening ceremony']) : '',
    shirt: pick(['S', 'M', 'M', 'L', 'L', 'XL']),
    appliedAt,
    status: 'applied',
    score: Math.round((1 + r() * 4) * 2) / 2,
    lookingForTeam: true,
    bio: '',
  };
}

function demoPerson(appliedAt: number): Person {
  return {
    id: DEMO_PERSON,
    code: 'BH27-AK7M',
    first: 'Aisha',
    last: 'Rahman',
    pronouns: 'she/her',
    email: 'aisha.rahman@example.com',
    phone: '+1 905 555 0142',
    smsConsent: true,
    photoConsent: true,
    age18: true,
    level: 'university',
    school: 'Algoma University',
    city: 'Brampton',
    skills: ['Frontend', 'UX design', 'GIS and mapping'],
    missions: ['orbit', 'launch'],
    firstHackathon: false,
    answer: 'A heat map of Brampton streets built from satellite land surface temperature, so the City can plan tree planting.',
    dietary: 'Halal',
    access: '',
    shirt: 'M',
    appliedAt,
    status: 'applied',
    score: 3,
    lookingForTeam: true,
    bio: 'Third-year CS. I like maps, accessible UI and bad puns about orbits.',
  };
}

export function seed(phase: Phase): State {
  return E.mutating(() => build(phase));
}

function build(phase: Phase): State {
  const P = PHASES.find((p) => p.id === phase)!;
  const r = rng(2027);
  const open = et('2027-01-11T09:00');
  let s = emptyState(open, phase);

  // Applications arrive over four weeks
  const total = phase === 'applications' ? 412 : 618;
  const span = (phase === 'applications' ? P.now : et('2027-02-07T23:00')) - open;
  for (let i = 1; i <= total; i++) {
    s.people.push(makePerson(r, i, open + Math.floor(Math.pow(i / total, 1.4) * span)));
  }
  s.people.push(demoPerson(open + span * 0.3));
  s.seq = 5000;
  s.people.forEach((p) => s.outbox.push({ id: `o-r-${p.id}`, channel: 'email', personId: p.id, template: 'received', at: p.appliedAt, state: 'preview' }));

  // Mentors, judges, slots
  s.mentors = Array.from({ length: 14 }, (_, i) => ({
    id: `m${i + 1}`,
    name: `${FIRST[(i * 7 + 3) % FIRST.length]} ${LAST[(i * 5 + 2) % LAST.length]}`,
    org: ORGS[i % ORGS.length],
    skills: [SKILLS[i % SKILLS.length], SKILLS[(i + 4) % SKILLS.length], SKILLS[(i + 7) % SKILLS.length]],
    onShift: i % 3 !== 2,
  }));
  s.mentors[0] = { ...s.mentors[0], id: 'm1', name: 'Daniel Okafor', org: 'Sheridan EDGE', skills: ['Backend', 'Cloud', 'Data science'], onShift: true };
  s.judges = Array.from({ length: 12 }, (_, i) => ({
    id: `j${i + 1}`,
    name: `${FIRST[(i * 11 + 5) % FIRST.length]} ${LAST[(i * 3 + 8) % LAST.length]}`,
    org: ORGS[(i + 2) % ORGS.length],
    briefed: phase === 'judging' ? true : i < 7,
  }));
  s.judges[0] = { ...s.judges[0], id: 'j1', name: 'Priya Sandhu', org: 'Brampton Venture Zone' };
  const slotDay = et('2027-03-13T10:00');
  let sid = 0;
  for (const m of s.mentors) {
    for (let k = 0; k < 8; k++) {
      if ((k + m.id.length) % 3 === 0) continue;
      s.slots.push({ id: `s${++sid}`, mentorId: m.id, start: slotDay + k * 45 * 60e3, minutes: 30 });
    }
  }

  if (phase === 'applications') {
    s.now = P.now;
    E.log(s, 'system', 'Applications opened');
    s.announcements.push({ id: 'a0', title: 'Applications are open', body: 'Apply by Sunday, February 7 at 11:59 PM. First wave goes out February 2.', at: open, author: 'BramHacks team', pinned: true, audience: 'everyone' });
    return s;
  }

  // Wave 1 on Feb 2, wave 2 on Feb 16
  s.now = et('2027-02-02T10:00');
  s = E.sendWave(s, 220).state;
  const answerSome = (st: State, until: number, yesRate: number) => {
    let x = st;
    for (const p of x.people.filter((q) => q.status === 'invited' && q.id !== DEMO_PERSON)) {
      const v = r();
      if (v < 0.82) {
        x.now = Math.min(until, (p.invitedAt ?? x.now) + v * 60 * E.HOUR);
        x = E.rsvp(x, p.id, v < 0.82 * yesRate).state;
      }
    }
    return x;
  };
  s = answerSome(s, et('2027-02-05T09:00'), 0.86);
  s.now = et('2027-02-05T11:00');
  s = E.sweep(s).state;
  s = answerSome(s, et('2027-02-15T09:00'), 0.84);
  s.now = et('2027-02-16T10:00');
  s = E.setScore(s, DEMO_PERSON, 5);
  s = E.sendWave(s, 140).state;

  // The demo participant is accepted in wave 2 and answers later
  if (phase === 'waves') {
    s.now = et('2027-02-17T16:00');
    s = answerSome(s, et('2027-02-18T12:00'), 0.82);
    s.now = P.now;
    s.announcements.push(
      { id: 'a1', title: 'Wave 2 is out', body: 'Check your email and RSVP within 72 hours. If you are on the waitlist, you move up as soon as someone declines.', at: et('2027-02-16T10:05'), author: 'BramHacks team', pinned: true, audience: 'everyone' },
      { id: 'a2', title: 'Info session recording', body: 'The recording of the February 10 info session is on the handbook page.', at: et('2027-02-11T09:00'), author: 'BramHacks team', pinned: false, audience: 'everyone' },
    );
    return s;
  }

  // Everyone answers, wave 3 tops up, then the event
  s = answerSome(s, et('2027-02-19T09:00'), 0.85);
  const demo = s.people.find((p) => p.id === DEMO_PERSON)!;
  if (demo.status === 'invited') s = E.rsvp(s, DEMO_PERSON, true).state;
  s.now = et('2027-02-20T10:00');
  s = E.sweep(s).state;
  s.now = et('2027-02-23T10:00');
  s = E.sendWave(s, 80).state;
  s = answerSome(s, et('2027-02-26T09:00'), 0.8);
  s.now = et('2027-02-27T10:00');
  s = E.sweep(s).state;
  s = answerSome(s, et('2027-03-02T09:00'), 0.8);
  s.now = et('2027-03-03T10:00');
  s = E.sweep(s).state;
  // Late invites still open get a yes so the event has a clean list
  for (const p of s.people.filter((q) => q.status === 'invited')) s = E.rsvp(s, p.id, true).state;
  s.now = et('2027-03-08T09:00');
  s = E.preEvent(s).state;

  // Teams form online before the event
  s.now = et('2027-03-09T12:00');
  const confirmed = s.people.filter((p) => p.status === 'confirmed' && p.id !== DEMO_PERSON);
  const teamCount = Math.floor(confirmed.length * 0.62 / 4);
  let ci = 0;
  for (let t = 0; t < teamCount; t++) {
    const lead = confirmed[ci++];
    const name = `${PROJECT_WORDS[t % PROJECT_WORDS.length]}${t >= PROJECT_WORDS.length ? ' ' + (Math.floor(t / PROJECT_WORDS.length) + 1) : ''}`;
    s = E.createTeam(s, lead.id, name, lead.missions[0], [SKILLS[t % SKILLS.length]]).state;
    const team = s.teams[s.teams.length - 1];
    const size = phase === 'judging' ? 3 + (t % 3) : 2 + (t % 4);
    for (let k = 1; k < size && ci < confirmed.length; k++) s = E.joinTeam(s, confirmed[ci++].id, team.id).state;
  }

  // Demo participant joins a team of 3 that still has room
  const host = s.teams.find((t) => t.members.length === 3 && t.mission === 'orbit') ?? s.teams.find((t) => t.members.length === 3)!;
  s = E.joinTeam(s, DEMO_PERSON, host.id).state;
  s = E.updateTeam(s, host.id, { lookingFor: ['Backend', 'Data science'], table: 'B-14', open: true });
  const hostTeam = s.teams.find((t) => t.id === host.id)!;
  hostTeam.name = 'Canopy';
  const t0 = s.teams.find((t) => t.name === 'Canopy' && t.id !== host.id);
  if (t0) t0.name = 'Treeline';
  s.teams.forEach((t, i) => { if (!t.table) t.table = `${'ABCD'[i % 4]}-${String(1 + Math.floor(i / 4)).padStart(2, '0')}`; });

  const chatLines = [
    [0, 'Hi all, I set up the repo and a shared board.'],
    [1, 'I can pull the Landsat surface temperature tiles for Peel tonight.'],
    [DEMO_PERSON, 'Great. I will sketch the map screens and check contrast for the colour scale.'],
    [2, 'We still need someone strong on backend. Posting in matching.'],
  ] as const;
  chatLines.forEach(([who, body], i) => {
    s.chat.push({ id: `c${i}`, teamId: host.id, authorId: who === DEMO_PERSON ? DEMO_PERSON : hostTeam.members.filter((m) => m !== DEMO_PERSON)[who as number] ?? hostTeam.captain, body, at: et('2027-03-10T20:00') + i * 9 * 60e3 });
  });

  s.announcements.push(
    { id: 'a3', title: 'Doors open at 5 PM', body: 'Have your pass ready on your phone. Check-in lines are shortest after 6:30 PM.', at: et('2027-03-12T12:00'), author: 'BramHacks team', pinned: true, audience: 'everyone' },
    { id: 'a4', title: 'Team lists lock at 9 PM tonight', body: 'Teams need 3 to 5 people. Still solo? Come to the matching session in Hall B at 7 PM or use the matching page.', at: et('2027-03-12T18:50'), author: 'BramHacks team', pinned: false, audience: 'participants' },
    { id: 'a5', title: 'Wi-Fi details', body: 'Network: BramHacks-Guest. The password is on the screens in every room.', at: et('2027-03-12T17:05'), author: 'BramHacks team', pinned: false, audience: 'everyone' },
  );
  s.questions.push(
    { id: 'q1', authorId: confirmed[3].id, body: 'Can we use a pre-trained model if we cite it?', at: et('2027-03-12T18:20'), votes: [confirmed[3].id, confirmed[8].id, confirmed[19].id], answer: 'Yes. Open models and public datasets are fine. Say which ones you used in your submission.', answeredBy: 'Organizer', answeredAt: et('2027-03-12T18:31') },
    { id: 'q2', authorId: confirmed[11].id, body: 'Is there a place to store hardware overnight?', at: et('2027-03-12T18:44'), votes: [confirmed[11].id, confirmed[30].id] },
    { id: 'q3', authorId: confirmed[22].id, body: 'Will the judging rubric be shared before Sunday?', at: et('2027-03-12T19:02'), votes: [confirmed[22].id] },
  );

  if (phase === 'event') {
    // Check-in under way since 5 PM
    const arrived = s.people.filter((p) => p.status === 'confirmed');
    arrived.forEach((p, i) => {
      if (p.id === DEMO_PERSON || r() < 0.64) {
        p.checkedInAt = et('2027-03-12T17:00') + Math.floor(r() * 2.2 * E.HOUR);
        p.badgePrintedAt = p.checkedInAt + 40e3;
      }
    });
    s.now = P.now;
    s.tickets.push(
      { id: 'h1', teamId: s.teams[4].id, requesterId: s.teams[4].captain, topic: 'Supabase auth redirect keeps looping', skill: 'Backend', where: s.teams[4].table ?? 'A-02', createdAt: P.now - 14 * 60e3, claimedBy: 'm1', claimedAt: P.now - 6 * 60e3 },
      { id: 'h2', teamId: s.teams[9].id, requesterId: s.teams[9].captain, topic: 'Which satellite dataset has the best resolution for Peel?', skill: 'GIS and mapping', where: s.teams[9].table ?? 'B-03', createdAt: P.now - 9 * 60e3 },
      { id: 'h3', teamId: s.teams[15].id, requesterId: s.teams[15].captain, topic: 'Arduino will not show up on the USB port', skill: 'Hardware', where: s.teams[15].table ?? 'D-04', createdAt: P.now - 4 * 60e3 },
    );
    E.log(s, 'checkin', `Check-in open since 5:00 PM`);
    return s;
  }

  // Sunday: teams locked, everyone in, projects submitted, judging under way
  s.now = et('2027-03-12T21:00');
  s.people.filter((p) => p.status === 'confirmed').forEach((p) => {
    if (p.id === DEMO_PERSON || r() < 0.93) { p.checkedInAt = et('2027-03-12T17:00') + Math.floor(r() * 3 * E.HOUR); p.badgePrintedAt = p.checkedInAt + 40e3; }
  });
  s = E.lockTeamsNow(s);
  s.now = et('2027-03-14T10:00');
  for (const t of s.teams) {
    if (t.members.length < 3 && t.id !== host.id) continue;
    if (r() < 0.06 && t.id !== host.id) continue;
    s.now = et('2027-03-14T08:30') + Math.floor(r() * 2.4 * E.HOUR);
    const slug = t.name.toLowerCase().replace(/\s+/g, '-');
    s = E.submit(s, t.id, {
      title: t.id === host.id ? 'Canopy: street heat map for Brampton' : `${t.name}`,
      tagline: t.id === host.id ? 'Satellite surface temperature turned into a tree planting plan, street by street.' : `A ${MISSIONS.find((m) => m.id === t.mission)!.short.toLowerCase()} project built at BramHacks.`,
      repo: `https://github.com/example/${slug}`,
      video: `https://youtu.be/example-${slug}`,
      deck: { name: `${slug}-pitch.pdf`, size: 1_200_000 + Math.floor(r() * 4_000_000) },
      builtWith: [SKILLS[Math.floor(r() * SKILLS.length)], 'Next.js', 'Python'],
    }).state;
  }
  s.now = et('2027-03-14T11:20');
  s = E.assignJudges(s, 3);
  const ordered = [...s.assignments].sort((a, b) => a.teamId.localeCompare(b.teamId));
  for (const a of ordered) {
    if (a.judgeId === 'j1' && s.scores.filter((x) => x.judgeId === 'j1').length >= 4) continue;
    if (r() < 0.58) {
      const base = 2 + r() * 3;
      const marks = Object.fromEntries(['impact', 'tech', 'design', 'mission', 'pitch'].map((k) => [k, Math.max(1, Math.min(5, Math.round(base + (r() - 0.5) * 2)))]));
      s.now = et('2027-03-14T11:35') + Math.floor(r() * 60 * 60e3);
      s = E.scoreProject(s, a.judgeId, a.teamId, marks, '').state;
    }
  }
  s.now = P.now;
  s.announcements.unshift({ id: 'a6', title: 'Submissions are closed', body: 'Judges are visiting tables now. Finalists are announced at 2:45 PM.', at: et('2027-03-14T11:02'), author: 'BramHacks team', pinned: true, audience: 'everyone' });
  s.slots.forEach((sl, i) => { if (i % 3 === 0) { sl.teamId = s.teams[i % s.teams.length].id; sl.topic = 'Pitch practice'; } });
  return s;
}
