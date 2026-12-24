// Joining the line needs an account. Guests see the line and are asked to sign in; a place belongs to the account that
// took it, on every device, and to nobody else who uses that browser.
import { expect, type Page } from '@playwright/test';
import { PASSWORD, account, api, newName, ready, register, sql, test, visitor } from './fixtures';

const line = (page: Page) => page.getByRole('dialog', { name: 'Join the line' });
const openLine = async (page: Page) => { await page.getByRole('button', { name: /^join the line/i }).first().click(); await expect(line(page)).toBeVisible(); };
const rows = async () => Number((await sql('SELECT count(*)::int AS n FROM queue_entries'))[0].n);
const state = (page: Page) => api(page, 'GET', '/api/state').then((r) => r.body);

test('a guest is refused on the server and no place is created; the panel offers Sign in to join', async ({ page }) => {
  await ready(page);
  const refused = await api(page, 'POST', '/api/queue', { name: 'Sneaky' });
  expect(refused.status).toBe(401); expect(refused.body.code).toBe('signed-out');
  expect(await rows()).toBe(0);
  expect((await page.context().cookies()).map((c) => c.name)).not.toContain('tea_guest'); // no anonymous identity is issued
  await openLine(page);
  await expect(line(page).getByRole('button', { name: 'Sign in to join' })).toBeFocused();
  await expect(line(page).getByLabel('Display name')).toHaveCount(0);
});

test('creating an account on the way brings you back to the line to confirm, then you are in', async ({ page }) => {
  await ready(page); await openLine(page);
  await line(page).getByRole('button', { name: 'Sign in to join' }).click();
  await expect(account(page)).toBeVisible();
  if (await account(page).getByLabel('Display name').count() === 0) await account(page).getByRole('button', { name: 'Create an account' }).click();
  await account(page).getByLabel('Username').fill(newName()); await account(page).getByLabel('Display name').fill('Rowan'); await account(page).getByLabel('Password').fill(PASSWORD);
  await account(page).getByRole('button', { name: 'Create account' }).click();
  // Back at the line, nothing joined yet: the member confirms.
  const confirm = line(page).getByRole('button', { name: 'Join as Rowan' });
  await expect(confirm).toBeFocused();
  expect(await rows()).toBe(0);
  await confirm.click();
  await expect(line(page).locator('.roster li.mine')).toContainText('Rowan');
  await expect(page.locator('.hotspot-body .hotspot-badge')).toHaveText('1st');
});

test('one account on two devices: one place from simultaneous joins, seen as yours on both', async ({ browser }) => {
  const phone = await visitor(browser, { viewport: { width: 390, height: 844 } }), laptop = await visitor(browser);
  const username = await register(phone.page, undefined, 'Ada');
  expect((await api(laptop.page, 'POST', '/api/account/sign-in', { username, password: PASSWORD })).status).toBe(200);
  await ready(laptop.page);
  const [a, b] = await Promise.all([api(phone.page, 'POST', '/api/queue'), api(laptop.page, 'POST', '/api/queue')]);
  expect([a.status, b.status]).toEqual([200, 200]);
  expect(await rows()).toBe(1);
  for (const d of [phone, laptop]) expect((await state(d.page)).line.me).toBe(1);
  await expect(laptop.page.locator('.hotspot-body .hotspot-badge')).toHaveText('1st');
  expect(JSON.stringify(await state(laptop.page))).not.toMatch(/[0-9a-f]{64}|member|userId/i); // no keys or account ids
  await phone.context.close(); await laptop.context.close();
});

test('switching accounts in one browser: places are independent, and only the owner can leave theirs', async ({ page }) => {
  await ready(page);
  await register(page, undefined, 'Ada'); expect((await api(page, 'POST', '/api/queue')).status).toBe(200);
  await expect(page.locator('.hotspot-body .hotspot-badge')).toHaveText('1st');
  // Sign out: Ada's place stays in the line, but it is no longer this browser's.
  expect((await api(page, 'POST', '/api/account/sign-out')).status).toBe(200); await ready(page);
  expect((await state(page)).line).toMatchObject({ total: 1, me: null });
  await expect(page.locator('.hotspot-body .hotspot-badge')).toHaveCount(0);
  expect((await api(page, 'DELETE', '/api/queue')).body.line.total).toBe(1); // a guest can't leave it
  // Ben signs in on the same browser: not his place; his own leave removes nothing of Ada's.
  await register(page, undefined, 'Ben');
  expect((await state(page)).line.me).toBe(null);
  expect((await api(page, 'DELETE', '/api/queue')).body.line.total).toBe(1);
  expect((await api(page, 'POST', '/api/queue')).body.line).toMatchObject({ total: 2, me: 2 });
  const left = await api(page, 'DELETE', '/api/queue');
  expect(left.body.line.entries.map((e: { name: string }) => e.name)).toEqual(['Ada']);
});

test('the open panel follows a sign-in and a sign-out made elsewhere on the page', async ({ page }) => {
  await ready(page);
  await register(page, undefined, 'Ivy'); await api(page, 'POST', '/api/queue');
  await ready(page); await openLine(page);
  await expect(line(page).locator('.roster li.mine')).toContainText('Ivy');
  await page.keyboard.press('Escape');
  await page.locator('button.account').click(); await account(page).getByRole('button', { name: 'Sign out' }).click();
  await expect(page.locator('button.account')).toHaveText('Sign in');
  await expect(page.locator('.hotspot-body .hotspot-badge')).toHaveCount(0); // the badge was Ivy's, not this browser's
  await openLine(page);
  await expect(line(page).getByRole('button', { name: 'Sign in to join' })).toBeVisible();
});

test('an expired session is a guest again: refused, and the place is no longer shown as yours', async ({ page }) => {
  await ready(page);
  const username = await register(page, undefined, 'Oak'); await api(page, 'POST', '/api/queue');
  await sql(`UPDATE sessions SET expires_at = now() - interval '1 minute' WHERE user_id = (SELECT id FROM users WHERE username = $1)`, [username]);
  expect((await state(page)).line).toMatchObject({ total: 1, me: null });
  expect((await api(page, 'POST', '/api/queue')).status).toBe(401);
});

test('places from before accounts stay in the line beside members’ and are nobody’s on sign-in', async ({ page }) => {
  await ready(page);
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Riga' }).format(new Date());
  await sql(`INSERT INTO queue_entries (guest_key, display_name, business_date, joined_at) VALUES ($1, 'Old guest', $2, now() - interval '1 minute')`, ['a'.repeat(64), today]);
  await register(page, undefined, 'Elm'); await api(page, 'POST', '/api/queue');
  const { line: seen } = await state(page);
  expect(seen.entries.map((e: { name: string; mine: boolean }) => [e.name, e.mine])).toEqual([['Old guest', false], ['Elm', true]]);
  await openLine(page);
  await expect(line(page).getByRole('list', { name: /today’s line/i })).toContainText('Old guest');
});
