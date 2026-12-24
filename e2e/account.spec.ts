// Signing in, out and up: where the focus is, what the page says it knows, and what survives a bad connection.
import { expect, type Page } from '@playwright/test';
import { ADMIN_KEY, PASSWORD, account, add, lookAfter, placed, api, focusIsInside, makeAdmin, newName, openBook, piece, publish, ready, register, seed, sql, stroke, strokes, test, visitor, seeIt, closeBook } from './fixtures';

const signInButton = (page: Page) => page.locator('button.account');
const openAccount = async (page: Page) => { await signInButton(page).click(); await expect(account(page)).toBeVisible(); };
const username = (page: Page) => account(page).getByLabel('Username');
async function fillRegistration(page: Page, name = newName()) {
  await account(page).getByRole('button', { name: 'Create an account' }).click();
  await username(page).fill(name); await account(page).getByLabel('Display name').fill('Mia'); await account(page).getByLabel('Password').fill(PASSWORD);
  return name;
}
async function drawAndAsk(page: Page, title = 'Kept') {
  await openBook(page); await page.getByRole('button', { name: 'Draw' }).click();
  await stroke(page, [[0.3, 0.3], [0.6, 0.6]]); await page.getByLabel('Title').fill(title);
  await page.getByRole('button', { name: 'Publish to the book' }).click();
  await expect(account(page)).toBeVisible();
}
const down = (page: Page, path: string, method = 'GET') => page.route(path, (route) => (route.request().method() === method ? route.fulfill({ status: 503, json: { error: 'The book can’t be reached right now. Try again in a little while.' } }) : route.fallback()));

const SIZES = [[1440, 900], [800, 900], [390, 844]] as const;
for (const [width, height] of SIZES) test.describe(`${width}×${height}`, () => {
  test.use({ viewport: { width, height } });

  test('switching between the two forms puts the focus on Username, both ways', async ({ page }) => {
    await ready(page); await openAccount(page);
    await expect(username(page)).toBeFocused();
    await account(page).getByRole('button', { name: 'Create an account' }).focus(); await page.keyboard.press('Enter');
    await expect(username(page)).toBeFocused();
    await page.keyboard.press('Tab'); await expect(account(page).getByLabel('Display name')).toBeFocused();
    await page.keyboard.press('Tab'); await expect(account(page).getByLabel('Password')).toBeFocused();
    await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Shift+Tab'); await expect(username(page)).toBeFocused();
    await account(page).getByRole('button', { name: 'Sign in', exact: true }).focus(); await page.keyboard.press('Space');
    await expect(account(page).getByRole('heading', { name: 'Sign in' })).toBeVisible();
    await expect(username(page)).toBeFocused();
  });

  test('the account card is modal: Tab stays in it, the page behind rests, and Escape works wherever the focus went', async ({ page }) => {
    await ready(page); await openAccount(page);
    await expect(account(page)).toHaveAttribute('aria-modal', 'true');
    for (const key of ['Tab', 'Shift+Tab']) for (let i = 0; i < 9; i++) { await page.keyboard.press(key); expect(await focusIsInside(page, '.panel'), `${key} ${i + 1}`).toBe(true); }
    expect(await page.evaluate(() => [...document.querySelectorAll('button, a, .turntable')].filter((n) => !n.closest('.panel') && !n.closest('[inert]')).length)).toBe(0);
    await page.evaluate(() => (document.activeElement as HTMLElement).blur());
    await page.keyboard.press('Escape');
    await expect(account(page)).toHaveCount(0);
    await expect(signInButton(page)).toBeFocused();
  });
});

test('closing the card gives the focus back to Publish, or to the mark being added', async ({ page }) => {
  await ready(page); await drawAndAsk(page);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Publish to the book' })).toBeFocused(); await strokes(page, 1);
  await page.getByRole('button', { name: 'Back to the book' }).click();
  await add(page, 'original-back').focus(); await page.keyboard.press('Enter');
  await expect(account(page)).toContainText('Чай, sip slow');
  await fillRegistration(page); await page.keyboard.press('Enter');
  await expect(account(page)).toHaveCount(0);
  await expect(placed(page, 'original-back')).toHaveText('On the teapot'); // signed in, the mark they asked for went on the pot
  await expect(seeIt(page, 'original-back')).toBeFocused();
});

