import { NextResponse } from 'next/server';
import { SignJWT, importPKCS8 } from 'jose';
import { EVENT_INFO, readPass } from '@/lib/server/pass';

// Google Wallet "Add to Google Wallet" link. Live when these env vars are set:
// GOOGLE_WALLET_ISSUER_ID, GOOGLE_WALLET_SA_EMAIL, GOOGLE_WALLET_SA_KEY (PEM, \n escaped),
// and the class `${ISSUER_ID}.bramhacks2027` exists in the Google Pay & Wallet Console.
export async function POST(req: Request) {
  const pass = readPass(await req.json().catch(() => null));
  if (!pass) return NextResponse.json({ error: 'Invalid pass data' }, { status: 400 });

  const issuer = process.env.GOOGLE_WALLET_ISSUER_ID;
  const email = process.env.GOOGLE_WALLET_SA_EMAIL;
  const key = process.env.GOOGLE_WALLET_SA_KEY?.replace(/\\n/g, '\n');
  const classId = `${issuer ?? 'ISSUER_ID'}.bramhacks2027`;

  const object = {
    id: `${issuer ?? 'ISSUER_ID'}.${pass.code.replace('-', '_')}`,
    classId,
    state: 'ACTIVE',
    cardTitle: { defaultValue: { language: 'en-CA', value: EVENT_INFO.title } },
    header: { defaultValue: { language: 'en-CA', value: pass.name } },
    subheader: { defaultValue: { language: 'en-CA', value: 'Participant' } },
    textModulesData: [
      { id: 'dates', header: 'Dates', body: EVENT_INFO.dates },
      { id: 'team', header: 'Team', body: pass.team || 'Not on a team yet' },
      { id: 'table', header: 'Table', body: pass.table || 'Assigned Friday' },
      { id: 'mission', header: 'Mission', body: pass.mission || 'Choose at team matching' },
    ],
    barcode: { type: 'QR_CODE', value: pass.code, alternateText: pass.code },
    hexBackgroundColor: '#0c1622',
    validTimeInterval: { start: { date: EVENT_INFO.doorsOpen }, end: { date: EVENT_INFO.ends } },
  };

  if (!issuer || !email || !key) {
    return NextResponse.json({
      mode: 'preview',
      needs: [
        'A Google Pay & Wallet Console issuer account (free) with the Generic pass type approved',
        'A Google Cloud service account with the Wallet API enabled, added as a user on the issuer',
        'GOOGLE_WALLET_ISSUER_ID, GOOGLE_WALLET_SA_EMAIL and GOOGLE_WALLET_SA_KEY set in Vercel',
      ],
      pass: object,
    });
  }

  const pk = await importPKCS8(key, 'RS256');
  const origin = new URL(req.url).origin;
  const jwt = await new SignJWT({ origins: [origin], typ: 'savetowallet', payload: { genericObjects: [object] } })
    .setProtectedHeader({ alg: 'RS256', typ: 'JWT' })
    .setIssuer(email)
    .setAudience('google')
    .setIssuedAt()
    .sign(pk);
  return NextResponse.json({ mode: 'live', url: `https://pay.google.com/gp/v/save/${jwt}` });
}
