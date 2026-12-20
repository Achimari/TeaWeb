// Member accounts, on Better Auth: a username and a password, and sessions stored (and revocable) in PostgreSQL.
// Its HTTP router is deliberately not mounted. The app calls the few operations it needs from its own routes, so
// the site exposes nothing else of it. Member cookies are separate from the anonymous tea_guest cookie.
import { randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { betterAuth } from 'better-auth';
import { APIError, createAuthEndpoint, sessionMiddleware } from 'better-auth/api';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { setSessionCookie } from 'better-auth/cookies';
import { username } from 'better-auth/plugins/username';
import { z } from 'zod';
import type { PrismaClient } from '../../generated/prisma/client.ts';
import type { Credentials, Registration } from '../validation.ts';
import { createGraffitiStore } from './graffiti-store.ts';

const MESSAGES = { taken: 'That username is taken. Try another.', credentials: 'That username and password don’t match.' };
export class AccountError extends Error {
  readonly code: keyof typeof MESSAGES;
  constructor(code: keyof typeof MESSAGES) { super(MESSAGES[code]); this.code = code; }
}

// OWASP's scrypt setting N=2^14, r=8, p=5: 16 MiB a hash, which a 1 GiB server can afford. The parameters are
// stored with each hash, so they can be raised later without locking anyone out.
const derive = promisify(scrypt) as (password: string, salt: Buffer, length: number, options: object) => Promise<Buffer>;
const COST = { N: 16_384, r: 8, p: 5 };
const scryptOf = (password: string, salt: Buffer, { N, r, p }: typeof COST) => derive(password.normalize('NFKC'), salt, 32, { N, r, p, maxmem: 64 * 1024 * 1024 });
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `scrypt$${COST.N}$${COST.r}$${COST.p}$${salt.toString('base64url')}$${(await scryptOf(password, salt, COST)).toString('base64url')}`;
}
export async function verifyPassword(hash: string, password: string): Promise<boolean> {
  const [, N, r, p, salt, expected] = hash.split('$');
  const wanted = Buffer.from(expected, 'base64url'), got = await scryptOf(password, Buffer.from(salt, 'base64url'), { N: Number(N), r: Number(r), p: Number(p) });
  return wanted.length === got.length && timingSafeEqual(wanted, got);
}

const SESSION_SECONDS = 60 * 60 * 24 * 30; // signed out 30 days after signing in, however often they visit

export function createAccounts(db: PrismaClient, { secret, secure, adminKey }: { secret: string; secure: boolean; adminKey?: string }) {
  const graffiti = createGraffitiStore(db);
  const auth = betterAuth({
    appName: 'The Tea Party', secret, telemetry: { enabled: false }, logger: { disabled: true },
    database: prismaAdapter(db, { provider: 'postgresql', transaction: true }),
    emailAndPassword: { enabled: true, minPasswordLength: 10, maxPasswordLength: 128, password: { hash: hashPassword, verify: ({ hash, password }) => verifyPassword(hash, password) } },
    session: { expiresIn: SESSION_SECONDS, disableSessionRefresh: true, cookieCache: { enabled: false } },
    advanced: { useSecureCookies: secure, cookiePrefix: 'tea_member', ipAddress: { disableIpTracking: true }, defaultCookieAttributes: { httpOnly: true, sameSite: 'lax', path: '/' } },
    plugins: [
      username({ minUsernameLength: 3, maxUsernameLength: 20, displayUsername: false }),
      {
        id: 'tea-party',
        endpoints: {
          // New rights, new session: every session the account had is replaced by one fresh one on this device.
          claimAdmin: createAuthEndpoint('/claim-admin', { method: 'POST', use: [sessionMiddleware], body: z.object({ key: z.string() }) }, async (ctx) => {
            // The new session is written in the claim's own transaction (AUTH-01). Only signing its cookie happens
            // after the commit, and that touches nothing stored. If this answer is lost, the old cookie is dead and
            // signing in again shows the member as an admin.
            const { user } = ctx.context.session;
            const now = new Date();
            const session = { id: randomUUID(), token: randomBytes(24).toString('base64url'), expiresAt: new Date(now.getTime() + SESSION_SECONDS * 1000) };
            if (!(await graffiti.claimAdmin(user.id, ctx.body.key, adminKey, session))) return ctx.json({ claimed: false });
            await setSessionCookie(ctx, { session: { ...session, userId: user.id, createdAt: now, updatedAt: now, ipAddress: null, userAgent: null }, user });
            return ctx.json({ claimed: true });
          }),
        },
      },
    ],
  });
  const revoke = (headers: Headers) => auth.api.signOut({ headers, returnHeaders: true });

  return {
    // Who a request is from, checked against the database each time: expired or revoked sessions are nobody.
    async viewer(headers: Headers): Promise<{ id: string; username: string; name: string } | null> {
      const found = await auth.api.getSession({ headers });
      return found && { id: found.user.id, username: found.user.username!, name: found.user.name };
    },
    async register({ username, name, password }: Registration, headers: Headers): Promise<Headers> {
      try {
        // Better Auth keys accounts by email. This address is made up (.invalid never resolves), never shown or used.
        const result = await auth.api.signUpEmail({ body: { username, name, password, email: `${username.toLowerCase()}@members.invalid` }, headers: new Headers(), returnHeaders: true });
        await revoke(headers).catch(() => {});
        return result.headers;
      } catch (error) {
        if (await db.user.findUnique({ where: { username: username.toLowerCase() }, select: { id: true } })) throw new AccountError('taken');
        throw error;
      }
    },
    async signIn({ username, password }: Credentials, headers: Headers): Promise<Headers> {
      try {
        const result = await auth.api.signInUsername({ body: { username, password }, headers: new Headers(), returnHeaders: true });
        await revoke(headers).catch(() => {}); // the session this device had, if any, ends here
        return result.headers;
      } catch (error) {
        if (error instanceof APIError && Number(error.statusCode) < 500) throw new AccountError('credentials');
        throw error;
      }
    },
    async signOut(headers: Headers): Promise<Headers> { return (await revoke(headers)).headers; },
    // The new session's cookie, or null if the key was wrong, used or never configured.
    async claimAdmin(key: string, headers: Headers): Promise<Headers | null> {
      try {
        const result = await auth.api.claimAdmin({ body: { key }, headers, returnHeaders: true });
        return result.response.claimed ? result.headers : null;
      } catch (error) {
        if (error instanceof APIError && Number(error.statusCode) === 401) return null;
        throw error;
      }
    },
  };
}
export type Accounts = ReturnType<typeof createAccounts>;
