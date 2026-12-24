// Server-only helpers shared by the API routes: JSON responses, the full state a page needs, and limits.
import { NextResponse } from 'next/server';
import { allowRequest } from '@/lib/guest';
import { type BookState, type Session, type Viewer } from '@/lib/graffiti';
import { sameOrigin } from '@/lib/request-security';
import type { TeaState } from '@/lib/tea';
import { clientAddress, legacyGuestKey } from './guest';
import { accounts, accountsOpen, adminKey, databaseUrl, graffiti, store, timeZone } from './db';
import { GraffitiError } from './graffiti-store';
import { memberKey } from './store';
import { classify, logFailure } from './diagnose';

export const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
export const unavailable = () => json({ error: 'The line and the timer are unavailable right now. Try again in a little while.' }, 503);
export const configured = () => Boolean(databaseUrl);

// Everything the page shows, for one visitor. Never includes guest keys, member ids or anything of a session.
export async function teaState(key: string | null): Promise<TeaState> {
  const [line, timer] = await Promise.all([store().snapshot(key), store().timer()]);
  return { line, timer, serverNow: new Date().toISOString(), timeZone };
}
// Whose place in line is "mine": a signed-in member's own, from the verified session. Signed out, only a place this
// browser took anonymously before joining needed an account; a member never inherits one.
export async function ownerKey(headers: Headers): Promise<string | null> {
  const member = await currentMember(headers);
  return member ? memberKey(member.id) : legacyGuestKey();
}

// Reads are cheap and limited per server process. Writes are limited in the database, shared by every process.
const reads = new Map<string, number[]>();
export async function allowRead(): Promise<boolean> {
  return allowRequest(reads, await clientAddress(), Date.now(), { limit: 240, windowMs: 60_000 });
}
export async function allowWrite(kind: 'line' | 'timer'): Promise<boolean> {
  return store().allow(`${kind}:${await clientAddress()}`, kind === 'line' ? { limit: 20, windowMs: 10 * 60_000 } : { limit: 30, windowMs: 10 * 60_000 });
}
export const tooMany = () => json({ error: 'Too many requests. Try again in a few minutes.', code: 'rate-limited' }, 429);

// Request bodies here are a name or a tea: a few dozen bytes. Anything past 4 KB is refused unread.
export async function readJson(request: Request, limit = 4_096): Promise<unknown> {
  if (Number(request.headers.get('content-length')) > limit || !request.body) return null;
  const reader = request.body.getReader(), chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) { await reader.cancel(); return null; }
    chunks.push(value);
  }
  try { return JSON.parse(new TextDecoder().decode(Buffer.concat(chunks))); } catch { return null; }
}

// ---- Members and the graffiti book ---------------------------------------------------------------------
export const refused = () => json({ error: 'This request did not come from the page.', code: 'origin' }, 403);
export const accountsClosed = () => json({ error: 'Accounts are switched off on this site right now. You can still browse and draw.', code: 'accounts-off' }, 503);
export const signedOut = (error = 'Sign in first.') => json({ error, code: 'signed-out' }, 401);

// The member a request is from, or null. Failing to look one up is an error, never a guest with rights.
export const currentMember = async (headers: Headers) => (accountsOpen ? accounts().viewer(headers) : null);

// Who is looking, as the page may know them: never an id, an address or anything of the session itself.
const viewerOf = async (member: Awaited<ReturnType<typeof currentMember>>): Promise<Viewer | null> => {
  if (!member) return null;
  const admin = await graffiti().isAdmin(member.id);
  return { username: member.username, name: member.name, admin, canClaim: !admin && await graffiti().claimable(adminKey) };
};
export const sessionState = async (headers: Headers): Promise<Session> => ({ accounts: accountsOpen, viewer: await viewerOf(await currentMember(headers)) });
// The book from its newest page (or after a cursor), plus who is looking.
export async function bookState(headers: Headers, page: { before?: number; limit: number }): Promise<BookState> {
  const member = await currentMember(headers);
  return { ...await graffiti().book(member?.id ?? null, page), accounts: accountsOpen, viewer: await viewerOf(member) };
}
export const BOOK_PAGE = 40;
// The first frame's book. Without a database nobody can say which stickers still exist (an admin may have deleted
// some), so it is an empty book that says it can't be reached, and the page asks again.
export async function firstBook(headers: Headers): Promise<BookState> {
  if (configured()) try { return await bookState(headers, { limit: BOOK_PAGE }); } catch (error) { logFailure('book', error); }
  return { entries: [], total: 0, next: null, placements: [], viewer: null, accounts: false, unavailable: true };
}

// Every change to the book goes through here: from this site's page, by a signed-in member, within their limits.
export async function memberWrite(request: Request, name: string, run: (memberId: string) => Promise<Response>): Promise<Response> {
  if (!sameOrigin(request)) return refused();
  if (!configured()) return unavailableBook();
  if (!accountsOpen) return accountsClosed();
  try {
    const member = await currentMember(request.headers);
    if (!member) return signedOut();
    if (!(await store().allow(`art:${member.id}`, { limit: 60, windowMs: 10 * 60_000 }))) return tooMany();
    return await run(member.id);
  } catch (error) {
    if (error instanceof GraffitiError) return json({ error: error.message, code: error.code }, { forbidden: 403, missing: 404, full: 409, conflict: 409 }[error.code]);
    return failed(name, error);
  }
}
export const unavailableBook = () => json({ error: 'The book can’t be reached right now. Try again in a little while.', code: 'data' }, 503);
// A failure the route did not expect: logged by kind and class only, answered with a stable code (OPS-01).
export function failed(route: string, error: unknown, unexpected = 'Something went wrong. Try again.') {
  logFailure(route, error);
  return classify(error) === 'data' ? unavailableBook() : json({ error: unexpected, code: 'unexpected' }, 500);
}
