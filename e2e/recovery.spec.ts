// The book on a bad connection: every failure says so where it happened, and one press there mends it.
import { expect, type Page } from '@playwright/test';
import { add, api, lookAfter, makeAdmin, marks, openBook, piece, placed, publish, ready as load, register, seed, test, visitor as arrive } from './fixtures';

// Every check here reads the book, so it is opened as the page arrives.
const ready: typeof load = async (page, status) => { await load(page, status); await openBook(page); };
const visitor: typeof arrive = async (browser, options) => { const v = await arrive(browser, options); await openBook(v.page); return v; };

const place = (page: Page) => page.locator('.book-place');
const next = (page: Page) => page.locator('.book-nav button').last();
const shown = (page: Page) => page.locator('.spread > .page .piece').evaluateAll((all) => all.map((n) => n.getAttribute('data-id')!));
const turnTo = async (page: Page, label: string) => { for (let i = 0; i < 80 && !(await place(page).textContent())!.startsWith(label); i++) await next(page).click(); await expect(place(page)).toContainText(label); };
const AWAY = { status: 503, json: { error: 'The book can’t be reached right now. Try again in a little while.' } }; // what the server answers while its database is away
const CURSOR = /\/api\/graffiti\?.*before=/, INK = '**/api/graffiti/ink?**';

test('a page that fails to load can be asked for again from the same button, all the way to the end', async ({ browser }) => {
  await seed(125);
  const { context, page, errors } = await visitor(browser, { reducedMotion: 'reduce' });
  let asked = 0; await page.route(CURSOR, (route) => { asked++; return route.fulfill(AWAY); });
  await turnTo(page, 'Pages 39–40 of');
  await expect(next(page)).toHaveText('Try again'); // arriving here already asked for the pages after it, and it failed
  const before = asked, here = await shown(page);
  await next(page).focus(); await page.keyboard.press('Enter');
  await expect(next(page)).toHaveText('Try again'); await expect(next(page)).toBeFocused();
  await expect(page.locator('.book').getByRole('alert')).toContainText('next pages');
  await page.keyboard.press('Enter'); await expect.poll(() => asked).toBeGreaterThanOrEqual(before + 2);
  expect(await shown(page)).toEqual(here);
  await page.unroute(CURSOR); await expect(next(page)).toHaveText('Try again');
  await page.keyboard.press('Enter');
  await expect(place(page)).toContainText('Pages 41–42 of'); await expect(page.locator('.book').getByRole('alert')).toHaveCount(0);
  await expect(next(page)).toHaveText('Next'); await expect(next(page)).toBeFocused();
  const seen = new Set<string>();
  for (let i = 0; i < 80; i++) { for (const id of await shown(page)) seen.add(id); if (await next(page).getAttribute('aria-disabled') === 'true') break; await next(page).click(); await expect(next(page)).not.toHaveAttribute('aria-busy', 'true'); }
  await expect(place(page)).toContainText('Page 145 of 145'); expect(seen.size).toBe(145 - 40);
  expect(errors).toEqual([]);
  await context.close();
});

test('while the next pages are on their way Next says so, and however often it is pressed the book turns once', async ({ browser }) => {
  await seed(125);
  const { context, page } = await visitor(browser, { reducedMotion: 'reduce' });
  let release = () => {}; const held = new Promise<void>((r) => { release = r; });
  let asked = 0; await page.route(CURSOR, async (route) => { asked++; await held; await route.continue(); });
  await turnTo(page, 'Pages 39–40 of');
  for (let i = 0; i < 3; i++) await next(page).click();
  await expect(next(page)).toHaveAttribute('aria-busy', 'true'); await expect(next(page)).toHaveText('Loading');
  expect(asked).toBe(1);
  release();
  await expect(place(page)).toContainText('Pages 41–42 of'); await page.waitForTimeout(300);
  await expect(place(page)).toContainText('Pages 41–42 of');
  await context.close();
});

test('deep in the book, what others publish and hide never moves the page being read', async ({ browser }) => {
  await seed(125);
  const { context, page } = await visitor(browser, { reducedMotion: 'reduce' }), admin = await visitor(browser);
  await makeAdmin(await register(admin.page)); await ready(admin.page);
  const old = (await api(page, 'GET', '/api/graffiti?limit=100')).body.entries.slice(0, 3).map((e: { id: string }) => e.id);
  await turnTo(page, 'Pages 113–114 of'); // past the hundredth entry
  const here = await shown(page); expect(here).toHaveLength(2);
  const total = async () => Number((await place(page).textContent())!.split(' of ')[1]);
  const pages = await total();
  for (let i = 0; i < 4; i++) await api(admin.page, 'POST', '/api/graffiti', { key: crypto.randomUUID(), title: `Live ${i}`, art: { v: 1, strokes: [{ ink: 0, nib: 1, points: [0.5, 0.5, 0.5] }] } });
  await expect.poll(total).toBe(pages + 4); // a sticker to a page
  expect(await shown(page)).toEqual(here);
  for (const id of old) await api(admin.page, 'PATCH', `/api/graffiti/${id}`, { hidden: true });
  await expect.poll(total).toBe(pages + 1); await page.waitForTimeout(500);
  // Three fewer before it: the mark being read stays in view, on the spread its page number now belongs to.
  expect(await shown(page)).toContain(here[0]);
  await context.close(); await admin.context.close();
});