test('a field that can’t be right is named, keeps what was typed and takes the focus; the limits are the server’s', async ({ page }) => {
  await ready(page); await openAccount(page);
  await page.keyboard.press('Enter');
  await expect(username(page)).toBeFocused(); await expect(username(page)).toHaveAttribute('aria-invalid', 'true');
  await account(page).getByRole('button', { name: 'Create an account' }).click();
  await username(page).fill('mia_01'); await account(page).getByLabel('Display name').fill('Mia'); await account(page).getByLabel('Password').fill('short');
  await page.keyboard.press('Enter');
  await expect(account(page).getByLabel('Password')).toBeFocused(); await expect(account(page).getByRole('alert')).toHaveText('Use at least 10 characters.');
  await expect(username(page)).toHaveValue('mia_01');
  expect(await Promise.all(['Username', 'Display name', 'Password'].map((l) => account(page).getByLabel(l).getAttribute('maxlength')))).toEqual(['20', '24', '128']);
  await expect(account(page)).toContainText('3–20 letters');
});

test('while an account is being made it says so and sends once; a refusal can be corrected and sent again', async ({ page }) => {
  const taken = 'e2e_taken'; await ready(page); await register(page, taken); await api(page, 'POST', '/api/account/sign-out'); await ready(page);
  await openAccount(page); await fillRegistration(page, taken);
  let sent = 0; await page.route('**/api/account/register', async (route) => { sent++; await new Promise((r) => setTimeout(r, 400)); await route.continue(); });
  const create = account(page).locator('button.submit');
  await expect(create).toHaveText('Create account');
  await create.focus(); await page.keyboard.press('Enter'); await page.keyboard.press('Enter');
  await expect(create).toHaveAttribute('aria-busy', 'true'); await expect(create).toBeFocused(); await expect(create).toHaveText('Creating your account…');
  await expect(account(page).getByRole('alert')).toContainText('taken'); await expect(username(page)).toBeFocused();
  expect(sent).toBe(1);
  await username(page).fill(newName()); await page.keyboard.press('Enter');
  await expect(account(page)).toHaveCount(0); await expect(signInButton(page)).toHaveText('Mia');
});

test('a new member is a member at once, and the drawing they asked to publish is published, even while the book can’t be refreshed', async ({ page }) => {
  await ready(page); await drawAndAsk(page); await fillRegistration(page);
  await down(page, '**/api/graffiti?**');
  await page.keyboard.press('Enter');
  await expect(account(page)).toHaveCount(0);
  await expect(signInButton(page)).toHaveText('Mia');
  await expect(page.locator('.piece', { hasText: 'Kept' })).toBeVisible(); // the publish they asked for went ahead
  await expect(page.locator('.piece', { hasText: 'Kept' }).getByRole('button', { name: /^add to the teapot/i })).toBeFocused();
  expect(await page.evaluate(() => localStorage.getItem('tea-graffiti-draft'))).toBeNull();
});

test('closing the card instead keeps the drawing as it was, unpublished', async ({ page }) => {
  await ready(page); await drawAndAsk(page); await page.keyboard.press('Escape');
  await strokes(page, 1); await expect(page.getByLabel('Title')).toHaveValue('Kept');
  await expect(page.getByRole('button', { name: 'Publish to the book' })).toBeFocused();
});

test('when nobody can say whether the sign-in took, the page says that, and one press settles it', async ({ page }) => {
  await ready(page); await drawAndAsk(page); await fillRegistration(page);
  await down(page, '**/api/graffiti?**'); await down(page, '**/api/account');
  await page.keyboard.press('Enter');
  await expect(account(page)).toContainText('can’t tell'); await expect(account(page)).not.toContainText('signed in as');
  const again = account(page).getByRole('button', { name: 'Check again' });
  await expect(again).toBeFocused();
  await page.keyboard.press('Enter'); // still away: still honest
  await expect(again).toHaveAttribute('aria-busy', 'false'); await expect(again).toBeFocused(); await expect(account(page)).toContainText('can’t tell');
  await page.unroute('**/api/graffiti?**'); await page.unroute('**/api/account');
  await page.keyboard.press('Enter');
  await expect(account(page)).toHaveCount(0);
  await expect(signInButton(page)).toHaveText('Mia');
  await expect(page.locator('.piece', { hasText: 'Kept' })).toBeVisible(); // settled as signed in: the publish goes ahead
});

