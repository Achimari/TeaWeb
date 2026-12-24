// The graffiti book, placements, moderation and the first admin, against a real PostgreSQL.
import test, { after, before, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import pg from 'pg';
import { testDatabase } from './helpers/database.ts';
import { GraffitiError, createGraffitiStore, type GraffitiStore } from '../src/lib/server/graffiti-store.ts';
import { COMMUNITY_SLOTS, ORIGINALS, type Art } from '../src/lib/graffiti.ts';

const art: Art = { v: 1, strokes: [{ ink: 1, nib: 1, points: [0.1, 0.2, 0.5, 0.9, 0.8, 0.5] }] };
const KEY = 'k'.repeat(43);
let db: Awaited<ReturnType<typeof testDatabase>>, prisma: ReturnType<typeof db.client>, store: GraffitiStore, other: GraffitiStore;
before(async () => { db = await testDatabase(); prisma = db.client(); store = createGraffitiStore(prisma); other = createGraffitiStore(db.client()); });
after(async () => { await db.drop(); });
beforeEach(async () => {
  await prisma.placement.deleteMany(); await prisma.artwork.deleteMany({ where: { kind: 'community' } });
  await prisma.artwork.updateMany({ data: { hiddenAt: null, deletedAt: null } }); await prisma.adminClaim.deleteMany();
});

async function member(role: 'member' | 'admin' = 'member') {
  const id = randomUUID(), username = `u${id.slice(0, 12).replaceAll('-', '')}`;
  await prisma.user.create({ data: { id, name: 'Mia', username, email: `${username}@members.invalid`, role } });
  return id;
}
const draw = (author: string, title = 'Mark', key = randomUUID()) => store.publish(author, { key, title, art });
const refuses = (promise: Promise<unknown>, code: string) => assert.rejects(promise, (e) => e instanceof GraffitiError && e.code === code);
const ids = async (viewer: string | null = null) => (await store.book(viewer, { limit: 100 })).entries.map((e) => e.id);

test('a fresh database has the twenty originals in the book and a bare pot', async () => {
  const book = await store.book(null, { limit: 100 });
  assert.deepEqual(book.entries.map((e) => [e.id, e.title]), ORIGINALS.map((o) => [o.id, o.title]));
  assert.equal(book.total, 20); assert.equal(book.next, null); assert.deepEqual(book.placements, []);
});

test('delivering the originals again changes nothing', async () => {
  const dir = readdirSync('prisma/migrations').find((d) => d.endsWith('_graffiti'))!;
  const insert = readFileSync(`prisma/migrations/${dir}/migration.sql`, 'utf8').match(/INSERT INTO "artworks"[\s\S]*?;/)![0];
  await store.setHidden(await member('admin'), ORIGINALS[0].id, true);
  await prisma.$executeRawUnsafe(insert);
  const book = await store.book(null, { limit: 100 });
  assert.equal(book.total, 19, 'a hidden original stays hidden');
});

test('the book is newest first, and its cursor neither repeats nor skips while others publish', async () => {
  const author = await member();
  const a = await draw(author, 'One'), b = await draw(author, 'Two');
  const first = await store.book(null, { limit: 3 });
  assert.deepEqual(first.entries.map((e) => e.id), [b.id, a.id, ORIGINALS[0].id]);
  await draw(author, 'Three');
  const second = await store.book(null, { limit: 100, before: first.next! });
  assert.deepEqual(second.entries.map((e) => e.id), ORIGINALS.slice(1).map((o) => o.id));
});

test('public entries carry no account details, keys or stroke data', async () => {
  const author = await member();
  await draw(author);
  const book = await store.book(null, { limit: 1 });
  assert.deepEqual(Object.keys(book.entries[0]).sort(), ['author', 'hidden', 'id', 'original', 'seq', 'slot', 'title']);
  assert.equal(JSON.stringify(book).includes(author), false);
});

test('publishing again with the same key returns the first entry, even when both race', async () => {
  const author = await member(), key = randomUUID();
  const all = await Promise.all([store, other, store, other].map((s) => s.publish(author, { key, title: 'Once', art })));
  assert.equal(new Set(all.map((e) => e.id)).size, 1);
  assert.equal((await ids()).length, 21);
  await refuses(store.publish(author, { key, title: 'Changed', art }), 'conflict');
  const stranger = await store.publish(await member(), { key, title: 'Once', art });
  assert.notEqual(stranger.id, all[0].id, 'a key belongs to its author');
});

test('an original takes its own curated place; placing it twice is the same placement', async () => {
  const user = await member(), id = ORIGINALS[3].id;
  assert.deepEqual(await store.place(user, id), { id, slot: id });
  assert.deepEqual(await other.place(await member(), id), { id, slot: id });
  assert.deepEqual((await store.book(null, { limit: 1 })).placements, [{ id, slot: id }]);
});

test('simultaneous placements each get a different spot; when the pot is full the drawing stays in the book', async () => {
  const author = await member();
  const marks = await Promise.all(Array.from({ length: COMMUNITY_SLOTS.length + 2 }, (_, i) => draw(author, `Mark ${i}`)));
  const results = await Promise.allSettled(marks.map((m, i) => (i % 2 ? store : other).place(author, m.id)));
  const placed = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value.slot] : []));
  assert.deepEqual([...placed].sort(), [...COMMUNITY_SLOTS].sort());
  assert.ok(results.every((r) => r.status === 'fulfilled' || (r.reason as GraffitiError).code === 'full'));
  assert.equal((await ids()).length, 20 + marks.length);
  assert.equal((await store.place(author, ORIGINALS[0].id)).slot, ORIGINALS[0].id, 'originals keep their own room');
  const admin = await member('admin'), freed = (await store.book(null, { limit: 1 })).placements.find((p) => p.slot === 'c3')!;
  await store.unplace(admin, freed.id);
  const waiting = marks[results.findIndex((r) => r.status === 'rejected')];
  assert.equal((await store.place(author, waiting.id)).slot, 'c3');
});

