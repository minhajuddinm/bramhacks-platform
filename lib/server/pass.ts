// Shared validation for wallet pass requests. In production the server looks up the
// pass by the signed-in participant's session; the demo keeps state in the browser,
// so the client sends the fields and the server only checks their shape.
export type PassInput = { code: string; name: string; team?: string; table?: string; mission?: string };

export function readPass(body: unknown): PassInput | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : undefined);
  const code = str(b.code, 12);
  const name = str(b.name, 80);
  if (!code || !/^BH27-[A-Z0-9]{4}$/.test(code) || !name) return null;
  return { code, name, team: str(b.team, 60), table: str(b.table, 10), mission: str(b.mission, 60) };
}

export const EVENT_INFO = {
  title: 'BramHacks 2027',
  dates: 'Mar 12 to 14, 2027',
  doorsOpen: '2027-03-12T17:00:00-05:00',
  ends: '2027-03-14T17:00:00-04:00',
  venue: 'Brampton, venue to be confirmed by the City',
};
