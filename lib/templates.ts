// Email and text templates. The same functions render the preview in the demo
// and the real message in app/api/notify when sending goes live.
import type { Channel, OutboxItem, Person, State, TemplateId } from './types';
import { EVENT } from './data';
import { fmtDateTime } from './format';

export interface Rendered {
  subject: string;
  text: string;
  sms: string;
}

export const TEMPLATE_INFO: Record<TemplateId, { name: string; when: string }> = {
  received: { name: 'Application received', when: 'Right after someone applies' },
  accepted: { name: 'Accepted in a wave', when: 'When a wave goes out' },
  waitlisted: { name: 'On the waitlist', when: 'When a wave goes out and the person is not in it' },
  'spot-opened': { name: 'A place opened up', when: 'When the platform moves someone off the waitlist' },
  'rsvp-reminder': { name: 'RSVP reminder', when: '24 hours before the RSVP deadline' },
  confirmed: { name: 'RSVP confirmed, with pass', when: 'When someone says yes' },
  expired: { name: 'Invitation expired', when: 'When the RSVP deadline passes' },
  'pre-event': { name: 'Pre-event information', when: 'The week of the event' },
  'team-locked': { name: 'Team list locked', when: 'Friday when team lists lock' },
  custom: { name: 'Custom message', when: 'Sent by an organizer' },
};

export function render(template: TemplateId, p: Person, s: Pick<State, 'settings' | 'teams'>, custom?: { subject?: string; body?: string }): Rendered {
  const name = p.first;
  const portal = 'bramhacks.ca/me (sample address)';
  const rsvpBy = p.rsvpBy ? fmtDateTime(p.rsvpBy) : 'the date in your portal';
  const team = p.teamId ? s.teams.find((t) => t.id === p.teamId) : undefined;
  switch (template) {
    case 'received':
      return {
        subject: `We got your ${EVENT.name} application`,
        text: `Hi ${name},\n\nThanks for applying to ${EVENT.name}, ${EVENT.dates}. We accept people in waves and will email you as soon as we decide.\n\nYou can check your status any time at ${portal}.\n\nThe BramHacks team, City of Brampton`,
        sms: `BramHacks: we got your application, ${name}. Check status at ${portal}. Reply STOP to opt out.`,
      };
    case 'accepted':
      return {
        subject: `You're in: ${EVENT.name}`,
        text: `Hi ${name},\n\nYou have a place at ${EVENT.name}. Please RSVP by ${rsvpBy}. If you can't come, decline so someone on the waitlist gets your place.\n\nRSVP: ${portal}\n\nOnce you say yes you get your entry pass for Apple Wallet or Google Wallet.\n\nThe BramHacks team, City of Brampton`,
        sms: `BramHacks: you're in, ${name}! RSVP by ${rsvpBy} at ${portal}. Reply STOP to opt out.`,
      };
    case 'waitlisted':
      return {
        subject: `${EVENT.name}: you're on the waitlist`,
        text: `Hi ${name},\n\nWe could not fit you into this wave. You are number ${p.waitlistPos ?? 'TBD'} on the waitlist. When someone declines, the platform moves the next person up automatically and emails them right away.\n\nThe BramHacks team, City of Brampton`,
        sms: `BramHacks: you're #${p.waitlistPos ?? '?'} on the waitlist. We'll text you if a place opens. Reply STOP to opt out.`,
      };
    case 'spot-opened':
      return {
        subject: `A place opened up for you at ${EVENT.name}`,
        text: `Hi ${name},\n\nSomeone declined, so you are off the waitlist. RSVP by ${rsvpBy} to keep the place.\n\nRSVP: ${portal}\n\nThe BramHacks team, City of Brampton`,
        sms: `BramHacks: a place opened up for you! RSVP by ${rsvpBy} at ${portal}. Reply STOP to opt out.`,
      };
    case 'rsvp-reminder':
      return {
        subject: `Reminder: RSVP for ${EVENT.name} by ${rsvpBy}`,
        text: `Hi ${name},\n\nYour place is held until ${rsvpBy}. After that it goes to the next person on the waitlist.\n\nRSVP: ${portal}\n\nThe BramHacks team, City of Brampton`,
        sms: `BramHacks: your place is held until ${rsvpBy}. RSVP at ${portal}. Reply STOP to opt out.`,
      };
    case 'confirmed':
      return {
        subject: `Your ${EVENT.name} pass`,
        text: `Hi ${name},\n\nYou're confirmed. Your pass code is ${p.code}. Add it to Apple Wallet or Google Wallet from ${portal}, or show this email at the door.\n\nThe onboarding pack with the schedule, rules, code of conduct and directions is in your portal.\n\nThe BramHacks team, City of Brampton`,
        sms: `BramHacks: confirmed! Pass code ${p.code}. Add it to your wallet at ${portal}. Reply STOP to opt out.`,
      };
    case 'expired':
      return {
        subject: `${EVENT.name}: your invitation expired`,
        text: `Hi ${name},\n\nWe did not get an RSVP by the deadline, so your place went to the next person on the waitlist. If this was a mistake, reply to this email and we will help if we can.\n\nThe BramHacks team, City of Brampton`,
        sms: `BramHacks: your invitation expired. Reply to our email if this was a mistake.`,
      };
    case 'pre-event':
      return {
        subject: `${EVENT.name} starts Friday: what to know`,
        text: `Hi ${name},\n\nDoors open Friday at 5 PM. Bring your pass, a laptop and charger, and photo ID. Team lists lock Friday at 9 PM, so form your team on the platform or come to the matching session at 7 PM.\n\nSchedule, directions and the code of conduct: ${portal}\n\nThe BramHacks team, City of Brampton`,
        sms: `BramHacks starts Fri 5 PM. Bring your pass, laptop and ID. Details at ${portal}. Reply STOP to opt out.`,
      };
    case 'team-locked':
      return {
        subject: `${EVENT.name}: team lists are locked`,
        text: `Hi ${name},\n\nTeam lists are now locked.${team ? ` Your team is ${team.name}, table ${team.table ?? 'TBD'}.` : ''} Submissions close Sunday at 11 AM.\n\nThe BramHacks team, City of Brampton`,
        sms: `BramHacks: team lists are locked.${team ? ` You're on ${team.name}.` : ''}`,
      };
    case 'custom':
    default:
      return {
        subject: custom?.subject ?? 'Message from BramHacks',
        text: `Hi ${name},\n\n${custom?.body ?? ''}\n\nThe BramHacks team, City of Brampton`,
        sms: `BramHacks: ${custom?.body ?? ''}`.slice(0, 300),
      };
  }
}

export function renderItem(o: OutboxItem, s: State) {
  const p = s.people.find((x) => x.id === o.personId);
  if (!p) return null;
  const r = render(o.template, p, s, { subject: o.subject, body: o.body });
  return { person: p, ...r, body: o.channel === 'email' ? r.text : r.sms };
}

export const channelLabel = (c: Channel) => (c === 'email' ? 'Email' : 'Text');
