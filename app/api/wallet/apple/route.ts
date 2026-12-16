import { NextResponse } from 'next/server';
import { EVENT_INFO, readPass } from '@/lib/server/pass';

// Apple Wallet .pkpass. Signing needs an Apple Developer Program membership (US$99 a year),
// a Pass Type ID certificate and the Apple WWDR certificate. Once those exist, set
// APPLE_PASS_TYPE_ID, APPLE_TEAM_ID, APPLE_PASS_CERT, APPLE_PASS_KEY, APPLE_PASS_KEY_PASSPHRASE
// and APPLE_WWDR_CERT, add the `passkit-generator` package, and sign the pass.json below.
export async function POST(req: Request) {
  const pass = readPass(await req.json().catch(() => null));
  if (!pass) return NextResponse.json({ error: 'Invalid pass data' }, { status: 400 });

  const passJson = {
    formatVersion: 1,
    passTypeIdentifier: process.env.APPLE_PASS_TYPE_ID ?? 'pass.ca.brampton.bramhacks',
    teamIdentifier: process.env.APPLE_TEAM_ID ?? 'TEAMID',
    serialNumber: pass.code,
    organizationName: 'City of Brampton',
    description: `${EVENT_INFO.title} participant pass`,
    foregroundColor: 'rgb(255,255,255)',
    backgroundColor: 'rgb(12,22,34)',
    labelColor: 'rgb(255,106,43)',
    relevantDate: EVENT_INFO.doorsOpen,
    expirationDate: EVENT_INFO.ends,
    barcodes: [{ format: 'PKBarcodeFormatQR', message: pass.code, messageEncoding: 'iso-8859-1', altText: pass.code }],
    eventTicket: {
      primaryFields: [{ key: 'name', label: 'PARTICIPANT', value: pass.name }],
      secondaryFields: [{ key: 'team', label: 'TEAM', value: pass.team || 'TBD' }, { key: 'table', label: 'TABLE', value: pass.table || 'TBD' }],
      auxiliaryFields: [{ key: 'dates', label: 'DATES', value: EVENT_INFO.dates }],
      backFields: [{ key: 'venue', label: 'Venue', value: EVENT_INFO.venue }, { key: 'mission', label: 'Mission', value: pass.mission || 'Choose at team matching' }],
    },
  };

  const ready = ['APPLE_PASS_TYPE_ID', 'APPLE_TEAM_ID', 'APPLE_PASS_CERT', 'APPLE_PASS_KEY', 'APPLE_WWDR_CERT'].every((k) => process.env[k]);
  return NextResponse.json({
    mode: 'preview',
    needs: ready
      ? ['Certificates are set. Add the passkit-generator package and enable signing in app/api/wallet/apple/route.ts']
      : [
          'An Apple Developer Program membership for the City or the organizer (US$99 a year)',
          'A Pass Type ID and its signing certificate, plus the Apple WWDR certificate',
          'The certificate values set as environment variables in Vercel',
        ],
    pass: passJson,
  });
}
