// Joining the line needs an account: a member's place is keyed by their account, enforced by the database, and the
// places left from anonymous joining stay readable. Against a real PostgreSQL, each test on its own business day.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { testDatabase } from './helpers/database.ts';
import { createTeaStore, memberKey } from '../src/lib/server/store.ts';

let db: Awaited<ReturnType<typeof testDatabase>>;
const ADMIN = randomUUID(), ADA = randomUUID(), BEN = randomUUID();
const legacy = (n: number) => n.toString(16).padStart(64, '0'); // an anonymous cookie hash from before
before(async () => {
  db = await testDatabase();
  await db.client().user.createMany({ data: [
    { id: ADMIN, name: 'Host', username: 'm_host', email: 'm_host@members.invalid', role: 'admin' },
    { id: ADA, name: 'Ada', username: 'm_ada', email: 'm_ada@members.invalid' },
    { id: BEN, name: 'Ben', username: 'm_ben', email: 'm_ben@members.invalid' },
  ] });
});
after(async () => { await db.drop(); });

function storeAt(iso: string, capacity = 500) {
  const clock = { now: new Date(iso) };
  return { store: createTeaStore(db.client(), { timeZone: 'Europe/Riga', capacity, now: () => clock.now }), at: (next: string) => { clock.now = new Date(next); } };
}

test('a member key is fixed per account, distinct between accounts and never a raw id', () => {
  assert.equal(memberKey(ADA), memberKey(ADA));
  assert.notEqual(memberKey(ADA), memberKey(BEN));
  assert.match(memberKey(ADA), /^[0-9a-f]{64}$/);
  assert.ok(!memberKey(ADA).includes(ADA));
});

test('one account on two devices joining at once holds one place, and sees it from both', async () => {
  const { store } = storeAt('2026-12-10T08:00:00Z');
  const other = createTeaStore(db.client(), { timeZone: 'Europe/Riga', capacity: 500, now: () => new Date('2026-12-10T08:00:00Z') });
  await Promise.all([store.joinMember(ADA, 'Ada'), other.joinMember(ADA, 'Ada'), store.joinMember(ADA, 'Ada')]);
  const phone = await store.snapshot(memberKey(ADA)), laptop = await other.snapshot(memberKey(ADA));
  assert.equal(phone.total, 1); assert.equal(phone.me, 1); assert.equal(laptop.me, 1);
});

test('two accounts in one browser own their places independently, and each leaves only their own', async () => {
  const { store } = storeAt('2026-12-11T08:00:00Z');
  await store.joinMember(ADA, 'Ada'); await store.joinMember(BEN, 'Ben');
  assert.deepEqual((await store.snapshot(memberKey(ADA))).entries.map((e) => e.mine), [true, false]);
  assert.deepEqual((await store.snapshot(memberKey(BEN))).entries.map((e) => e.mine), [false, true]);
  const left = await store.leave(memberKey(BEN));
  assert.deepEqual(left.entries.map((e) => e.name), ['Ada']); assert.equal(left.me, null);
  assert.equal((await store.snapshot(memberKey(ADA))).me, 1);
});

test('the database itself allows one place per member per day, and ties the place to the account', async () => {
  const { store } = storeAt('2026-12-12T08:00:00Z');
  await store.joinMember(ADA, 'Ada');
  const day = new Date('2026-12-12T00:00:00Z');
  // Another key for the same member, or a member id under someone else's key, is refused by the database.
  await assert.rejects(db.client().queueEntry.create({ data: { guestKey: legacy(1), memberId: ADA, displayName: 'Ada', businessDate: day } }));
  await assert.rejects(db.client().queueEntry.create({ data: { guestKey: memberKey(BEN), memberId: ADA, displayName: 'Ada', businessDate: day } }));
  assert.equal((await store.snapshot(null)).total, 1);
});

test('legacy anonymous places stay readable beside member places, and nobody who signs in inherits one', async () => {
  const { store, at } = storeAt('2026-12-13T08:00:00Z');
  await store.join(legacy(7), 'Old guest'); // a place taken before joining needed an account
  at('2026-12-13T08:01:00Z'); await store.joinMember(BEN, 'Ben');
  const ben = await store.snapshot(memberKey(BEN));
  assert.deepEqual(ben.entries.map((e) => [e.name, e.mine]), [['Old guest', false], ['Ben', true]]);
  assert.equal((await store.leave(legacy(7))).total, 1, 'the old cookie can still clear its own place');
  at('2026-12-13T22:00:01Z'); // midnight in Riga: the rollover archives both kinds alike
  assert.deepEqual((await store.archive()).entries.map((e) => e.name), ['Ben']);
});

test('the line is still capped for members', async () => {
  const { store } = storeAt('2026-12-14T08:00:00Z', 1);
  await store.joinMember(ADA, 'Ada');
  await assert.rejects(store.joinMember(BEN, 'Ben'), /full/);
});

test('Last five counts a member once per run, across midnight and from two devices', async () => {
  const { store, at } = storeAt('2026-12-15T21:58:00Z'); // 23:58 in Riga
  const other = createTeaStore(db.client(), { timeZone: 'Europe/Riga', capacity: 500, now: () => new Date('2026-12-15T21:59:00Z') });
  await store.startTimer(ADMIN, 'Oolong', 300_000);
  at('2026-12-15T21:59:00Z'); await Promise.all([store.joinMember(ADA, 'Ada'), other.joinMember(ADA, 'Ada')]);
  at('2026-12-15T22:01:00Z'); await store.joinMember(BEN, 'Ben'); await store.joinMember(ADA, 'Ada'); // the new day's line
  at('2026-12-15T22:04:00Z');
  assert.deepEqual((await store.lastFive()).entries.map((e) => e.name), ['Ben', 'Ada']);
});
