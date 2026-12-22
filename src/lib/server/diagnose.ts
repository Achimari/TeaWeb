// What failed, in words safe to log and to show: never a message, a query, a URL or a value (OPS-01).
//   config     — accounts are switched off by the server's settings (no DATABASE_URL, or BETTER_AUTH_SECRET under 32)
//   data       — the database could not be reached or its tables are not the ones this release needs
//   unexpected — anything else
import type { PrismaClient } from '../../generated/prisma/client.ts';

export type Failure = 'config' | 'data' | 'unexpected';
const DATA_NAME = /^(PrismaClient|DriverAdapterError)/;
// Prisma's P1xxx (connection) and P2021/P2022 (missing table/column), Node's socket errors, PostgreSQL's connection
// (08), shutdown (57P) and missing-object (3D000, 42P01, 42703) classes.
const DATA_CODE = /^(P1\d{3}|P202[12]|E[A-Z]{4,}|08|57P|3D000|42P01|42703)/;
export function classify(error: unknown): Failure {
  for (let e = error, depth = 0; e && typeof e === 'object' && depth < 4; e = (e as { cause?: unknown }).cause, depth++) {
    const { name, code } = e as { name?: unknown; code?: unknown };
    if ((typeof name === 'string' && DATA_NAME.test(name)) || (typeof code === 'string' && DATA_CODE.test(code))) return 'data';
  }
  return 'unexpected';
}
// One line in the server log for a failure: the route, its kind and the error's class name.
export const logFailure = (route: string, error: unknown) =>
  console.error(`[tea] ${route.slice(0, 40)} ${classify(error)} ${error instanceof Error ? error.name : typeof error}`);

// The read-only release check (GET /api/ready). Each part is checked separately so an operator can tell a working
// line beside a book whose migration never ran, and both from accounts switched off by configuration.
export type Readiness = { release: string; line: boolean; book: boolean; accounts: 'open' | Failure; bootstrap?: 'claimable' | 'off' };
export async function readiness(db: PrismaClient | null, { release, accountsOpen, bootstrap }: { release: string; accountsOpen: boolean; bootstrap?: () => Promise<boolean> }): Promise<Readiness> {
  const ok = async (...reads: (() => Promise<unknown>)[]) => { try { await Promise.all(reads.map((r) => r())); return true; } catch { return false; } };
  // Last five's tables too, so a release whose migration didn't run is not ready.
  const line = db ? await ok(() => db.queueEntry.findFirst({ select: { id: true } }), () => db.sharedTimer.findFirst({ select: { id: true } }),
    () => db.timerRun.findFirst({ select: { version: true } }), () => db.timerRunJoin.findFirst({ select: { id: true } })) : false;
  // Every table a member's visit reads or writes: the book, the pot, the accounts and their sessions, the admin claim.
  const book = db ? await ok(() => db.artwork.findFirst({ select: { id: true, deletedAt: true } }), () => db.placement.findFirst({ select: { slot: true } }), () => db.user.findFirst({ select: { id: true, role: true } }),
    () => db.session.findFirst({ select: { id: true } }), () => db.account.findFirst({ select: { id: true } }), () => db.adminClaim.findFirst({ select: { keyDigest: true } })) : false;
  const result: Readiness = { release, line, book, accounts: !accountsOpen ? 'config' : book ? 'open' : 'data' };
  if (bootstrap) result.bootstrap = (await bootstrap().catch(() => false)) ? 'claimable' : 'off';
  return result;
}
