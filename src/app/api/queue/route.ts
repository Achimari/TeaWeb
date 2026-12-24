// POST /api/queue joins today's line as the signed-in member; DELETE /api/queue leaves your own place. Both answer
// with the new state. Who joins comes only from the verified session, and the name shown is the account's own: the
// body carries nothing. Guests can see the line, and are told to sign in.
import { sameOrigin } from '@/lib/request-security';
import { logFailure } from '@/lib/server/diagnose';
import { displayNameSchema } from '@/lib/validation';
import { accountsClosed, allowWrite, configured, currentMember, ownerKey, refused, json, signedOut, teaState, tooMany, unavailable } from '@/lib/server/api';
import { LineFullError, memberKey } from '@/lib/server/store';
import { accountsOpen, store } from '@/lib/server/db';

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  if (!sameOrigin(request)) return refused();
  if (!configured()) return unavailable();
  if (!accountsOpen) return accountsClosed();
  try {
    if (!(await allowWrite('line'))) return tooMany();
    const member = await currentMember(request.headers);
    if (!member) return signedOut('Sign in to join the line.');
    const name = displayNameSchema.safeParse(member.name);
    if (!name.success) return json({ error: name.error.issues[0]?.message ?? 'Your display name can’t be used in the line.' }, 400);
    await store().joinMember(member.id, name.data);
    return json(await teaState(memberKey(member.id)));
  } catch (error) {
    if (error instanceof LineFullError) return json({ error: 'The line is full for today.' }, 409);
    logFailure('join', error); return unavailable();
  }
}

// A member leaves their own place; signed out, a browser can still clear a place it took anonymously before.
export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return refused();
  if (!configured()) return unavailable();
  try {
    if (!(await allowWrite('line'))) return tooMany();
    const key = await ownerKey(request.headers);
    if (key) await store().leave(key);
    return json(await teaState(key));
  } catch (error) { logFailure('leave', error); return unavailable(); }
}