test('ink that fails to arrive says so on the page, and Try again brings it to the page and the pot', async ({ browser }) => {
  const member = await visitor(browser); await register(member.page);
  const id = await publish(member.page, 'Faint'); await api(member.page, 'PUT', `/api/graffiti/${id}/placement`);
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } }), page = await context.newPage();
  let asked = 0; await page.route(INK, (route) => { asked++; return route.fulfill(AWAY); });
  await ready(page);
  const again = piece(page, id).getByRole('button', { name: /try again/i });
  await expect(again).toBeVisible(); await expect(piece(page, id)).toContainText('didn’t load');
  expect(await marks(page)).toBe(0); await expect(placed(page, id)).toBeVisible(); // it is on the pot: only its ink is missing
  await page.unroute(INK);
  await again.focus(); await page.keyboard.press('Enter');
  await expect(again).toHaveCount(0);
  await expect.poll(() => marks(page)).toBe(1);
  expect(await piece(page, id).locator('canvas').evaluate((c: HTMLCanvasElement) => { const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) n++; return n; })).toBeGreaterThan(500);
  expect(asked).toBeLessThan(6);
  await member.context.close(); await context.close();
});

test('a mark on the pot whose ink is missing can be mended without finding its page', async ({ browser }) => {
  const [deep] = await seed(1); await seed(30, 2);
  const member = await visitor(browser); await register(member.page); await api(member.page, 'PUT', `/api/graffiti/${deep}/placement`);
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } }), page = await context.newPage();
  await page.route(INK, (route) => (route.request().url().includes(deep) ? route.fulfill(AWAY) : route.continue()));
  await ready(page); await expect(piece(page, deep)).toHaveCount(0);
  await expect(page.locator('.book').getByText(/on the teapot didn’t load/)).toBeVisible();
  await page.unroute(INK); await page.locator('.book-note').getByRole('button', { name: 'Try again' }).click();
  await expect.poll(() => marks(page)).toBe(1); await expect(page.locator('.book-note')).toHaveCount(0);
  await member.context.close(); await context.close();
});

test('while ink is on its way the page says so, and each drawing is asked for once', async ({ browser }) => {
  const ids = await seed(6);
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } }), page = await context.newPage();
  const asked: string[] = []; let release = () => {}; const held = new Promise<void>((r) => { release = r; });
  await page.route(INK, async (route) => { asked.push(...new URL(route.request().url()).searchParams.get('ids')!.split(',')); await held; await route.continue(); });
  await ready(page);
  await expect(piece(page, ids[5]).locator('.plate-note')).toContainText('Loading');
  await next(page).click(); await page.locator('.book-nav button').first().click(); await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await page.waitForTimeout(400);
  expect(asked.length).toBe(new Set(asked).size);
  release(); await expect(page.locator('.plate-note').getByText('Loading')).toHaveCount(0);
  await context.close();
});

test('a book that can’t be refreshed offers to try again', async ({ browser }) => {
  const { context, page } = await visitor(browser);
  await page.route('**/api/graffiti?**', (route) => route.fulfill(AWAY));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  const alert = page.locator('.book').getByRole('alert'); await expect(alert).toContainText('can’t be reached');
  await seed(1);
  await page.unroute('**/api/graffiti?**'); await alert.getByRole('button', { name: 'Try again' }).click();
  await expect(alert).toHaveCount(0); await expect(page.locator('.piece', { hasText: 'Seed 1' })).toBeVisible();
  await context.close();
});

test('an old answer never brings back a mark that was taken off meanwhile', async ({ browser }) => {
  const { context, page } = await visitor(browser);
  await makeAdmin(await register(page)); await ready(page);
  const id = await publish(page, 'Stale'); await add(page, id).click(); await expect(placed(page, id)).toBeVisible();
  await page.waitForTimeout(1200);
  // A read that left before the mark came off answers long after it.
  let late = true; await page.route('**/api/graffiti?**', async (route) => { if (!late) return route.continue(); late = false; const old = await route.fetch(); await new Promise((r) => setTimeout(r, 900)); await route.fulfill({ response: old }); });
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await page.waitForTimeout(150);
  await (await lookAfter(page, id)).getByRole('button', { name: /take off/i }).click();
  await expect(add(page, id)).toBeVisible();
  for (let i = 0; i < 12; i++) { await page.waitForTimeout(100); expect(await placed(page, id).count()).toBe(0); }
  await context.close();
});

// UI-07: without the model (or without WebGL) the page shows a still of the same pot and keeps the three actions.
test('a model that fails to load leaves a still of the pot and three working buttons, out of the turntable’s tab order', async ({ page }) => {
  await page.route('**/models/teapot.glb', (route) => route.abort());
  await page.goto('/'); await page.waitForSelector('.stage[data-status="failed"]');
  const still = page.locator('.stage img.still');
  await expect(still).toBeVisible(); await expect(still).toHaveAttribute('alt', '');
  expect(await still.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  await expect(page.locator('.turntable')).not.toHaveAttribute('tabindex');
  for (const name of [/^tea timer/i, /^join the line/i, /^last five/i]) {
    await page.getByRole('button', { name }).click(); await expect(page.getByRole('dialog')).toBeVisible(); await page.keyboard.press('Escape');
  }
});
