// The magazine audit's fixes (TEAWEB-MAGAZINE-OPTIMIZATION-AUDIT.md): what a browser without WebGL downloads, where
// the actions are in the first view, focus across the book's breakpoint, the admin-only timer, Last five, and
// permanent sticker deletion.
import { expect, type Page } from '@playwright/test';
import { add, api, becomeAdmin, flatVisitor, lookAfter, marks, openBook, opener, piece, placed, ready, register, sql, test, visitor } from './fixtures';

const scripts = (page: Page) => { const seen: string[] = []; page.on('request', (r) => seen.push(r.url())); return seen; };

test('PERF-02: without WebGL the page fetches neither the model nor the 3D code, and still works', async ({ browser }) => {
  const capable = await browser.newContext({ viewport: { width: 1440, height: 900 } }), page = await capable.newPage(), withGl = scripts(page);
  await ready(page);
  const flat = await browser.newContext({ viewport: { width: 1440, height: 900 } }), plain = await flat.newPage(), withoutGl = scripts(plain);
  await plain.addInitScript(() => { const real = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) { return kind.startsWith('webgl') ? null : (real as (...a: unknown[]) => unknown).call(this, kind, ...rest); } as typeof real; });
  await ready(plain, 'failed'); await plain.waitForTimeout(500);
  expect(withGl.some((u) => u.endsWith('/models/teapot.glb'))).toBe(true);
  expect(withoutGl.filter((u) => u.endsWith('.glb'))).toEqual([]);
  // The scene's chunk is the one only the capable page asked for: it holds three.js's renderer.
  const only = withGl.filter((u) => u.endsWith('.js') && !withoutGl.includes(u));
  const bodies = await Promise.all(only.map((u) => page.evaluate((url) => fetch(url).then((r) => r.text()), u)));
  expect(bodies.some((b) => b.includes('WebGLRenderer'))).toBe(true);
  expect(withoutGl.filter((u) => u.endsWith('.js')).length).toBeLessThan(withGl.filter((u) => u.endsWith('.js')).length);
  // The still and the three teas and Add stickers stay usable.
  await expect(plain.locator('.still')).toBeVisible();
  await plain.getByRole('button', { name: /^tea timer/i }).click(); await expect(plain.getByRole('dialog', { name: 'Tea timer' })).toBeVisible();
  await plain.keyboard.press('Escape'); await opener(plain).click(); await expect(plain.locator('.book')).toBeVisible();
  await capable.close(); await flat.close();
});

test('UX-03: the set and Add stickers are in the first view on phones and a phone on its side', async ({ browser }) => {
  for (const [width, height] of [[390, 844], [320, 568], [667, 375]] as const) {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true }), page = await context.newPage();
    await ready(page);
    const at = await page.evaluate(() => ({ opener: document.querySelector('.stickers-open')!.getBoundingClientRect().bottom, scene: document.querySelector('.turntable')!.getBoundingClientRect().top }));
    expect(at.opener, `${width}×${height}`).toBeLessThanOrEqual(height); expect(at.scene).toBeLessThan(height / 2);
    // Every tea action is still there by ordinary scrolling.
    for (const name of [/^tea timer/i, /^join the line/i, /^last five/i]) { const b = page.getByRole('button', { name }); await b.scrollIntoViewIfNeeded(); await expect(b).toBeInViewport(); }
    await context.close();
  }
});

test('A11Y-01: an open wide book that becomes the sheet takes the focus; one already inside keeps it', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 }); await ready(page);
  await opener(page).click(); await expect(opener(page)).toBeFocused(); // wide: a disclosure, the focus stays put
  await page.setViewportSize({ width: 900, height: 900 });
  await expect(page.getByRole('dialog', { name: 'The graffiti book' })).toBeVisible();
  await expect.poll(() => page.evaluate(() => Boolean(document.activeElement?.closest('.book')))).toBe(true);
  await page.getByRole('button', { name: 'Next' }).focus();
  await page.setViewportSize({ width: 1440, height: 900 }); await page.waitForTimeout(200);
  await page.setViewportSize({ width: 900, height: 900 }); await page.waitForTimeout(200);
  await expect(page.getByRole('button', { name: 'Next' })).toBeFocused(); // still valid: left alone
  await page.keyboard.press('Escape'); await expect(page.locator('.book')).toBeHidden(); await expect(opener(page)).toBeFocused();
  await page.setViewportSize({ width: 1440, height: 900 }); await opener(page).click(); await page.getByRole('button', { name: 'Next' }).focus();
  await page.keyboard.press('Escape'); await expect(page.locator('.book')).toBeHidden(); await expect(opener(page)).toBeFocused();
});

