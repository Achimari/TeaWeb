// A throwaway PostgreSQL database for one test file: created on the server named by TEST_DATABASE_URL,
// migrated with the same SQL Prisma Migrate applies (prisma/migrations), and dropped afterwards.
// Local: `npm run db:up` starts a PostgreSQL container; TEST_DATABASE_URL lives in .env. CI uses a service container.
import { readdirSync, readFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import pg from 'pg';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../../src/generated/prisma/client.ts';

const server = process.env.TEST_DATABASE_URL;
export const throwawayName = (kind: 'test' | 'e2e') => `tea_${kind}_${randomBytes(6).toString('hex')}`;
// The address of a throwaway database. Anything not named like one is refused, so a test can never clear the app's.
export function throwawayUrl(name: string | undefined, on = server) {
  if (!on) throw new Error('TEST_DATABASE_URL is not set. Start PostgreSQL with `npm run db:up` (see README, "Checks").');
  if (!name || !/^tea_(test|e2e)_[0-9a-f]{12}$/.test(name)) throw new Error(`"${name}" is not a throwaway test database.`);
  const url = new URL(on); url.pathname = `/${name}`;
  return url.toString();
}

// `upTo` stops at that migration, so a test can fill an older database and then apply the rest with migrate().
export async function testDatabase({ upTo = '', name = throwawayName('test') } = {}) {
  const connectionString = throwawayUrl(name);
  const admin = new pg.Client({ connectionString: server });
  await admin.connect();
  await admin.query(`CREATE DATABASE ${name}`);
  await admin.end();

  const migrations = new URL('../../prisma/migrations/', import.meta.url);
  const dirs = readdirSync(migrations).filter((d) => /^\d+_/.test(d)).sort();
  const apply = async (names: string[]) => {
    const setup = new pg.Client({ connectionString });
    await setup.connect();
    for (const dir of names) await setup.query(readFileSync(new URL(`${dir}/migration.sql`, migrations), 'utf8'));
    await setup.end();
  };
  const first = upTo ? dirs.filter((d) => d.split('_')[0] <= upTo) : dirs;
  await apply(first);

  const clients: PrismaClient[] = [];
  return {
    connectionString,
    migrate: () => apply(dirs.filter((d) => !first.includes(d))),
    // Each call is a separate client with its own connection pool, like a separate server process.
    client() { const c = new PrismaClient({ adapter: new PrismaPg({ connectionString, max: 10 }) }); clients.push(c); return c; },
    async drop() {
      await Promise.all(clients.map((c) => c.$disconnect()));
      const end = new pg.Client({ connectionString: server });
      await end.connect();
      await end.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
      await end.end();
    },
  };
}