test('an account that was made but whose answer got lost is not “taken”: the visitor is signed in', async ({ page }) => {
  await ready(page); await openAccount(page); await fillRegistration(page);
  await page.route('**/api/account/register', async (route) => {
    const answer = await route.fetch(), [pair] = answer.headers()['set-cookie'].split(';'), at = pair.indexOf('=');
    await page.context().addCookies([{ name: pair.slice(0, at), value: pair.slice(at + 1), domain: 'localhost', path: '/', httpOnly: true, secure: true, sameSite: 'Lax' }]);
    await route.abort();
  });
  await page.keyboard.press('Enter');
  await expect(account(page)).toHaveCount(0); await expect(signInButton(page)).toHaveText('Mia');
});

test('signing out shows at once while the book is away, and takes what only an admin may see with it', async ({ page }) => {
  await ready(page); const name = await register(page); await makeAdmin(name); await ready(page);
  const id = await publish(page, 'Out of sight');
  await api(page, 'PATCH', `/api/graffiti/${id}`, { hidden: true });
  await expect(piece(page, id)).toContainText('Hidden from the book');
  await down(page, '**/api/graffiti?**');
  await closeBook(page); // the masthead rests behind the open reader
  await openAccount(page); await account(page).getByRole('button', { name: 'Sign out' }).click();
  await expect(signInButton(page)).toHaveText('Sign in'); await expect(signInButton(page)).toBeFocused();
  await openBook(page); await expect(piece(page, id)).toHaveCount(0);
});

test('claiming the admin key keeps Escape working, and every moderation button is what the pointer hits', async ({ browser }) => {
  const boss = await visitor(browser), member = await visitor(browser), { page } = boss;
  await register(member.page); await register(page);
  // Eight drawings: every community place on the pot is taken.
  const ids = await seed(8); await ready(member.page); await ready(page); await openBook(member.page); await openBook(page);
  for (const id of ids) expect((await api(member.page, 'PUT', `/api/graffiti/${id}/placement`)).status).toBe(200);
  expect((await api(member.page, 'PUT', `/api/graffiti/${(await seed(1, 9))[0]}/placement`)).status).toBe(409);
  const id = ids.at(-1)!;
  // The book's answer after the claim is slow, as it was when the card's form went away under the focus.
  await page.route('**/api/graffiti?**', async (route) => { await new Promise((r) => setTimeout(r, 500)); await route.continue(); });
  await closeBook(page); await signInButton(page).click();
  await account(page).getByLabel('Admin key').fill(ADMIN_KEY); await page.keyboard.press('Enter');
  await expect(account(page)).toContainText(/you look after the book/i);
  await page.keyboard.press('Escape');
  await expect(account(page)).toHaveCount(0, { timeout: 1000 });
  await openBook(page); await expect(page.locator('.book')).not.toHaveAttribute('inert');
  const off = (await lookAfter(page, id)).getByRole('button', { name: /take off the teapot/i });
  await expect(off).toBeVisible();
  const hit = await off.evaluate((node) => { const r = node.getBoundingClientRect(), top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return top?.closest('button') === node ? 'the button' : top?.outerHTML.slice(0, 200); });
  expect(hit).toBe('the button');
  await off.click();                                          // by pointer
  await expect(add(member.page, id)).toBeVisible();
  expect(await focusIsInside(page, `[data-id="${id}"]`)).toBe(true); // the button it was is gone; the focus isn't
  const hide = piece(page, id).getByRole('button', { name: /hide from everyone/i });
  await hide.focus(); await page.keyboard.press('Enter');     // by keyboard
  await expect(piece(member.page, id)).toHaveCount(0);
  await expect(piece(page, id).getByRole('button', { name: /put back in the book/i })).toBeFocused();
  await boss.context.close(); await member.context.close();
});

test('who you are comes from a live session only, and the answer carries nothing secret', async ({ browser }) => {
  const { context, page } = await visitor(browser);
  expect((await api(page, 'GET', '/api/account')).body).toEqual({ accounts: true, viewer: null });
  const name = await register(page);
  const answer = await page.request.get('/api/account');
  expect(await answer.json()).toEqual({ accounts: true, viewer: { username: name, name: 'Mia', admin: false, canClaim: true } });
  expect(answer.headers()['cache-control']).toBe('no-store');
  await sql('DELETE FROM sessions'); // revoked elsewhere: the cookie alone proves nothing
  expect((await api(page, 'GET', '/api/account')).body.viewer).toBeNull();
  await context.close();
});