test('the same drawing placed from two devices at once has one spot', async () => {
  const author = await member(), mark = await draw(author);
  const spots = await Promise.all([store.place(author, mark.id), other.place(author, mark.id), store.place(author, mark.id)]);
  assert.equal(new Set(spots.map((s) => s.slot)).size, 1);
  assert.equal(await prisma.placement.count(), 1);
});

test('hiding removes a mark from public reads and from the pot; restoring brings back the book entry only', async () => {
  const author = await member(), admin = await member('admin'), mark = await draw(author);
  await store.place(author, mark.id);
  await store.setHidden(admin, mark.id, true);
  assert.equal((await ids()).includes(mark.id), false);
  assert.equal((await ids(author)).includes(mark.id), false);
  assert.deepEqual(await store.ink(null, [mark.id]), {});
  assert.deepEqual((await store.book(null, { limit: 1 })).placements, []);
  await refuses(store.place(author, mark.id), 'missing');
  const asAdmin = (await store.book(admin, { limit: 100 })).entries.find((e) => e.id === mark.id);
  assert.equal(asAdmin?.hidden, true);
  assert.deepEqual((await store.ink(admin, [mark.id]))[mark.id], art);
  await store.setHidden(admin, mark.id, false);
  const back = (await store.book(null, { limit: 100 })).entries.find((e) => e.id === mark.id);
  assert.equal(back?.slot, null); assert.equal(back?.hidden, false);
});

test('hiding while someone places never leaves a hidden mark on the pot', async () => {
  const author = await member(), admin = await member('admin');
  for (let i = 0; i < 6; i++) {
    const mark = await draw(author);
    await Promise.allSettled([store.place(author, mark.id), other.setHidden(admin, mark.id, true)]);
    assert.equal(await prisma.placement.count({ where: { artworkId: mark.id } }), 0);
  }
});

test('members and strangers cannot moderate; a revoked admin loses it at once', async () => {
  const user = await member(), admin = await member('admin'), mark = await draw(user);
  await store.place(user, mark.id);
  for (const actor of [user, randomUUID()]) {
    await refuses(store.unplace(actor, mark.id), 'forbidden');
    await refuses(store.setHidden(actor, mark.id, true), 'forbidden');
  }
  await prisma.user.update({ where: { id: admin }, data: { role: 'member' } });
  await refuses(store.setHidden(admin, mark.id, true), 'forbidden');
});

// ---- Permanent deletion ---------------------------------------------------------------------------------
test('deleting a placed drawing removes it from the book, the ink and the pot for everyone, and frees its place', async () => {
  const author = await member(), admin = await member('admin'), mark = await draw(author, 'Gone'), kept = await draw(author, 'Kept');
  const { slot } = await store.place(author, mark.id);
  await store.remove(admin, mark.id);
  for (const viewer of [null, author, admin]) assert.equal((await ids(viewer)).includes(mark.id), false);
  assert.deepEqual(await store.ink(admin, [mark.id]), {});
  assert.deepEqual((await store.book(null, { limit: 100 })).placements, []);
  assert.equal((await store.book(null, { limit: 100 })).total, 21, 'the other drawing and the originals stay');
  assert.equal((await store.place(author, kept.id)).slot, slot, 'the freed place is used again');
  assert.equal((await prisma.artwork.findUnique({ where: { id: mark.id }, select: { art: true } }))?.art, null, 'the strokes are erased');
  await refuses(store.place(author, mark.id), 'missing');
  await refuses(store.setHidden(admin, mark.id, false), 'missing');
});

test('deleting an unplaced original survives delivering the originals again; a retry is safe', async () => {
  const admin = await member('admin'), id = ORIGINALS[5].id;
  await store.remove(admin, id);
  await store.remove(admin, id); // a retry after a lost answer
  const dir = readdirSync('prisma/migrations').find((d) => d.endsWith('_graffiti'))!;
  await prisma.$executeRawUnsafe(readFileSync(`prisma/migrations/${dir}/migration.sql`, 'utf8').match(/INSERT INTO "artworks"[\s\S]*?;/)![0]);
  assert.equal((await ids()).includes(id), false);
  assert.equal((await store.book(null, { limit: 100 })).total, 19);
  await refuses(store.remove(admin, 'original-nothing'), 'missing');
});

