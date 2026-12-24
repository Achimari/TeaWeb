// GET /api/state: today's shared line (with your own place, if any), the shared timer and the server clock.
import { allowRead, configured, json, ownerKey, teaState, tooMany, unavailable } from '@/lib/server/api';
import { logFailure } from '@/lib/server/diagnose';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  if (!configured()) return unavailable();
  if (!(await allowRead())) return tooMany();
  try { return json(await teaState(await ownerKey(request.headers))); }
  catch (error) { logFailure('state', error); return unavailable(); }
}
