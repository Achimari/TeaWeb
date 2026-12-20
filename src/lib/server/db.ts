// Server-only: the PostgreSQL connection (DATABASE_URL), one Prisma client per server process, and the store.
// Nothing here reaches the browser bundle; credentials live only in the server's environment.
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@/generated/prisma/client';
import { BUSINESS_TIMEZONE } from '@/lib/day';
import { createAccounts, type Accounts } from './accounts';
import { createGraffitiStore, type GraffitiStore } from './graffiti-store';
import { createTeaStore, type TeaStore } from './store';

export const databaseUrl = process.env.DATABASE_URL;
export const timeZone = BUSINESS_TIMEZONE;
const capacity = Number(process.env.LINE_CAPACITY) > 0 ? Math.floor(Number(process.env.LINE_CAPACITY)) : 500;

// Next.js bundles this module more than once (the page, the API routes, instrumentation), and again on every hot
// reload. The connection pool is shared by all of them; the stores are not, because a store must throw the same
// error classes that its own bundle checks for with instanceof.
const shared = globalThis as unknown as { teaPrisma?: PrismaClient };
let teaStore: TeaStore | undefined, graffitiStore: GraffitiStore | undefined, memberAccounts: Accounts | undefined;
function prisma(): PrismaClient {
  if (!databaseUrl) throw new Error('DATABASE_URL is not set');
  return (shared.teaPrisma ??= new PrismaClient({ adapter: new PrismaPg({ connectionString: databaseUrl, max: 5 }) }));
}
export const prismaOrNull = () => (databaseUrl ? prisma() : null);
export const store = () => (teaStore ??= createTeaStore(prisma(), { timeZone, capacity }));
export const graffiti = () => (graffitiStore ??= createGraffitiStore(prisma()));

// Accounts need a signing secret. Without one the site still runs, as a book nobody can sign in to: a guessable
// default would let anyone forge a member.
const secret = process.env.BETTER_AUTH_SECRET ?? '';
export const adminKey = process.env.ADMIN_BOOTSTRAP_KEY;
export const accountsOpen = Boolean(databaseUrl) && secret.length >= 32;
export function accounts(): Accounts {
  if (!accountsOpen) throw new Error('BETTER_AUTH_SECRET is not set (at least 32 characters)');
  return (memberAccounts ??= createAccounts(prisma(), { secret, secure: process.env.NODE_ENV === 'production', adminKey }));
}