test('only an admin can start the timer; guests and members see it and are told so', async ({ browser }) => {
  const guest = await visitor(browser), member = await visitor(browser), boss = await visitor(browser);
  await register(member.page); const admin = await becomeAdmin(boss.page);
  for (const { page } of [guest, member]) {
    await page.getByRole('button', { name: /^tea timer/i }).click();
    const panel = page.getByRole('dialog', { name: 'Tea timer' });
    await expect(panel.getByText('Only an admin can start the timer.')).toBeVisible();
    await expect(panel.getByRole('button', { name: /green|start/i })).toHaveCount(0);
  }
  expect((await api(guest.page, 'POST', '/api/timer', { tea: 'Green' })).status).toBe(401);
  expect((await api(member.page, 'POST', '/api/timer', { tea: 'Green' })).status).toBe(403);
  await boss.page.getByRole('button', { name: /^tea timer/i }).click();
  await boss.page.getByRole('dialog', { name: 'Tea timer' }).getByRole('button', { name: /green/i }).click();
  // Everyone sees the shared countdown.
  for (const { page } of [guest, member, boss]) await expect(page.locator('.hotspot-spout .hotspot-badge')).toHaveText(/^\d:\d\d$/);
  await sql(`UPDATE users SET role = 'member' WHERE username = $1`, [admin]); // a revoked admin can't start the next one
  const state = await api(boss.page, 'GET', '/api/state');
  expect((await api(guest.page, 'DELETE', '/api/timer', { version: state.body.timer.version })).status).toBe(200); // anyone can still stop it
  expect((await api(boss.page, 'POST', '/api/timer', { tea: 'Green' })).status).toBe(403);
  for (const v of [guest, member, boss]) await v.context.close();
});

test('Last five: the people who joined while the last timer ran appear once it is Ready, even with the cup open', async ({ browser }) => {
  const host = await visitor(browser), guest = await visitor(browser);
  await becomeAdmin(host.page);
  await register(guest.page, undefined, 'Juniper'); // joining the line needs an account
  await sql(`UPDATE users SET name = 'Basil' WHERE role = 'admin'`);
  await guest.page.getByRole('button', { name: /^last five/i }).click();
  const cup = guest.page.getByRole('dialog', { name: 'Last five' });
  await expect(cup.getByText(/no timer has finished yet/i)).toBeVisible();
  expect((await api(host.page, 'POST', '/api/timer', { tea: 'Custom', durationMs: 4_000 })).status).toBe(200);
  expect((await api(guest.page, 'POST', '/api/queue', { name: 'Juniper' })).status).toBe(200);
  expect((await api(host.page, 'POST', '/api/queue', { name: 'Basil' })).status).toBe(200);
  await expect(cup.getByText(/no timer has finished yet/i)).toBeVisible(); // still running: nothing yet
  await expect(cup.locator('.first-five li')).toHaveText([/Basil/, /Juniper/], { timeout: 12_000 }); // newest first
  await expect(cup.getByText(/a custom pour, ready/i)).toBeVisible();
  const answer = await api(guest.page, 'GET', '/api/last-five');
  expect(Object.keys(answer.body.entries[0]).sort()).toEqual(['joinedAt', 'name']);
  await host.context.close(); await guest.context.close();
});

