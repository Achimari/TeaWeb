// Member accounts: registration, sign-in, sessions and the admin claim's session rotation, against PostgreSQL.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { testDatabase } from './helpers/database.ts';
import { AccountError, createAccounts } from '../src/lib/server/accounts.ts';
import { credentialsSchema, registrationSchema } from '../src/lib/validation.ts';

const KEY = 'k'.repeat(43), KEY2 = 'q'.repeat(43), KEY3 = 'z'.repeat(43), PASSWORD = 'steep it for five';
type Accounts = ReturnType<typeof createAccounts>;
let db: Awaited<ReturnType<typeof testDatabase>>, prisma: ReturnType<typeof db.client>, accounts: Accounts, accounts2: Accounts, accounts3: Accounts;
before(async () => {
  db = await testDatabase(); prisma = db.client();
  const make = (adminKey: string) => createAccounts(prisma, { secret: 's'.repeat(43), secure: true, adminKey });
  accounts = make(KEY); accounts2 = make(KEY2); accounts3 = make(KEY3);
});
after(async () => { await db.drop(); });

// What a browser does: keep the name=value part of each Set-Cookie.
const jar = (response: Headers) => new Headers({ cookie: response.getSetCookie().map((c) => c.split(';')[0]).join('; ') });
const register = async (username: string) => jar(await accounts.register({ username, name: 'Mia', password: PASSWORD }, new Headers()));
const refuses = (promise: Promise<unknown>, code: string) => assert.rejects(promise, (e) => e instanceof AccountError && e.code === code);

