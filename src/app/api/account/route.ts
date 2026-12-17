// GET /api/account: who this device is signed in as, checked against the stored session. It needs nothing of the book,
// so the page can be sure of a sign-in, a sign-out or a new admin even while the book can't be read.
import { allowRead, configured, json, sessionState, tooMany, unavailableBook } from '@/lib/server/api';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  if (!configured()) return unavailableBook();
  if (!(await allowRead())) return tooMany();
  try { return json(await sessionState(request.headers)); }
  catch (error) { console.error('account', error instanceof Error ? error.name : 'failed'); return unavailableBook(); }
}
