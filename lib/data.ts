// Static content for the demo. Everything here is sample content for the
// City to replace: missions, schedule, venue and partner names.

/** Build a timestamp from a Toronto local time. DST starts 2027-03-14 02:00. */
export function et(local: string): number {
  const dstStart = Date.UTC(2027, 2, 14, 7, 0); // 02:00 EST = 07:00 UTC
  const asUtc = Date.parse(local + ':00Z');
  const est = asUtc + 5 * 3600e3;
  return est >= dstStart ? asUtc + 4 * 3600e3 : est;
}

export const EVENT = {
  name: 'BramHacks 2027',
  theme: 'Space technology',
  dates: 'March 12 to 14, 2027',
  start: et('2027-03-12T17:00'),
  end: et('2027-03-14T17:00'),
  venue: 'Venue confirmed by the City in January',
  host: 'City of Brampton',
  contact: 'bramhacks@brampton.ca (sample address)',
};

export interface Mission {
  id: string;
  name: string;
  short: string;
  blurb: string;
  glyph: 'orbit' | 'pulse' | 'antenna' | 'rocket';
  hue: string; // CSS var name
}

export const MISSIONS: Mission[] = [
  {
    id: 'orbit',
    name: 'Orbital data for Brampton',
    short: 'Orbital data',
    blurb: 'Use satellite and earth observation data to map heat, flooding and tree cover across Brampton neighbourhoods.',
    glyph: 'orbit',
    hue: '--m1',
  },
  {
    id: 'health',
    name: 'Care at a distance',
    short: 'Care at a distance',
    blurb: 'Space medicine solved care far from a hospital. Bring the same ideas to remote and home care for Brampton families.',
    glyph: 'pulse',
    hue: '--m2',
  },
  {
    id: 'ground',
    name: 'Ground station',
    short: 'Ground station',
    blurb: 'Sensors, networks and signals: build tools that keep transit, utilities and emergency services talking.',
    glyph: 'antenna',
    hue: '--m3',
  },
  {
    id: 'launch',
    name: 'Launch pad',
    short: 'Launch pad',
    blurb: 'Open space science and coding to Brampton students who have never had the chance to try it.',
    glyph: 'rocket',
    hue: '--m4',
  },
];

export const missionById = (id: string) => MISSIONS.find((m) => m.id === id) ?? MISSIONS[0];

export const SKILLS = [
  'Frontend',
  'Backend',
  'Mobile',
  'Data science',
  'Machine learning',
  'Hardware',
  'UX design',
  'Product',
  'Pitching',
  'GIS and mapping',
  'Embedded',
  'Cloud',
];

export const LEVELS: { id: string; label: string }[] = [
  { id: 'high-school', label: 'High school' },
  { id: 'college', label: 'College' },
  { id: 'university', label: 'University' },
  { id: 'graduate', label: 'Graduate school' },
  { id: 'professional', label: 'Working professional' },
];

export const SHIRTS = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'];

export const RUBRIC: { id: string; label: string; weight: number; help: string }[] = [
  { id: 'impact', label: 'Impact for Brampton', weight: 30, help: 'Would residents or City staff use this? Is the problem real?' },
  { id: 'tech', label: 'Technical execution', weight: 25, help: 'Does it work in the demo? How hard was the build?' },
  { id: 'design', label: 'Design and accessibility', weight: 15, help: 'Can a first-time user, including a keyboard or screen reader user, get through it?' },
  { id: 'mission', label: 'Fit to the mission', weight: 15, help: 'How well does it answer the mission brief?' },
  { id: 'pitch', label: 'Pitch', weight: 15, help: 'Clear problem, clear demo, honest about limits.' },
];

export interface ScheduleItem {
  at: number;
  end?: number;
  title: string;
  where: string;
  note?: string;
}

export const SCHEDULE: { day: string; items: ScheduleItem[] }[] = [
  {
    day: 'Friday, March 12',
    items: [
      { at: et('2027-03-12T17:00'), end: et('2027-03-12T18:00'), title: 'Doors open and check-in', where: 'Main entrance', note: 'Bring your pass on your phone or printed.' },
      { at: et('2027-03-12T18:00'), end: et('2027-03-12T18:45'), title: 'Opening ceremony', where: 'Main hall' },
      { at: et('2027-03-12T19:00'), end: et('2027-03-12T20:00'), title: 'Team matching session', where: 'Hall B', note: 'For anyone still without a team.' },
      { at: et('2027-03-12T19:30'), title: 'Hacking starts', where: 'All rooms' },
      { at: et('2027-03-12T21:00'), title: 'Team lists lock', where: 'Online', note: 'Teams of 3 to 5. No changes after this.' },
      { at: et('2027-03-12T23:00'), title: 'Venue closes for the night', where: 'All rooms' },
    ],
  },
  {
    day: 'Saturday, March 13',
    items: [
      { at: et('2027-03-13T09:00'), title: 'Doors open, breakfast', where: 'Main hall' },
      { at: et('2027-03-13T10:00'), end: et('2027-03-13T17:00'), title: 'Mentor office hours', where: 'Mentor lounge', note: 'Book a slot or join the help queue.' },
      { at: et('2027-03-13T11:00'), end: et('2027-03-13T12:00'), title: 'Workshop: working with open satellite data', where: 'Room 2' },
      { at: et('2027-03-13T14:00'), end: et('2027-03-13T15:30'), title: 'BramHacks Vibewars bot workshop', where: 'Room 3', note: 'Optional. Entries close at 11 PM.' },
      { at: et('2027-03-13T23:00'), title: 'Venue closes for the night', where: 'All rooms' },
    ],
  },
  {
    day: 'Sunday, March 14',
    items: [
      { at: et('2027-03-14T09:00'), title: 'Doors open, breakfast', where: 'Main hall' },
      { at: et('2027-03-14T11:00'), title: 'Project submissions close', where: 'Online', note: 'Repo link, demo video link and pitch deck.' },
      { at: et('2027-03-14T11:30'), end: et('2027-03-14T14:30'), title: 'Judging rounds', where: 'Team tables' },
      { at: et('2027-03-14T15:00'), end: et('2027-03-14T16:00'), title: 'Finalist demos', where: 'Main hall' },
      { at: et('2027-03-14T16:15'), title: 'Awards and closing', where: 'Main hall' },
      { at: et('2027-03-14T17:00'), title: 'Event ends', where: 'All rooms' },
    ],
  },
];

