export type Role = 'participant' | 'organizer' | 'judge' | 'mentor' | 'door';

export type Status =
  | 'applied'
  | 'waitlisted'
  | 'invited'
  | 'confirmed'
  | 'declined'
  | 'expired'
  | 'withdrawn';

export type Level = 'high-school' | 'college' | 'university' | 'graduate' | 'professional';

export interface Person {
  id: string;
  code: string; // pass code printed in the QR, e.g. BH27-7Q4K
  first: string;
  last: string;
  pronouns: string;
  email: string;
  phone: string;
  smsConsent: boolean;
  photoConsent: boolean;
  age18: boolean;
  guardianName?: string;
  level: Level;
  school: string;
  city: string;
  skills: string[];
  missions: string[]; // ranked, first = top choice
  firstHackathon: boolean;
  answer: string; // "What would you build?"
  dietary: string;
  access: string; // accessibility needs, organizers only
  shirt: string;
  appliedAt: number;
  status: Status;
  score: number; // review score 0..5 set by organizers
  wave?: number;
  invitedAt?: number;
  rsvpBy?: number;
  respondedAt?: number;
  waitlistPos?: number;
  refilled?: boolean; // moved off the waitlist automatically
  teamId?: string;
  lookingForTeam: boolean;
  bio: string;
  checkedInAt?: number;
  badgePrintedAt?: number;
}

export interface Wave {
  n: number;
  size: number;
  sentAt: number;
  rsvpHours: number;
}

export interface Team {
  id: string;
  name: string;
  mission: string;
  members: string[];
  captain: string;
  open: boolean;
  lookingFor: string[];
  table?: string;
  createdAt: number;
  joinCode: string;
}

export interface ChatMessage {
  id: string;
  teamId: string;
  authorId: string;
  body: string;
  at: number;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  at: number;
  author: string;
  pinned: boolean;
  audience: 'everyone' | 'participants' | 'mentors' | 'judges';
}

export interface Question {
  id: string;
  authorId: string;
  body: string;
  at: number;
  answer?: string;
  answeredBy?: string;
  answeredAt?: number;
  votes: string[];
}

export type Channel = 'email' | 'sms';
export type TemplateId =
  | 'received'
  | 'accepted'
  | 'waitlisted'
  | 'spot-opened'
  | 'rsvp-reminder'
  | 'confirmed'
  | 'expired'
  | 'pre-event'
  | 'team-locked'
  | 'custom';

export interface OutboxItem {
  id: string;
  channel: Channel;
  personId: string;
  template: TemplateId;
  at: number;
  state: 'preview' | 'sent' | 'blocked-no-consent' | 'failed';
  subject?: string; // custom only
  body?: string; // custom only
}

export interface Submission {
  teamId: string;
  title: string;
  tagline: string;
  repo: string;
  video: string;
  deck?: { name: string; size: number };
  builtWith: string[];
  submittedAt: number;
}

export interface Judge {
  id: string;
  name: string;
  org: string;
  briefed: boolean;
}

export interface Score {
  judgeId: string;
  teamId: string;
  marks: Record<string, number>;
  note: string;
  lockedAt: number;
}

export interface Mentor {
  id: string;
  name: string;
  org: string;
  skills: string[];
  onShift: boolean;
}

export interface Slot {
  id: string;
  mentorId: string;
  start: number;
  minutes: number;
  teamId?: string;
  topic?: string;
}

export interface Ticket {
  id: string;
  teamId: string;
  requesterId: string;
  topic: string;
  skill: string;
  where: string;
  createdAt: number;
  claimedBy?: string;
  claimedAt?: number;
  resolvedAt?: number;
}

export interface LogEntry {
  id: string;
  at: number;
  kind: 'wave' | 'refill' | 'rsvp' | 'checkin' | 'team' | 'judging' | 'comms' | 'system' | 'export';
  text: string;
}

export type Phase = 'applications' | 'waves' | 'event' | 'judging';

export interface Settings {
  capacity: number;
  teamMin: number;
  teamMax: number;
  rsvpHours: number;
  appsClose: number;
  teamLockAt: number;
  submitBy: number;
  judgingLocksAt: number;
  emailMode: 'preview' | 'live';
  smsMode: 'preview' | 'live';
  teamsLockedManually: boolean;
  judgingClosed: boolean;
}

export interface Session {
  role: Role;
  personId?: string; // participant
  judgeId?: string;
  mentorId?: string;
  name: string;
}

export interface State {
  version: number;
  phase: Phase;
  now: number; // simulated clock for the demo
  settings: Settings;
  people: Person[];
  waves: Wave[];
  teams: Team[];
  chat: ChatMessage[];
  announcements: Announcement[];
  questions: Question[];
  outbox: OutboxItem[];
  submissions: Submission[];
  judges: Judge[];
  assignments: { judgeId: string; teamId: string }[];
  scores: Score[];
  mentors: Mentor[];
  slots: Slot[];
  tickets: Ticket[];
  log: LogEntry[];
  seq: number;
}
