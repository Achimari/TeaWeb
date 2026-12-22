// The teapot first, the book when asked for: it starts closed, opens from Add stickers into the reading column beside
// the pot on wide screens (a disclosure) and as a modal sheet on narrow ones, and closing it never loses the page,
// the mark or the drawing.
import { expect, type Page } from '@playwright/test';
import { account, api, focusIsInside, makeAdmin, openBook, opener, ready, register, seed, stroke, strokes, test } from './fixtures';

const book = (page: Page) => page.locator('.book');
const closeBook = (page: Page) => page.getByRole('button', { name: 'Close graffiti book' });
const box = (page: Page, selector: string) => page.locator(selector).first().evaluate((n) => { const r = n.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }; });
const pins = (page: Page) => page.locator('.hotspot-pin').evaluateAll((all) => all.map((n) => { const r = n.getBoundingClientRect(); return { x: r.left, y: r.top }; }));
const potWidth = (page: Page) => page.locator('.stage').getAttribute('data-pot').then(Number);
// Waits for the set to stop gliding.
const still = async (page: Page) => { await expect(page.locator('.stage[data-moving], .stage[data-turning]')).toHaveCount(0); await page.waitForTimeout(250); await expect(page.locator('.stage[data-moving]')).toHaveCount(0); };

for (const [width, height] of [[1440, 900], [1100, 700], [820, 1180], [390, 844], [320, 568]] as const)
  test(`at ${width}×${height} the book starts closed, Add stickers beside the pot and the three teas in reading order`, async ({ page }) => {
    await seed(2); // community marks: their ink is only asked for once the book is open
    const inks: string[] = []; page.on('request', (r) => { if (r.url().includes('/api/graffiti/ink')) inks.push(r.url()); });
    await page.setViewportSize({ width, height }); await ready(page);
    const teas = [/^tea timer/i, /^join the line/i, /^the first five/i].map((name) => page.getByRole('button', { name }));
    // The entry, the set, Add stickers, then the teas. All in the first view, except on the smallest phone, where the
    // page scrolls in that same order.
    expect(await page.evaluate(() => { const at = (s: string) => document.querySelector(s)!; const before = (a: string, b: string) => Boolean(at(a).compareDocumentPosition(at(b)) & Node.DOCUMENT_POSITION_FOLLOWING); return before('.entry', '.scene') && before('.scene', '.stickers-open') && before('.stickers-open', '.hotspots'); })).toBe(true);
    if (height < 600) await teas[2].scrollIntoViewIfNeeded();
    await expect(opener(page)).toBeInViewport(); await expect(opener(page)).toHaveAttribute('aria-expanded', 'false');
    for (const tea of teas) await expect(tea).toBeInViewport();
    await expect(book(page)).toBeHidden();
    // Nothing of the book is in the layout or the keyboard's way, and nothing of it is fetched.
    expect(await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.book button, .book a, .book summary')].filter((n) => n.offsetWidth > 0 && !n.closest('[inert]')).length)).toBe(0);
    await page.waitForTimeout(300); expect(inks).toEqual([]);
    await opener(page).click();
    await expect(book(page)).toBeVisible();
    await expect.poll(() => inks.length).toBeGreaterThan(0);
  });

for (const [width, height] of [[1440, 900], [1100, 700]] as const)
  test(`at ${width}×${height} the book opens in the reading column, clear of the pot, the cup and every tea control`, async ({ page }) => {
    await page.setViewportSize({ width, height }); await ready(page); await still(page);
    const closed = await pins(page), size = await potWidth(page);
    await opener(page).focus(); await page.keyboard.press('Enter');
    await expect(opener(page)).toHaveAttribute('aria-expanded', 'true'); await expect(opener(page)).toBeFocused(); // a disclosure: the focus stays
    await expect(book(page)).not.toHaveAttribute('aria-modal');
    await still(page);
    const panel = await box(page, '.book');
    expect(panel.width).toBeGreaterThanOrEqual(Math.min(360, 0.4 * width) - 1); expect(panel.width).toBeLessThanOrEqual(Math.max(480, 0.4 * width) + 1);
    expect(panel.width).toBeLessThanOrEqual(0.4 * width + 1);
    // It takes the entry's place at the left; the set stays exactly where it was, at the same size.
    const open = await pins(page);
    expect(Math.abs(await potWidth(page) - size) / size, `the pot was ${size}px wide`).toBeLessThanOrEqual(0.03);
    for (const pin of open) expect(pin.x).toBeGreaterThan(panel.right);
    open.forEach((p, i) => { expect(Math.abs(p.x - closed[i].x)).toBeLessThanOrEqual(2); expect(Math.abs(p.y - closed[i].y)).toBeLessThanOrEqual(2); });
    const sticker = await box(page, '.stickers-open'); expect(sticker.left).toBeGreaterThanOrEqual(panel.right);
    for (const name of [/^tea timer/i, /^join the line/i, /^the first five/i]) {
      const button = page.getByRole('button', { name }), hit = await button.evaluate((node) => { const r = node.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest('button') === node; });
      expect(hit, `${name} is what the pointer hits`).toBe(true);
      expect((await button.boundingBox())!.x).toBeGreaterThanOrEqual(panel.right);
    }
    await expect(page.getByRole('button', { name: 'Draw' })).toBeVisible(); await expect(closeBook(page)).toBeVisible();
    // Tab goes on into the book; Escape inside it closes it and gives the focus back to the opener.
    await page.keyboard.press('Tab'); expect(await focusIsInside(page, '.book')).toBe(true);
    await page.keyboard.press('Escape');
    await expect(book(page)).toBeHidden(); await expect(opener(page)).toBeFocused(); await expect(opener(page)).toHaveAttribute('aria-expanded', 'false');
    await still(page);
    const back = await pins(page); back.forEach((p, i) => { expect(Math.abs(p.x - closed[i].x)).toBeLessThanOrEqual(2); expect(Math.abs(p.y - closed[i].y)).toBeLessThanOrEqual(2); });
  });

test('closing and reopening keeps the page, and the drawing with its title, strokes and undo', async ({ page }) => {
  await ready(page); await openBook(page);
  await page.getByRole('button', { name: 'Next' }).click(); await expect(page.locator('.book-place')).toContainText('Page 2 of');
  await closeBook(page).click(); await openBook(page);
  await expect(page.locator('.book-place')).toContainText('Page 2 of');
  await page.getByRole('button', { name: 'Draw' }).click();
  await stroke(page, [[0.2, 0.2], [0.2, 0.8]]); await stroke(page, [[0.3, 0.2], [0.7, 0.2]]); await page.getByLabel('Title').fill('Kept');
  await page.getByRole('radio', { name: 'Midnight' }).check({ force: true });
  await page.keyboard.press('Escape'); await expect(book(page)).toBeHidden();
  await openBook(page);
  await strokes(page, 2); await expect(page.getByLabel('Title')).toHaveValue('Kept'); await expect(page.getByRole('radio', { name: 'Midnight' })).toBeChecked();
  await page.getByRole('button', { name: 'Undo' }).click(); await strokes(page, 1);
  await page.getByRole('button', { name: 'Back to the book' }).click(); await expect(page.locator('.book-place')).toContainText('Page 2 of');
});

test('a tea panel borrows the book’s place and gives it back without taking the focus', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 }); await ready(page); await openBook(page);
  await page.locator('.hotspot-spout').click();
  await expect(page.getByRole('dialog', { name: 'Tea timer' })).toBeVisible(); await expect(book(page)).toBeHidden();
  await page.keyboard.press('Escape');
  await expect(book(page)).toBeVisible(); await expect(page.locator('.hotspot-spout')).toBeFocused();
  // The opener takes the place back from a tea panel too.
  await page.locator('.hotspot-cup').click(); await opener(page).click();
  await expect(page.getByRole('dialog', { name: 'The first five' })).toHaveCount(0); await expect(book(page)).toBeVisible(); await expect(opener(page)).toBeFocused();
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

  test('the book is a modal sheet: the focus goes in, stays in, and comes back to the opener', async ({ page }) => {
    await ready(page); await opener(page).tap();
    const sheet = page.getByRole('dialog', { name: 'The graffiti book' });
    await expect(sheet).toHaveAttribute('aria-modal', 'true');
    expect(await focusIsInside(page, '.book')).toBe(true);
    for (const key of ['Tab', 'Shift+Tab']) for (let i = 0; i < 12; i++) { await page.keyboard.press(key); expect(await focusIsInside(page, '.book'), `${key} ${i + 1}`).toBe(true); }
    expect(await page.evaluate(() => [...document.querySelectorAll('button, a, .turntable')].filter((n) => !n.closest('.book') && !n.closest('[inert]')).length)).toBe(0);
    // Scrolled to its foot, its close control is still at hand.
    await book(page).evaluate((n) => n.scrollTo(0, n.scrollHeight)); await expect(closeBook(page)).toBeInViewport();
    await page.keyboard.press('Escape');
    await expect(book(page)).toBeHidden(); await expect(opener(page)).toBeFocused();
    await opener(page).tap(); await closeBook(page).tap(); await expect(book(page)).toBeHidden(); await expect(opener(page)).toBeFocused();
  });

  test('signing in from the sheet is one layer at a time, and cancelling returns to the intact drawing', async ({ page }) => {
    await ready(page); await openBook(page); await page.getByRole('button', { name: 'Draw' }).tap();
    await stroke(page, [[0.3, 0.3], [0.6, 0.6]]); await page.getByLabel('Title').fill('Layered');
    await page.getByRole('button', { name: 'Publish to the book' }).tap();
    await expect(account(page)).toBeVisible(); await expect(book(page)).toHaveAttribute('inert', '');
    await page.keyboard.press('Escape');
    await expect(account(page)).toHaveCount(0); await expect(book(page)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Publish to the book' })).toBeFocused(); await strokes(page, 1);
  });

  test('placing from the sheet confirms it there, See it there shows the pot, and Back returns to the mark', async ({ page }) => {
    await ready(page); await register(page); const [id] = await seed(1); await ready(page);
    await openBook(page);
    await page.locator(`[data-id="${id}"]`).getByRole('button', { name: /^add to the teapot/i }).tap();
    await expect(page.locator(`[data-id="${id}"]`).getByRole('button', { name: /^on the teapot/i })).toBeVisible();
    await expect(page.locator('.flight')).toHaveCount(0); // the pot is behind the sheet: nothing flies
    await page.getByRole('button', { name: 'See it there' }).tap();
    await expect(book(page)).toBeHidden(); await expect(page.locator('.scene')).toBeInViewport({ ratio: 0.8 });
    await page.getByRole('button', { name: 'Back to “Seed 1”' }).tap();
    await expect(book(page)).toBeVisible();
    await expect(page.locator(`[data-id="${id}"]`).getByRole('button', { name: /^on the teapot/i })).toBeFocused();
    expect((await api(page, 'GET', '/api/graffiti')).body.placements.filter((p: { id: string }) => p.id === id)).toHaveLength(1);
  });
});