test('an earlier publish retry cannot bring a deleted drawing back', async () => {
  const author = await member(), admin = await member('admin'), key = randomUUID();
  const mark = await store.publish(author, { key, title: 'Once', art });
  await store.remove(admin, mark.id);
  await refuses(store.publish(author, { key, title: 'Once', art }), 'missing');
  assert.equal((await ids()).includes(mark.id), false);
});

test('only an admin can delete; a revoked admin cannot', async () => {
  const user = await member(), admin = await member('admin'), mark = await draw(user);
  for (const actor of [user, randomUUID()]) await refuses(store.remove(actor, mark.id), 'forbidden');
  await prisma.user.update({ where: { id: admin }, data: { role: 'member' } });
  await refuses(store.remove(admin, mark.id), 'forbidden');
  assert.equal((await ids()).includes(mark.id), true);
});

test('placing and deleting at once never leaves a deleted mark on the pot, and announces each commit', async () => {
  const author = await member(), admin = await member('admin');
  for (let i = 0; i < 6; i++) {
    const mark = await draw(author);
    await Promise.allSettled([store.place(author, mark.id), other.remove(admin, mark.id)]);
    assert.equal(await prisma.placement.count({ where: { artworkId: mark.id } }), 0);
  }
  const listener = new pg.Client({ connectionString: db.connectionString }), heard: string[] = [];
  await listener.connect(); await listener.query('LISTEN tea_changes');
  listener.on('notification', (m) => heard.push(m.payload!));
  const mark = await draw(author);
  await listener.query('SELECT 1'); heard.length = 0;
  await store.remove(admin, mark.id); await store.remove(admin, mark.id);
  await listener.query('SELECT 1');
  assert.deepEqual(heard, ['art'], 'one announcement for the deletion, none for the retry');
  await listener.end();
});

test('the admin key works once, for one of many simultaneous claims', async () => {
  const users = await Promise.all(Array.from({ length: 6 }, () => member()));
  assert.equal(await store.claimable(KEY), true);
  assert.equal(await store.claimAdmin(users[0], 'x'.repeat(43), KEY), false);
  const results = await Promise.all(users.map((u, i) => (i % 2 ? store : other).claimAdmin(u, KEY, KEY)));
  assert.equal(results.filter(Boolean).length, 1);
  assert.equal(await prisma.user.count({ where: { id: { in: users }, role: 'admin' } }), 1);
  assert.equal(await store.claimable(KEY), false);
  assert.equal(await store.claimAdmin(users[1], KEY, KEY), false);
  assert.equal(await store.claimable('n'.repeat(43)), true, 'a new key from the operator can be claimed (recovery)');
});

test('without a strong configured key there is nothing to claim', async () => {
  const user = await member();
  for (const key of [undefined, '', 'short']) {
    assert.equal(await store.claimable(key), false);
    assert.equal(await store.claimAdmin(user, key ?? '', key), false);
  }
});

test('committed art changes announce themselves as art, and nothing else does', async () => {
  const listener = new pg.Client({ connectionString: db.connectionString }), heard: string[] = [];
  await listener.connect(); await listener.query('LISTEN tea_changes');
  listener.on('notification', (m) => heard.push(m.payload!));
  const user = await member(), admin = await member('admin'), key = randomUUID();
  const mark = await draw(user, 'Mark', key); await draw(user, 'Mark', key);
  await store.place(user, mark.id); await store.place(user, mark.id);
  await store.unplace(admin, mark.id); await store.unplace(admin, mark.id);
  await store.setHidden(admin, mark.id, true);
  await listener.query('SELECT 1');
  assert.deepEqual(heard, ['art', 'art', 'art', 'art']);
  await listener.end();
});

test('the migration adds to a database in use: the line, the archive and the timer are untouched', async () => {
  const old = await testDatabase({ upTo: '20261021190003' });
  const client = new pg.Client({ connectionString: old.connectionString });
  await client.connect();
  await client.query(`INSERT INTO queue_entries (guest_key, display_name, business_date) VALUES (repeat('a', 64), 'Ada', '2026-11-02');
    INSERT INTO daily_archive (business_date, position, display_name, joined_at) VALUES ('2026-11-01', 1, 'Grace', now());
    UPDATE shared_timer SET version = 7, label = 'Green', duration_ms = 120000, started_at = '2026-11-02T08:00:00Z', deadline = '2026-11-02T08:02:00Z'`);
  const all = async () => (await Promise.all(['queue_entries', 'daily_archive', 'shared_timer'].map((t) => client.query(`SELECT * FROM ${t}`)))).map((r) => r.rows);
  const before = await all();
  await old.migrate();
  // Later migrations only add: an old place gains an empty member_id (it was taken before joining needed an account).
  const [line, ...rest] = await all();
  assert.deepEqual(line, before[0].map((row) => ({ ...row, member_id: null })));
  assert.deepEqual(rest, before.slice(1));
  assert.equal((await client.query('SELECT count(*)::int n FROM artworks')).rows[0].n, 20);
  await client.end(); await old.drop();
});