test('an admin deletes a sticker for good: asked first, gone from the book and the pot here and elsewhere', async ({ browser }) => {
  const boss = await visitor(browser), them = await visitor(browser);
  await becomeAdmin(boss.page);
  expect((await api(boss.page, 'PUT', '/api/graffiti/original-front/placement')).status).toBe(200);
  await ready(boss.page); await expect.poll(() => marks(them.page)).toBe(1);
  // Guests and members are refused on a direct request.
  expect((await api(them.page, 'DELETE', '/api/graffiti/original-front')).status).toBe(401);
  await register(them.page); expect((await api(them.page, 'DELETE', '/api/graffiti/original-front')).status).toBe(403);
  await openBook(boss.page); await openBook(them.page);
  let mark = await lookAfter(boss.page, 'original-front');
  await mark.getByRole('button', { name: /^delete sticker/i }).click();
  const confirm = mark.locator('.confirm');
  await expect(confirm).toContainText('Delete “Tea, no rush”? This permanently removes it from the book and from the teapot');
  await expect(confirm.getByRole('button', { name: 'Cancel' })).toBeFocused();
  await boss.page.keyboard.press('Enter'); // Cancel
  await expect(confirm).toHaveCount(0); await expect(mark.getByRole('button', { name: /^delete sticker/i })).toBeFocused();
  // Take off the teapot keeps it in the book; then delete it from there.
  await mark.getByRole('button', { name: /^take off the teapot/i }).click(); await expect.poll(() => marks(them.page)).toBe(0);
  expect((await api(boss.page, 'PUT', '/api/graffiti/original-front/placement')).status).toBe(200); await expect.poll(() => marks(them.page)).toBe(1);
  await ready(boss.page); await openBook(boss.page);
  mark = await lookAfter(boss.page, 'original-front');
  await mark.getByRole('button', { name: /^delete sticker/i }).click();
  await mark.getByRole('button', { name: 'Delete permanently' }).click();
  await expect(piece(boss.page, 'original-front')).toHaveCount(0);
  await expect.poll(() => boss.page.evaluate(() => document.activeElement?.closest('[data-id]')?.getAttribute('data-id') ?? document.activeElement?.id)).toBe('original-back'); // the sticker beside it
  await expect(piece(them.page, 'original-front')).toHaveCount(0); await expect.poll(() => marks(them.page)).toBe(0); // another browser, live
  await ready(them.page); await openBook(them.page); await expect(piece(them.page, 'original-front')).toHaveCount(0); // and after a reload
  expect((await api(boss.page, 'GET', '/api/graffiti/ink?ids=original-front')).body).toEqual({});
  await boss.context.close(); await them.context.close();
});

test('deleting the last sticker on a page sends the focus to the book heading; others keep their place', async ({ browser }) => {
  const boss = await visitor(browser); await becomeAdmin(boss.page);
  await sql(`UPDATE artworks SET deleted_at = now() WHERE kind = 'original' AND id <> 'original-watch'`); // one sticker left
  await ready(boss.page); await openBook(boss.page);
  const mark = await lookAfter(boss.page, 'original-watch');
  await mark.getByRole('button', { name: /^delete sticker/i }).click(); await mark.getByRole('button', { name: 'Delete permanently' }).click();
  await expect(boss.page.locator('#book-title')).toBeFocused();
  await expect(add(boss.page, 'original-watch')).toHaveCount(0);
  await boss.context.close();
});

test('a guest asked to sign in from Add to the teapot carries on by keyboard, once', async ({ browser }) => {
  const { context, page } = await visitor(browser);
  await opener(page).focus(); await page.keyboard.press('Enter'); await expect(page.locator('.book')).toBeVisible();
  await add(page, 'original-front').focus(); await page.keyboard.press('Enter');
  const card = page.getByRole('dialog', { name: 'Your account' });
  await card.getByRole('button', { name: 'Create an account' }).click();
  await card.getByLabel('Username').fill(`kb_${Date.now() % 100000}`); await card.getByLabel('Display name').fill('Keys'); await card.getByLabel('Password').fill('steep it for five');
  await page.keyboard.press('Enter');
  await expect(placed(page, 'original-front')).toBeVisible();
  expect(await sql('SELECT count(*)::int AS n FROM placements')).toEqual([{ n: 1 }]);
  await context.close();
});

test('a book that can’t be read says so with Try again, and recovers in place', async ({ browser }) => {
  const { context, page } = await flatVisitor(browser);
  await openBook(page);
  await page.route('**/api/graffiti?*', (route) => route.fulfill({ status: 503, json: { error: 'The book can’t be reached right now. Try again in a little while.', code: 'data' } }));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); // a returning tab rereads the book
  const alert = page.locator('.book [role="alert"]');
  await expect(alert).toContainText('can’t be reached');
  await page.unroute('**/api/graffiti?*'); await alert.getByRole('button', { name: 'Try again' }).click();
  await expect(alert).toHaveCount(0); await expect(piece(page, 'original-front')).toBeVisible();
  await context.close();
});
