# BramHacks 2027 platform

Event platform for BramHacks 2027 (City of Brampton, March 12 to 14, 2027). One Next.js app covers the 13 jobs in the cost plan: applications, waves and waitlist, email and text, onboarding, handbook, team matching, team lock, QR check-in with wallet passes, judging, announcements and Q&A, project submission, and mentor booking with a help queue.

## Demo mode

The current build is a demo with sample data. The whole event state lives in the browser (localStorage), so every visitor gets their own copy and nothing reaches a server. The bar at the top of every page:

- switches the event phase (applications, waves, event weekend, judging) and re-seeds the data
- moves the simulated clock forward to show RSVP expiry and waitlist refill
- links to `/login`, where you pick a role: participant, invited or waitlisted applicant, organizer, judge, mentor or door staff

No email or text is sent. Messages appear in the participant's Messages screen and the organizer outbox.

## Run locally

```
npm install
npm run dev
```

## Screens

| Role | Path |
| --- | --- |
| Public | `/`, `/apply`, `/handbook`, `/login` |
| Participant | `/me`, `/me/team`, `/me/match`, `/me/pass`, `/me/submit`, `/me/help`, `/me/updates`, `/me/inbox` |
| Organizer | `/admin`, `/admin/applicants`, `/admin/waves`, `/admin/messages`, `/admin/teams`, `/admin/checkin`, `/admin/judging`, `/admin/updates`, `/admin/mentors`, `/admin/data` |
| Judge | `/judge`, `/judge/briefing` |
| Mentor | `/mentor`, `/mentor/slots` |
| Door staff | `/door` |

## Code layout

- `lib/engine.ts`: every rule (waves, RSVP, refill, team limits, lock, check-in, scoring, help queue) as pure functions
- `lib/seed.ts`: sample data for 400 participants, 14 mentors, 12 judges
- `lib/templates.ts`: email and text templates
- `supabase/migrations/0001_init.sql`: production schema, row level security and the same rules as Postgres functions
- `app/api/notify`: Amazon SES and Twilio sender, preview mode by default
- `app/api/wallet/google`, `app/api/wallet/apple`: wallet passes, preview until keys exist

## Going live

1. Supabase project in Canada (Central). Run the migration, turn on email sign-in, schedule `sweep_and_refill()` every 15 minutes with pg_cron.
2. Replace the browser store in `lib/store.tsx` with Supabase calls; the function names in the migration match `lib/engine.ts`.
3. Amazon SES in ca-central-1: verify the sending domain, request production access, add `@aws-sdk/client-sesv2`.
4. Twilio: a Canadian number, then set the keys. Texts go only to people who ticked SMS consent; every text ends with STOP opt-out.
5. Google Wallet: issuer account and service account (free). Apple Wallet: Apple Developer Program (US$99 a year) and a Pass Type ID certificate.
6. City assets: logo, colours, venue address and map, privacy officer contact for the MFIPPA notice, final code of conduct.
7. Set `NOTIFY_MODE=live` only after the City approves.

## Accessibility

Target WCAG 2.0 AA (AODA). Every screen passes axe-core rule sets wcag2a, wcag2aa, wcag21a, wcag21aa and best-practice. Colour pairs are checked at 4.5:1 or higher in light and dark mode. Keyboard: skip link, visible focus ring, roving tabs, native dialogs with focus return.
