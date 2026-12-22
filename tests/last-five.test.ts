// Last five: the most recent people who joined the line while the last finished timer ran. Its own database, so
// "before any timer has finished" means exactly that.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { testDatabase } from './helpers/database.ts';
import { TimerForbiddenError, createTeaStore } from '../src/lib/server/store.ts';

const key = (n: number) => n.toString(16).padStart(64, '0');
let db: Awaited<ReturnType<typeof testDatabase>>, admin: string;
before(async () => {
  db = await testDatabase();
  admin = randomUUID();
  await db.client().user.create({ data: { id: admin, name: 'Host', username: 'host_admin', email: 'host_admin@members.invalid', role: 'admin' } });
});
after(async () => { await db.drop(); });

function storeAt(iso: string) {
  const clock = { now: new Date(iso) };
  const store = createTeaStore(db.client(), { timeZone: 'Europe/Riga', capacity: 500, now: () => clock.now });
  return { store, at: (next: string) => { clock.now = new Date(next); } };
}
const names = (result: { entries: { name: string }[] }) => result.entries.map((e) => e.name);

test('before any timer has finished there is no result, and the answer says so', async () => {
  const { store } = storeAt('2026-12-01T08:00:00Z');
  assert.deepEqual(await store.lastFive(), { run: null, entries: [] });
});

test('A to G join while the timer runs: G, F, E, D, C once it reaches its deadline, and not before', async () => {
  const { store, at } = storeAt('2026-12-02T08:00:00Z');
  await store.join(key(1), 'Early'); // in the line before the timer: not part of the run
  const { timer } = await store.startTimer(admin, 'Oolong', 180_000);
  for (const [i, name] of ['Aa', 'Bb', 'Cc', 'Dd', 'Ee', 'Ff', 'Gg'].entries()) { at(`2026-12-02T08:0${i < 3 ? 0 : 1}:${String(10 + i * 5)}Z`); await store.join(key(10 + i), name); }
  await store.join(key(16), 'Gg again'); // a duplicate join adds nothing
  assert.deepEqual(await store.lastFive(), { run: null, entries: [] }, 'the running timer has no result yet');
  at('2026-12-02T08:03:00Z');
  const result = await store.lastFive();
  assert.deepEqual(names(result), ['Gg', 'Ff', 'Ee', 'Dd', 'Cc']);
  assert.deepEqual(result.run, { version: timer.version, label: 'Oolong', startedAt: '2026-12-02T08:00:00.000Z', deadline: '2026-12-02T08:03:00.000Z' });
  assert.deepEqual(Object.keys(result.entries[0]).sort(), ['joinedAt', 'name'], 'names and times only: no guest keys');
});

test('the next run leaves the previous result visible until it finishes; a cancelled run never replaces it', async () => {
  const { store, at } = storeAt('2026-12-03T08:00:00Z');
  const before = names(await store.lastFive());
  const running = (await store.startTimer(admin, 'Green', 120_000)).timer;
  at('2026-12-03T08:00:30Z'); await store.join(key(30), 'Cancelled');
  assert.deepEqual(names(await store.lastFive()), before, 'still the last finished run while this one runs');
  await store.stopTimer(running.version);
  at('2026-12-03T08:05:00Z');
  assert.deepEqual(names(await store.lastFive()), before, 'stopped before its deadline: the previous result stays');
});

test('a finished run with nobody joining is an honest empty list for that run; clearing it keeps it', async () => {
  const { store, at } = storeAt('2026-12-04T08:00:00Z');
  const { timer } = await store.startTimer(admin, 'Black', 60_000);
  at('2026-12-04T08:01:00Z');
  const empty = await store.lastFive();
  assert.equal(empty.run?.version, timer.version); assert.deepEqual(empty.entries, []);
  await store.stopTimer(timer.version); // "Clear the timer" on Ready
  assert.equal((await store.lastFive()).run?.version, timer.version);
});