test('registering signs you in with a scoped, secure, HttpOnly cookie', async () => {
  const headers = await accounts.register({ username: 'mia', name: 'Mia', password: PASSWORD }, new Headers());
  const cookie = headers.getSetCookie().find((c) => c.includes('session'))!;
  for (const flag of [/HttpOnly/i, /SameSite=Lax/i, /Secure/i, /Path=\//i, /Max-Age=\d+/i]) assert.match(cookie, flag);
  assert.equal(cookie.includes('tea_guest'), false);
  assert.deepEqual(await accounts.viewer(jar(headers)), { id: (await prisma.user.findFirstOrThrow({ where: { username: 'mia' } })).id, username: 'mia', name: 'Mia' });
});

test('usernames are one per person whatever the case, and passwords are stored only as a slow hash', async () => {
  await register('ada_1');
  await refuses(accounts.register({ username: 'ADA_1', name: 'Someone', password: PASSWORD }, new Headers()), 'taken');
  const { password } = await prisma.account.findFirstOrThrow({ where: { user: { username: 'ada_1' } } });
  assert.match(password!, /^scrypt\$16384\$8\$5\$/);
  assert.equal(password!.includes(PASSWORD), false);
  assert.ok(await accounts.viewer(jar(await accounts.signIn({ username: 'Ada_1', password: PASSWORD }, new Headers()))));
});

test('racing for one username leaves one account', async () => {
  const results = await Promise.allSettled(Array.from({ length: 4 }, () => register('racer')));
  assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1);
  assert.ok(results.every((r) => r.status === 'fulfilled' || (r.reason as AccountError).code === 'taken'));
});

test('a wrong password and an unknown name fail the same way', async () => {
  await register('grace');
  const errors = await Promise.all([{ username: 'grace', password: 'not the password' }, { username: 'nobody_here', password: PASSWORD }].map((c) => accounts.signIn(c, new Headers()).then(() => null, (e) => e as AccountError)));
  assert.equal(errors[0]!.code, 'credentials');
  assert.equal(errors[0]!.message, errors[1]!.message);
});

test('signing in rotates the session; signing out revokes it on the server', async () => {
  const first = await register('otto');
  const second = jar(await accounts.signIn({ username: 'otto', password: PASSWORD }, first));
  assert.equal(await accounts.viewer(first), null, 'the replaced session is dead');
  assert.ok(await accounts.viewer(second));
  await accounts.signOut(second);
  assert.equal(await accounts.viewer(second), null, 'a copied cookie is useless after sign-out');
});

test('an expired session, a forged cookie and no cookie are nobody', async () => {
  const headers = await register('hazel');
  await prisma.session.updateMany({ where: { user: { username: 'hazel' } }, data: { expiresAt: new Date(Date.now() - 1000) } });
  assert.equal(await accounts.viewer(headers), null);
  assert.equal(await accounts.viewer(new Headers()), null);
  const real = await register('ines');
  const { token } = await prisma.session.findFirstOrThrow({ where: { user: { username: 'ines' } } });
  const name = real.get('cookie')!.split('=')[0];
  assert.equal(await accounts.viewer(new Headers({ cookie: `${name}=${token}.forged` })), null, 'a token read from the database is not a cookie');
});

test('claiming admin replaces every session that account had', async () => {
  const phone = await register('boss'), laptop = jar(await accounts.signIn({ username: 'boss', password: PASSWORD }, new Headers()));
  assert.equal(await accounts.claimAdmin('wrong'.repeat(9), laptop), null);
  assert.ok(await accounts.viewer(laptop), 'a failed claim changes nothing');
  const raised = jar((await accounts.claimAdmin(KEY, laptop))!);
  assert.equal(await accounts.viewer(phone), null); assert.equal(await accounts.viewer(laptop), null);
  assert.equal((await accounts.viewer(raised))?.username, 'boss');
  assert.equal((await prisma.user.findFirstOrThrow({ where: { username: 'boss' } })).role, 'admin');
  assert.equal(await accounts.claimAdmin(KEY, new Headers()), null, 'a claim needs a member');
});

// AUTH-01: promotion, the key's use and the new session are one outcome. If the new session can't be stored, the
// claim never happened: the role, the key and the device's existing session are all as they were.
test('a claim whose new session cannot be stored changes nothing', async () => {
  const device = await register('chief');
  await prisma.$executeRawUnsafe(`CREATE FUNCTION refuse_session() RETURNS trigger AS $$ BEGIN RAISE EXCEPTION 'injected'; END $$ LANGUAGE plpgsql`);
  await prisma.$executeRawUnsafe(`CREATE TRIGGER refuse_session BEFORE INSERT ON sessions FOR EACH ROW EXECUTE FUNCTION refuse_session()`);
  try {
    await assert.rejects(accounts2.claimAdmin(KEY2, device));
  } finally {
    await prisma.$executeRawUnsafe(`DROP TRIGGER refuse_session ON sessions`); await prisma.$executeRawUnsafe(`DROP FUNCTION refuse_session`);
  }
  assert.equal((await prisma.user.findFirstOrThrow({ where: { username: 'chief' } })).role, 'member');
  assert.equal(await prisma.adminClaim.count({ where: { user: { username: 'chief' } } }), 0, 'the key is still unused');
  assert.equal((await accounts2.viewer(device))?.username, 'chief', 'the device is still signed in');
  const raised = jar((await accounts2.claimAdmin(KEY2, device))!);
  assert.equal((await accounts2.viewer(raised))?.username, 'chief', 'the retry succeeds once');
  assert.equal(await accounts2.viewer(device), null, 'the old session did not survive the elevation');
  assert.equal(await accounts2.claimAdmin(KEY2, raised), null, 'and the key is spent');
});

test('concurrent claims of one key make one admin, and a lost answer is recovered by signing in again', async () => {
  const devices = await Promise.all(['ca', 'cb', 'cc', 'cd'].map((n) => register(`claim_${n}`)));
  const results = await Promise.all(devices.map((d) => accounts3.claimAdmin(KEY3, d)));
  assert.equal(results.filter(Boolean).length, 1);
  assert.equal(await prisma.user.count({ where: { username: { startsWith: 'claim_' }, role: 'admin' } }), 1);
  // The winner's answer never arrived: its old cookie is dead, but its password still gets it in, as an admin.
  const winner = devices[results.findIndex(Boolean)];
  assert.equal(await accounts3.viewer(winner), null);
  const name = (await prisma.user.findFirstOrThrow({ where: { username: { startsWith: 'claim_' }, role: 'admin' } })).username;
  assert.ok(await accounts3.viewer(jar(await accounts3.signIn({ username: name, password: PASSWORD }, new Headers()))));
});

test('registration details are checked before any hashing', () => {
  const good = { username: 'Mia_7', name: 'Mia', password: PASSWORD };
  assert.equal(registrationSchema.parse(good).username, 'mia_7');
  for (const bad of [{ username: 'ab' }, { username: 'a b c' }, { username: 'ми-я' }, { username: 'x'.repeat(21) }, { password: 'short' }, { password: 'x'.repeat(129) }, { name: '<b>' }, { role: 'admin' }])
    assert.equal(registrationSchema.safeParse({ ...good, ...bad }).success, false, JSON.stringify(bad));
  assert.equal(credentialsSchema.safeParse({ username: 'mia', password: 'x'.repeat(129) }).success, false);
});
