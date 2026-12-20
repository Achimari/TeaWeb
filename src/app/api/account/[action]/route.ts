// POST /api/account/register | sign-in | sign-out | claim-admin. The answer is only ever { ok } or an error: the
// session travels in its HttpOnly cookie, and the page learns who it is from GET /api/account.
import { adminKeySchema, credentialsSchema, registrationSchema } from '@/lib/validation';
import { accountsClosed, configured, currentMember, failed, json, readJson, refused, tooMany } from '@/lib/server/api';
import { AccountError } from '@/lib/server/accounts';
import { accounts, accountsOpen, store } from '@/lib/server/db';
import { clientAddress } from '@/lib/server/guest';
import { sameOrigin } from '@/lib/request-security';

const MINUTE = 60_000;
const withCookies = (from: Headers) => { const response = json({ ok: true }); for (const cookie of from.getSetCookie()) response.headers.append('Set-Cookie', cookie); return response; };
const invalid = (error: { issues: { path: PropertyKey[]; message: string }[] }) => json({ error: error.issues[0]?.message ?? 'Check the form and try again.', field: error.issues[0]?.path[0], code: 'invalid' }, 400);

export async function POST(request: Request, { params }: RouteContext<'/api/account/[action]'>) {
  if (!sameOrigin(request)) return refused();
  if (!configured() || !accountsOpen) return accountsClosed();
  const { action } = await params;
  try {
    const address = await clientAddress();
    // Counted before any password is hashed. Sign-ins are also counted per username, whatever address they come from.
    const allowed = (key: string, limit: number, minutes: number) => store().allow(key, { limit, windowMs: minutes * MINUTE });
    if (action === 'register') {
      if (!(await allowed(`register:${address}`, 20, 60))) return tooMany();
      const details = registrationSchema.safeParse(await readJson(request));
      return details.success ? withCookies(await accounts().register(details.data, request.headers)) : invalid(details.error);
    }
    if (action === 'sign-in') {
      if (!(await allowed(`sign-in:${address}`, 30, 10))) return tooMany();
      const details = credentialsSchema.safeParse(await readJson(request));
      if (!details.success) return invalid(details.error);
      if (!(await allowed(`sign-in-as:${details.data.username}`, 15, 10))) return tooMany();
      return withCookies(await accounts().signIn(details.data, request.headers));
    }
    if (action === 'sign-out') return withCookies(await accounts().signOut(request.headers));
    if (action === 'claim-admin') {
      const member = await currentMember(request.headers);
      if (!member) return json({ error: 'Sign in first.', code: 'signed-out' }, 401);
      if (!(await allowed(`claim:${address}`, 5, 15)) || !(await allowed(`claim:${member.id}`, 5, 15))) return tooMany();
      const submitted = adminKeySchema.safeParse(await readJson(request));
      const cookies = submitted.success ? await accounts().claimAdmin(submitted.data.key, request.headers) : null;
      return cookies ? withCookies(cookies) : json({ error: 'That key didn’t work. It may be wrong, already used, or switched off.', code: 'key-refused' }, 403);
    }
    return json({ error: 'Not found.' }, 404);
  } catch (error) {
    if (error instanceof AccountError) return json({ error: error.message, field: 'username', code: error.code }, error.code === 'taken' ? 409 : 401);
    // Logged by kind and class only, never the details: they could carry credentials.
    return failed(`account ${action}`, error, 'Your account request didn’t finish. Check whether you’re signed in, then try again.');
  }
}
