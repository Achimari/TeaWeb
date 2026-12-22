// OPS-01/02: failures are told apart (configuration, data, anything else) and the release check sees each layer.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.ts';
import { classify, readiness } from '../src/lib/server/diagnose.ts';
import { testDatabase } from './helpers/database.ts';

let current: Awaited<ReturnType<typeof testDatabase>>, old: Awaited<ReturnType<typeof testDatabase>>, previous: Awaited<ReturnType<typeof testDatabase>>;
before(async () => { [current, old, previous] = await Promise.all([testDatabase(), testDatabase({ upTo: '20261021190003' }), testDatabase({ upTo: '20261216210000' })]); });
after(async () => { await Promise.all([current.drop(), old.drop(), previous.drop()]); });
const release = 'abc123';

test('a current database with accounts configured is ready on every layer', async () => {
  assert.deepEqual(await readiness(current.client(), { release, accountsOpen: true }), { release, line: true, book: true, accounts: 'open' });
});

test('accounts switched off by configuration read as config, while the line and book stay healthy', async () => {
  assert.deepEqual(await readiness(current.client(), { release, accountsOpen: false }), { release, line: true, book: true, accounts: 'config' });
});

test('a database still on the line-and-timer migration: nothing is ready (joins and starts now record Last five)', async () => {
  const db = old.client();
  assert.deepEqual(await readiness(db, { release, accountsOpen: true }), { release, line: false, book: false, accounts: 'data' });
  const error = await db.artwork.findFirst().then(() => null, (e: unknown) => e);
  assert.equal(classify(error), 'data', 'a missing table is a data failure');
});

test('a database one migration behind (no Last five tables, no deleted stickers) is not ready either', async () => {
  assert.deepEqual(await readiness(previous.client(), { release, accountsOpen: true }), { release, line: false, book: false, accounts: 'data' });
});

test('an unreachable database is a data failure on every layer; anything else is unexpected', async () => {
  const gone = new PrismaClient({ adapter: new PrismaPg({ connectionString: 'postgresql://tea:tea@127.0.0.1:1/none', connectionTimeoutMillis: 2000 }) });
  assert.deepEqual(await readiness(gone, { release, accountsOpen: true }), { release, line: false, book: false, accounts: 'data' });
  assert.equal(classify(await gone.user.findFirst().then(() => null, (e: unknown) => e)), 'data');
  await gone.$disconnect();
  assert.equal(classify(new TypeError('boom')), 'unexpected');
  assert.equal(classify(undefined), 'unexpected');
});

test('the optional bootstrap check reports only claimable or off', async () => {
  const db = current.client();
  assert.equal((await readiness(db, { release, accountsOpen: true, bootstrap: async () => true })).bootstrap, 'claimable');
  assert.equal((await readiness(db, { release, accountsOpen: true, bootstrap: async () => { throw new Error('x'); } })).bootstrap, 'off');
  assert.equal('bootstrap' in (await readiness(db, { release, accountsOpen: true })), false, 'absent unless asked for');
});
