// GET /api/last-five: up to five of the most recent people who joined the line while the last finished timer ran.
// Names and times only, plus that timer's label, start and deadline.
import { allowRead, configured, json, tooMany, unavailable } from '@/lib/server/api';
import { logFailure } from '@/lib/server/diagnose';
import { store } from '@/lib/server/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  if (!configured()) return unavailable();
  if (!(await allowRead())) return tooMany();
  try { return json(await store().lastFive()); }
  catch (error) { logFailure('last five', error); return unavailable(); }
}