for (const [width, height] of [[1440, 900], [390, 844]] as const)
  test(`at ${width}×${height} an admin’s Go to the book opens the book at a moderation control`, async ({ page }) => {
    await page.setViewportSize({ width, height }); await ready(page); await makeAdmin(await register(page)); await ready(page);
    await page.locator('button.account').click();
    await account(page).getByRole('button', { name: 'Go to the book' }).click();
    await expect(account(page)).toHaveCount(0); await expect(book(page)).toBeVisible();
    await expect(page.locator('.book .moderate summary').first()).toBeFocused();
  });

test('with the book closed, ink missing from the pot is told beside it and Try again mends it', async ({ browser }) => {
  const member = await browser.newContext(), them = await member.newPage(); await ready(them); await register(them);
  const [id] = await seed(1); expect((await api(them, 'PUT', `/api/graffiti/${id}/placement`)).status).toBe(200);
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } }), page = await context.newPage();
  await page.route('**/api/graffiti/ink?**', (route) => route.fulfill({ status: 503, json: { error: 'The book can’t be reached right now.' } }));
  await ready(page);
  const note = page.locator('.pot-note'); await expect(note).toContainText('on the teapot didn’t load');
  await page.unroute('**/api/graffiti/ink?**'); await note.getByRole('button', { name: 'Try again' }).click();
  await expect(note).toHaveCount(0); await expect.poll(() => page.locator('.stage').getAttribute('data-marks').then(Number)).toBe(1);
  await expect(opener(page)).toBeFocused();
  await context.close(); await member.close();
});