test('fewer than five, a join exactly at the deadline (not counted) and one exactly at the start (counted)', async () => {
  const { store, at } = storeAt('2026-12-05T08:00:00Z');
  await store.startTimer(admin, 'Herbal', 60_000);
  await store.join(key(50), 'At the start');
  at('2026-12-05T08:00:20Z'); await store.join(key(51), 'Middle');
  at('2026-12-05T08:01:00Z'); await store.join(key(52), 'At the deadline');
  assert.deepEqual(names(await store.lastFive()), ['Middle', 'At the start']);
});

test('concurrent joins and identical join times give five distinct people in a deterministic order', async () => {
  const { store, at } = storeAt('2026-12-06T08:00:00Z');
  await store.startTimer(admin, 'Green', 60_000);
  at('2026-12-06T08:00:10Z'); // every join at the same instant
  await Promise.all(Array.from({ length: 8 }, (_, i) => store.join(key(60 + i), `P${i}`)));
  await Promise.all([store.join(key(60), 'P0'), store.join(key(60), 'P0')]); // double taps
  at('2026-12-06T08:01:00Z');
  const first = await store.lastFive(), again = await store.lastFive();
  assert.equal(first.entries.length, 5); assert.equal(new Set(names(first)).size, 5);
  assert.deepEqual(names(first), names(again));
});

test('a run across Riga midnight keeps one result through the rollover and a server restart', async () => {
  const { store, at } = storeAt('2026-12-07T21:58:00Z'); // 23:58 in Riga (UTC+2)
  await store.startTimer(admin, 'Oolong', 300_000);
  at('2026-12-07T21:59:00Z'); await store.join(key(70), 'Before midnight');
  at('2026-12-07T22:01:00Z'); await store.join(key(71), 'After midnight'); // the new day: rollover clears the line
  await store.join(key(70), 'Before midnight'); // the same guest joins the new day's line: still one person
  at('2026-12-07T22:03:00Z');
  const restarted = createTeaStore(db.client(), { timeZone: 'Europe/Riga', capacity: 500, now: () => new Date('2026-12-07T22:04:00Z') });
  await restarted.rollover();
  assert.deepEqual(names(await restarted.lastFive()), ['After midnight', 'Before midnight']);
});

test('only an admin can start the timer; a revoked admin can no longer', async () => {
  const { store } = storeAt('2026-12-08T08:00:00Z');
  const member = randomUUID(), revoked = randomUUID(), prisma = db.client();
  await prisma.user.create({ data: { id: member, name: 'Mia', username: 'mia_member', email: 'mia_member@members.invalid' } });
  await prisma.user.create({ data: { id: revoked, name: 'Rex', username: 'rex_revoked', email: 'rex_revoked@members.invalid', role: 'admin' } });
  await prisma.user.update({ where: { id: revoked }, data: { role: 'member' } });
  for (const who of [null, member, revoked, randomUUID()]) await assert.rejects(store.startTimer(who, 'Green', 60_000), TimerForbiddenError);
  assert.notEqual((await store.timer()).status, 'running');
});

test('two admins starting at once: exactly one timer, and both get it back', async () => {
  const { store } = storeAt('2026-12-09T08:00:00Z');
  const second = randomUUID();
  await db.client().user.create({ data: { id: second, name: 'Two', username: 'second_admin', email: 'second_admin@members.invalid', role: 'admin' } });
  const other = createTeaStore(db.client(), { timeZone: 'Europe/Riga', capacity: 500, now: () => new Date('2026-12-09T08:00:00Z') });
  const results = await Promise.all([store.startTimer(admin, 'Green', 60_000), other.startTimer(second, 'Black', 120_000)]);
  assert.equal(results.filter((r) => r.started).length, 1);
  assert.equal(results[0].timer.version, results[1].timer.version);
  assert.equal(await db.client().timerRun.count({ where: { version: results[0].timer.version } }), 1);
});