test('the small account links are as easy to hit as any button', async ({ page }) => {
  await ready(page); await openAccount(page);
  // offsetHeight: the card is still growing into place, and that isn't its size.
  expect(await account(page).getByRole('button', { name: 'Create an account' }).evaluate((n) => (n as HTMLElement).offsetHeight)).toBeGreaterThanOrEqual(44);
});

// AUTH-01/02: a claim that went through but whose answer was lost. The old session is gone with it, so the card
// says to sign in again (not to use the key again), and signing in shows the admin.
test('a lost answer to the admin claim leads back in through Sign in, as the admin', async ({ page }) => {
  await ready(page); const name = await register(page);
  // Committed on the server, never answered: the browser keeps only the cookie it had (Playwright's fetch would store
  // the new one, so the old jar is put back).
  const jar = await page.context().cookies();
  await page.route('**/api/account/claim-admin', async (route) => { await route.fetch(); await page.context().clearCookies(); await page.context().addCookies(jar); await route.abort(); });
  await openAccount(page);
  await account(page).getByLabel('Admin key').fill(ADMIN_KEY); await page.keyboard.press('Enter');
  await expect(account(page).getByRole('alert')).toContainText('Sign in again');
  await expect(account(page).getByRole('alert')).toContainText('Don’t use the key again');
  await expect(account(page).getByRole('button', { name: 'Sign in', exact: true }).first()).toHaveAttribute('aria-pressed', 'true');
  await expect(username(page)).toHaveValue(name);
  await account(page).getByLabel('Password').fill(PASSWORD); await page.keyboard.press('Enter');
  await expect(account(page)).toHaveCount(0);
  expect((await api(page, 'GET', '/api/account')).body.viewer).toMatchObject({ username: name, admin: true, canClaim: false });
});

test('a claim answer lost after the new cookie arrived settles as the admin, with nothing to retry', async ({ page }) => {
  await ready(page); await register(page);
  await page.route('**/api/account/claim-admin', async (route) => { await route.fetch(); await route.abort(); }); // the cookie came, the answer didn't
  await openAccount(page);
  await account(page).getByLabel('Admin key').fill(ADMIN_KEY); await page.keyboard.press('Enter');
  await expect(account(page)).toContainText('You look after the book now.');
  await expect(account(page).getByRole('alert')).toHaveCount(0);
});

test('a request that stalls ends in a plain message, not an endless wait, and the form is as it was', async ({ page }) => {
  test.setTimeout(60_000);
  await ready(page); await openAccount(page); const name = await fillRegistration(page);
  await page.route('**/api/account/register', () => { /* never answered */ });
  await page.keyboard.press('Enter');
  await expect(account(page).getByRole('alert')).toContainText('didn’t get an answer', { timeout: 25_000 });
  await expect(account(page).locator('button.submit')).toHaveAttribute('aria-busy', 'false');
  await expect(username(page)).toHaveValue(name);
});

test('a refusal is the server’s own words; switching forms keeps what was typed except the password', async ({ page }) => {
  await ready(page); await openAccount(page);
  await username(page).fill('nobody_here'); await account(page).getByLabel('Password').fill('not the password'); await page.keyboard.press('Enter');
  await expect(account(page).getByRole('alert')).toHaveText('That username and password don’t match.');
  await account(page).getByRole('button', { name: 'Create an account' }).click();
  await expect(username(page)).toHaveValue('nobody_here'); await expect(account(page).getByLabel('Password')).toHaveValue('');
});

test('an admin whose role is taken away loses the controls on their next action', async ({ page }) => {
  await ready(page); const name = await register(page); await makeAdmin(name); await ready(page);
  await sql(`UPDATE users SET role = 'member' WHERE username = $1`, [name]);
  await openBook(page); const mark = await lookAfter(page, 'original-front');
  await mark.getByRole('button', { name: /hide from everyone/i }).click();
  await expect(mark.getByRole('alert')).toHaveText('You can’t do that.');
  await expect(page.locator('details.moderate')).toHaveCount(0);
});