test('a resize across the breakpoint turns the sheet into the reading column and back', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await ready(page); await openBook(page);
  await expect(book(page)).toHaveAttribute('aria-modal', 'true');
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(book(page)).not.toHaveAttribute('aria-modal'); await expect(page.locator('.stage')).not.toHaveAttribute('inert');
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(book(page)).toHaveAttribute('aria-modal', 'true');
});

test('with reduced motion the book is there and gone at once', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' }), page = await context.newPage();
  await ready(page); await openBook(page);
  expect(await book(page).evaluate((n) => getComputedStyle(n).transitionDuration.split(',').every((d) => parseFloat(d) === 0))).toBe(true);
  await context.close();
});

test('without WebGL the book still opens and closes, and the three teas still work', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } }), page = await context.newPage();
  await page.addInitScript(() => { const real = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) { return kind.startsWith('webgl') ? null : (real as (...a: unknown[]) => unknown).call(this, kind, ...rest); } as typeof real; });
  await ready(page, 'failed');
  await openBook(page); await expect(page.locator('.piece').first()).toBeVisible();
  const panel = await box(page, '.book'), row = await box(page, '.hotspots');
  expect(row.left).toBeGreaterThanOrEqual(panel.right);
  await closeBook(page).click(); await expect(book(page)).toBeHidden();
  await context.close();
});