export const BRING = [
  'Your pass, on your phone or printed',
  'Laptop and charger',
  'Government or student photo ID',
  'Any hardware you plan to use',
  'A refillable water bottle',
  'Medication you need over the weekend',
];

export const RULES = [
  'Teams have 3 to 5 people. Team lists lock Friday at 9 PM.',
  'All code must be written during the event. You may use open-source libraries and public data.',
  'Each team submits one project: a repo link, a demo video link and a pitch deck.',
  'Submissions close Sunday at 11 AM. Late submissions are not judged.',
  'Judges score with the published rubric. Scores lock once a judge submits them.',
  'Follow the code of conduct at all times, online and at the venue.',
];

export const CONDUCT = [
  'Treat everyone with respect. Harassment, discrimination and intimidation are not allowed.',
  'Respect personal space and ask before taking photos of people.',
  'Keep language and content appropriate for an all-ages public event.',
  'Report concerns to any staff member in a BramHacks shirt or at the help desk. You can report anonymously through the platform.',
  'Organizers may remove anyone who breaks the code of conduct from the event and the platform.',
];

export const FAQ: { q: string; a: string }[] = [
  { q: 'Who can apply?', a: 'Anyone 14 or older who lives, works or studies in Ontario. Participants under 18 need a parent or guardian to sign a consent form at check-in.' },
  { q: 'Does it cost anything?', a: 'No. The City of Brampton covers food, space and Wi-Fi for every accepted participant.' },
  { q: 'I have never been to a hackathon. Can I still apply?', a: 'Yes. Tell us in the form. We hold places for first-time hackers and run a matching session on Friday so nobody builds alone.' },
  { q: 'How are people accepted?', a: 'We accept people in waves. If you are on the waitlist, the platform moves you up automatically when someone declines, and you get an email and a text if you agreed to texts.' },
  { q: 'Do I need a team before I apply?', a: 'No. Most people form teams on the platform or at the Friday session.' },
  { q: 'Can I stay overnight?', a: 'No. The venue closes at 11 PM on Friday and Saturday and opens at 9 AM.' },
  { q: 'What happens to my data?', a: 'Your data is stored in Canada and handled under the Municipal Freedom of Information and Protection of Privacy Act (MFIPPA). The City keeps the export after the event. All other copies are deleted by April 30, 2027.' },
  { q: 'I need an accessibility accommodation.', a: 'Tell us in the form or email the organizers. Only organizers see this answer.' },
];

export const FIRST = ['Aisha', 'Arjun', 'Gurleen', 'Daniel', 'Priya', 'Omar', 'Simran', 'Ethan', 'Fatima', 'Harjot', 'Maya', 'Noah', 'Zara', 'Kabir', 'Leila', 'Mateo', 'Anika', 'Yusuf', 'Chloe', 'Rohan', 'Sana', 'Lucas', 'Navneet', 'Grace', 'Imran', 'Isha', 'Tariq', 'Emily', 'Jaspreet', 'Kofi', 'Mei', 'Aditya', 'Nadia', 'Samuel', 'Rhea', 'Hassan', 'Olivia', 'Manpreet', 'Diego', 'Amara', 'Vikram', 'Hana', 'Jordan', 'Ayaan', 'Sofia', 'Karan', 'Tiana', 'Bilal', 'Ritika', 'Marcus'];
export const LAST = ['Khan', 'Singh', 'Patel', 'Brar', 'Nguyen', 'Mensah', 'Gill', 'Ahmed', 'Sharma', 'Dhillon', 'Okafor', 'Chen', 'Sandhu', 'Rodriguez', 'Ali', 'Grewal', 'Thompson', 'Hussain', 'Kaur', 'Malik', 'Fernandes', 'Sidhu', 'Wong', 'Mohammed', 'Bains', 'Campbell', 'Joshi', 'Reid', 'Siddiqui', 'Persaud'];
export const SCHOOLS = ['Sheridan College', 'Algoma University', 'Toronto Metropolitan University', 'University of Toronto Mississauga', 'York University', 'Humber Polytechnic', 'University of Waterloo', 'Louise Arbour Secondary School', 'Turner Fenton Secondary School', 'Castlebrooke Secondary School', 'Brampton (working)', 'Mississauga (working)'];
export const CITIES = ['Brampton', 'Brampton', 'Brampton', 'Mississauga', 'Toronto', 'Caledon', 'Vaughan', 'Milton'];
export const ORGS = ['City of Brampton', 'Brampton Venture Zone', 'Sheridan EDGE', 'Algoma University', 'Peel Region', 'RIC Centre', 'Canadian Space Agency (sample)', 'Local industry'];
export const PROJECT_WORDS = ['Canopy', 'Heatline', 'Floodwatch', 'Relay', 'Beacon', 'Pulse', 'Orbitly', 'Groundwork', 'Starter', 'Lumen', 'Waypoint', 'Signal', 'Atlas', 'Harbour', 'Kite', 'Northstar', 'Meridian', 'Sprout', 'Parallax', 'Tether'];
