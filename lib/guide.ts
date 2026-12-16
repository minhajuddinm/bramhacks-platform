import * as E from './engine';
import { fmtDateTime, until } from './format';
import type { Session, State } from './types';

export type Tone = 'act' | 'done' | 'wait';
export interface NextInfo {
  tone: Tone;
  title: string;
  body: string;
  href?: string;
  cta?: string;
}
export interface Guide {
  next?: NextInfo;
  how?: string[];
}

const act = (title: string, body: string, href?: string, cta?: string): NextInfo => ({ tone: 'act', title, body, href, cta });
const done = (title: string, body: string, href?: string, cta?: string): NextInfo => ({ tone: 'done', title, body, href, cta });
const wait = (title: string, body: string, href?: string, cta?: string): NextInfo => ({ tone: 'wait', title, body, href, cta });

/** The one thing each person should do on each screen, worked out from live state. */
export function guide(path: string, s: State, session: Session | null): Guide {
  const me = session?.personId ? s.people.find((p) => p.id === session.personId) : undefined;
  const team = me?.teamId ? s.teams.find((t) => t.id === me.teamId) : undefined;
  const locked = E.teamsLocked(s);
  const sub = team ? s.submissions.find((x) => x.teamId === team.id) : undefined;
  const c = E.counts(s);
  const open = E.openTickets(s).filter((t) => !t.claimedBy);

  switch (path) {
    // ---------------- Participant ----------------
    case '/me': {
      if (!me) return {};
      if (me.status === 'applied') return { next: wait('Wait for your invite', `Organizers send invites in waves after applications close on ${fmtDateTime(s.settings.appsClose)}. You get an email${me.smsConsent ? ' and a text' : ''} the moment yours is sent.`, '/handbook', 'Read the handbook') };
      if (me.status === 'waitlisted') return { next: wait(`You are number ${me.waitlistPos} on the waitlist`, 'When a place opens, it goes to you automatically and we email you. Then you have a set number of hours to say yes.', '/handbook', 'Read the handbook') };
      if (me.status === 'invited') return { next: act('Say yes or no to your place', `Answer before ${me.rsvpBy ? fmtDateTime(me.rsvpBy) : 'the deadline'}. If you do not answer, the place goes to the next person on the waitlist.`, '#rsvp-h', 'Answer now') };
      if (me.status === 'declined' || me.status === 'expired' || me.status === 'withdrawn') return { next: wait('Your place has been released', 'You can still read the handbook and follow updates. Email the organizers if this is a mistake.', '/handbook', 'Read the handbook') };
      if (!team) return { next: act('Find a team of 3 to 5', locked ? 'Teams are locked. Go to the help desk at the front and an organizer will place you.' : `Teams lock at ${fmtDateTime(s.settings.teamLockAt)}. Browse open teams or start your own.`, '/me/match', 'Find a team') };
      if (!me.checkedInAt && s.phase !== 'applications' && s.phase !== 'waves') return { next: act('Show your pass at the door', 'Open your pass and hold the QR code up to the scanner at check-in. Bring photo ID.', '/me/pass', 'Open my pass') };
      if (!sub && s.phase !== 'judging') return { next: act('Submit your project', `Your team submits once, before ${fmtDateTime(s.settings.submitBy)} (${until(s.settings.submitBy, s.now)}). You need a repo link, a video link and a slide deck.`, '/me/submit', 'Open submission') };
      if (sub) return { next: done('Your project is in', `${sub.title} was submitted. You can edit it until ${fmtDateTime(s.settings.submitBy)}.`, '/me/submit', 'View submission') };
      return { next: wait('Get your pass ready', 'Add your pass to your phone so check-in takes seconds on Friday.', '/me/pass', 'Open my pass') };
    }
    case '/me/team':
      if (!me) return {};
      if (!team) return { next: act('You are not on a team yet', 'Go to Find a team to join an open team, or start one and invite people.', '/me/match', 'Find a team'), how: ['Join or start a team', 'Agree on a mission', 'Lock in by Friday 9 PM'] };
      return {
        next: team.members.length < s.settings.teamMin
          ? act(`Add ${s.settings.teamMin - team.members.length} more ${s.settings.teamMin - team.members.length === 1 ? 'person' : 'people'}`, `Teams need ${s.settings.teamMin} to ${s.settings.teamMax} people. Share your join code ${team.joinCode} or keep the team open so people can find you.`)
          : locked ? done('Your team is locked', 'Your team is set for the weekend. Use the team chat below to plan your build.') : done('Your team is big enough', `You have ${team.members.length} people. You can add up to ${s.settings.teamMax}. Teams lock at ${fmtDateTime(s.settings.teamLockAt)}.`),
        how: ['Share your join code', 'Use the chat to plan', 'Teams lock Friday 9 PM'],
      };
    case '/me/match':
      if (team) return { next: done(`You are on ${team.name}`, 'You do not need to do anything here. Go to My team to chat with your teammates.', '/me/team', 'Open my team') };
      return {
        next: locked ? wait('Teams are locked', 'Go to the help desk at the front. An organizer will place you on a team.') : act('Pick a team or start one', 'Teams at the top match your skills and mission best. Press Join on one, or press Start a team.'),
        how: ['Look at your best matches', 'Press Join, or start your own', 'You need 3 to 5 people'],
      };
    case '/me/pass':
      if (me?.checkedInAt) return { next: done('You are checked in', 'Keep your badge on all weekend. You do not need this pass again unless you leave the building.') };
      return { next: act('Save this pass to your phone', 'Press Add to Google Wallet, or take a screenshot. At the door, hold the QR code up to the scanner and show photo ID.'), how: ['Save the pass', 'Bring photo ID', 'Show the QR at the door'] };
    case '/me/submit':
      if (!team) return { next: act('Join a team first', 'Only teams can submit. Find a team, then come back here.', '/me/match', 'Find a team') };
      if (sub) return { next: done('Submitted', `You can still change anything until ${fmtDateTime(s.settings.submitBy)}. After that, judges see what is here.`), how: ['Repo link', 'Video link', 'Slide deck'] };
      return { next: act('Fill in the form and press Submit', `One person submits for the whole team. The deadline is ${fmtDateTime(s.settings.submitBy)}, ${until(s.settings.submitBy, s.now)}.`), how: ['Paste your repo link', 'Paste your 3 minute video link', 'Upload your slide deck'] };
    case '/me/help':
      return { next: act('Stuck? Ask for a mentor', 'Write what you are stuck on and where you are sitting. A mentor walks over. You can also book a 20 minute slot below.'), how: ['Say what is wrong', 'Say where you are', 'A mentor comes to you'] };
    case '/me/updates':
      return { next: wait('Read the pinned updates first', 'Organizers post schedule changes here. Ask a question at the bottom and vote up questions you also want answered.') };
    case '/me/inbox':
      return { next: wait('This is every message we sent you', 'In this demo nothing is really sent. Each email and text is shown here as a preview.') };

    // ---------------- Organizer ----------------
    case '/admin': {
      if (s.phase === 'applications') return { next: act('Review applicants and score them', `${c.applied} people have applied. Score them 1 to 5 so the best go out in the first wave.`, '/admin/applicants', 'Review applicants') };
      if (s.phase === 'waves') return { next: act('Send the next wave', `${E.released(s)} of ${s.settings.capacity} places are released. Send another wave or run the waitlist refill.`, '/admin/waves', 'Open waves') };
      if (s.phase === 'event') {
        const loose = s.people.filter((p) => p.status === 'confirmed' && !p.teamId).length;
        if (open.length) return { next: act(`${open.length} help ${open.length === 1 ? 'request has' : 'requests have'} no mentor yet`, 'Open the help queue and send a mentor to each table.', '/admin/mentors', 'Open help queue') };
        if (loose && !locked) return { next: act(`${loose} people still need a team`, `Teams lock at ${fmtDateTime(s.settings.teamLockAt)}. Place them now.`, '/admin/teams', 'Open teams') };
        return { next: act('Run check-in', 'Open the door scanner on a phone or tablet at each entrance.', '/door', 'Open door scanner') };
      }
      return { next: act('Watch judging', 'Make sure every project has three scores before you close judging.', '/admin/judging', 'Open judging') };
    }
    case '/admin/applicants':
      return { next: act('Score each applicant 1 to 5', 'Open a row to read their answer. Higher scores go out first when you send a wave.'), how: ['Filter the list', 'Open a person', 'Give a score 1 to 5'] };
    case '/admin/waves':
      return { next: act('Pick a wave size and press Send', `Places left: ${Math.max(0, s.settings.capacity - E.released(s))}. Invites go to the highest scores first. People who do not answer in ${s.settings.rsvpHours} hours lose their place to the waitlist.`), how: ['Choose a size', 'Press Send wave', 'Refill runs on its own'] };
    case '/admin/messages':
      return { next: wait('Check messages before they go out', `Email is in ${s.settings.emailMode} mode and texts are in ${s.settings.smsMode} mode. In preview mode nothing leaves this site.`), how: ['Pick who gets it', 'Write the message', 'Check the preview, then send'] };
    case '/admin/teams':
      return { next: locked ? done('Teams are locked', 'Use the list to place anyone left over by hand.') : act('Place people who have no team', `Teams lock at ${fmtDateTime(s.settings.teamLockAt)}. Press Lock teams now if you want to lock early.`), how: ['Find people with no team', 'Add them to an open team', 'Lock teams'] };
    case '/admin/checkin':
      return { next: wait(`${s.people.filter((p) => p.checkedInAt).length} of ${c.confirmed} checked in`, 'This page updates as door staff scan passes. Print a badge for anyone who needs one.', '/door', 'Open door scanner'), how: ['Door staff scan the QR', 'The badge prints', 'Numbers update here'] };
    case '/admin/judging': {
      const missing = E.leaderboard(s).filter((r) => r.n < r.need).length;
      if (!s.assignments.length) return { next: act('Assign judges to projects', 'Press Assign judges. Each project gets three judges and the load is spread evenly.'), how: ['Assign judges', 'Judges score', 'Close judging'] };
      return { next: missing ? wait(`${missing} projects still need scores`, 'Ask those judges to finish before you close judging.') : act('All scores are in', 'You can close judging and announce the winners.'), how: ['Assign judges', 'Judges score', 'Close judging'] };
    }
    case '/admin/updates':
      return { next: act('Post an update or answer a question', 'Updates appear for everyone at once. Pin anything about the schedule.'), how: ['Write a title and message', 'Choose who sees it', 'Pin it if it matters all weekend'] };
    case '/admin/mentors':
      return { next: open.length ? act(`${open.length} help ${open.length === 1 ? 'request has' : 'requests have'} no mentor yet`, 'If nobody claims one within 10 minutes, send a mentor over yourself.') : done('Nobody is waiting for help', 'Mentor slots and the help queue show here.') };
    case '/admin/data':
      return { next: wait('Export or delete data', 'Exports leave out accessibility notes unless you tick the box. After the event, press Delete all to meet the retention rule.') };

    // ---------------- Judge ----------------
    case '/judge': {
      const mine = s.assignments.filter((a) => a.judgeId === session?.judgeId);
      const left = mine.filter((a) => !s.scores.some((x) => x.judgeId === a.judgeId && x.teamId === a.teamId)).length;
      const j = s.judges.find((x) => x.id === session?.judgeId);
      if (j && !j.briefed) return { next: act('Read the judging briefing first', 'It takes 3 minutes and explains the rubric.', '/judge/briefing', 'Open briefing') };
      if (!mine.length) return { next: wait('No projects assigned yet', 'Organizers assign projects after submissions close. This page fills in on its own.') };
      if (left) return { next: act(`Score ${left} more ${left === 1 ? 'project' : 'projects'}`, `Give each criterion a mark from 1 to 5. Scores lock once you submit. Judging closes ${fmtDateTime(s.settings.judgingLocksAt)}.`), how: ['Open a project', 'Mark 1 to 5 per criterion', 'Press Submit score'] };
      return { next: done('You are done', 'All your scores are in. Thank you.') };
    }
    case '/judge/briefing':
      return { next: act('Read this, then press I have read the briefing', 'You only need to do this once.') };

    // ---------------- Mentor ----------------
    case '/mentor':
      return { next: open.length ? act(`${open.length} teams need help`, 'Press Claim on the oldest request and walk to the table shown. Press Resolve when you are done.') : wait('Nobody is waiting right now', 'New requests appear here on their own.'), how: ['Claim a request', 'Go to the table', 'Press Resolve'] };
    case '/mentor/slots':
      return { next: act('Add times you are free', 'Teams book 20 minute slots. You see the topic before you arrive.'), how: ['Add a slot', 'Teams book it', 'Meet them at their table'] };

    // ---------------- Door ----------------
    case '/door':
      return { next: act('Point the camera at the QR code', 'Green means let them in and hand over the badge. Red tells you why and what to do. You can also type the code.'), how: ['Scan or type the code', 'Check photo ID', 'Hand over the badge'] };
  }
  return {};
}
