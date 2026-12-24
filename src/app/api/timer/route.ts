// The one shared tea timer. POST { tea } or { tea: 'Custom', durationMs } starts it if it is idle or finished, for a
// signed-in admin only (the role is read from the database on every start); if another timer is running, you get that
// one back (started: false). Everyone sees it count down. DELETE { version } stops
// only the timer with that version, so a Stop pressed on an out-of-date screen can't end a newer pot.
import { sameOrigin } from '@/lib/request-security';
import { logFailure } from '@/lib/server/diagnose';
import { timerStartSchema, timerStopSchema } from '@/lib/validation';
import { allowWrite, configured, currentMember, readJson, refused, ownerKey, json, teaState, tooMany, unavailable } from '@/lib/server/api';
import { store } from '@/lib/server/db';
import { TimerForbiddenError, memberKey } from '@/lib/server/store';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!sameOrigin(request)) return refused();
  if (!configured()) return unavailable();
  const start = timerStartSchema.safeParse(await readJson(request));
  if (!start.success) return json({ error: 'Pick a tea, or a time from 1 second to 60 minutes.' }, 400);
  try {
    if (!(await allowWrite('timer'))) return tooMany();
    const member = await currentMember(request.headers);
    if (!member) return json({ error: 'Only an admin can start the timer.', code: 'signed-out' }, 401);
    const { started } = await store().startTimer(member.id, start.data.label, start.data.durationMs);
    return json({ started, ...(await teaState(memberKey(member.id))) });
  } catch (error) {
    if (error instanceof TimerForbiddenError) return json({ error: error.message, code: 'forbidden' }, 403);
    logFailure('timer start', error); return unavailable();
  }
}

export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return refused();
  if (!configured()) return unavailable();
  const stop = timerStopSchema.safeParse(await readJson(request));
  if (!stop.success) return json({ error: 'That timer could not be found.' }, 400);
  try {
    if (!(await allowWrite('timer'))) return tooMany();
    const { stopped } = await store().stopTimer(stop.data.version);
    return json({ stopped, ...(await teaState(await ownerKey(request.headers))) });
  } catch (error) { logFailure('timer stop', error); return unavailable(); }
}
