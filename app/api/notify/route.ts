import { NextResponse } from 'next/server';

// Sends one email (Amazon SES, ca-central-1) and/or one text (Twilio).
// Preview mode is the default: nothing leaves the server, the message is only logged.
// Live mode needs NOTIFY_MODE=live plus the provider keys, and NOTIFY_API_KEY on the caller.
type Body = { to?: { email?: string; phone?: string }; subject?: string; text?: string; sms?: string; smsConsent?: boolean };

export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as Body | null;
  if (!b?.to || (!b.text && !b.sms)) return NextResponse.json({ error: 'Missing recipient or message' }, { status: 400 });

  const live = process.env.NOTIFY_MODE === 'live';
  if (!live) {
    console.log('[notify:preview]', { email: !!b.to.email, phone: !!b.to.phone, subject: b.subject });
    return NextResponse.json({ mode: 'preview', sent: [] });
  }
  if (req.headers.get('authorization') !== `Bearer ${process.env.NOTIFY_API_KEY}`) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const sent: string[] = [];
  if (b.to.email && b.text && process.env.SES_ACCESS_KEY_ID) {
    // Add the package before going live: npm i @aws-sdk/client-sesv2
    const pkg = '@aws-sdk/client-sesv2';
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { SESv2Client, SendEmailCommand } = (await import(/* webpackIgnore: true */ pkg)) as any;
    const ses = new SESv2Client({ region: process.env.SES_REGION ?? 'ca-central-1', credentials: { accessKeyId: process.env.SES_ACCESS_KEY_ID!, secretAccessKey: process.env.SES_SECRET_ACCESS_KEY! } });
    await ses.send(new SendEmailCommand({
      FromEmailAddress: process.env.SES_FROM,
      Destination: { ToAddresses: [b.to.email] },
      Content: { Simple: { Subject: { Data: b.subject ?? 'BramHacks 2027' }, Body: { Text: { Data: b.text } } } },
    }));
    sent.push('email');
  }
  if (b.to.phone && b.sms && b.smsConsent && process.env.TWILIO_ACCOUNT_SID) {
    const sid = process.env.TWILIO_ACCOUNT_SID;
    const res = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
      method: 'POST',
      headers: { Authorization: `Basic ${Buffer.from(`${sid}:${process.env.TWILIO_AUTH_TOKEN}`).toString('base64')}`, 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ To: b.to.phone, From: process.env.TWILIO_FROM ?? '', Body: `${b.sms}\nReply STOP to opt out.` }),
    });
    if (res.ok) sent.push('sms');
  }
  return NextResponse.json({ mode: 'live', sent });
}
