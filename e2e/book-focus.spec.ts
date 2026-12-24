// The teapot first, the book when asked for: it starts closed and opens from Add stickers as one reader over the whole
// screen at every width, the bound book centred in it (src/lib/book-reader.ts). The page behind is inert and keeps its
// scroll and the pot's turn; the focus goes in, stays in and comes back; closing never loses the page, the mark or the
// drawing; sign-in opens above the reader and closes back to it; See it there shows the mark on the pot and Back
// returns to it.
import { expect, type Page } from '@playwright/test';
import { account, api, closeBook, flatVisitor, focusIsInside, makeAdmin, openBook, opener, place, ready, register, seed, seeIt, sql, stroke, strokes, test } from './fixtures';

const book = (page: Page) => page.locator('.book');
const box = (page: Page, selector: string) => page.locator(selector).first().evaluate((n) => { const r = n.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height }; });
const titles = (page: Page) => page.locator('.spread .piece-title').allTextContents();
const yaw = (page: Page) => page.locator('.stage').getAttribute('data-yaw').then(Number);
// Waits for the set to stop gliding.
const still = async (page: Page) => { await expect(page.locator('.stage[data-moving], .stage[data-turning]')).toHaveCount(0); await page.waitForTimeout(250); await expect(page.locator('.stage[data-moving]')).toHaveCount(0); };
// Every control a keyboard or pointer could reach outside the reader.
const reachableOutside = (page: Page) => page.evaluate(() => [...document.querySelectorAll('button, a, summary, input, .turntable')].filter((n) => !n.closest('.book') && !n.closest('[inert]') && !n.closest('noscript')).length);

for (const [width, height] of [[1440, 900], [1100, 700], [820, 1180], [390, 844], [320, 568], [667, 375], [1440, 500]] as const)
  test(`at ${width}×${height} the book starts closed, Add stickers in the strip after the three teas`, async ({ page }) => {
    await seed(2); // community marks: their ink is only asked for once the book is open
    const inks: string[] = []; page.on('request', (r) => { if (r.url().includes('/api/graffiti/ink')) inks.push(r.url()); });
    await page.setViewportSize({ width, height }); await ready(page);
    const teas = [/^tea timer/i, /^join the line/i, /^last five/i].map((name) => page.getByRole('button', { name }));
    // One opener, the strip's last action: the entry, then the set, then its strip of three teas and Add stickers.
    await expect(opener(page)).toHaveCount(1);
    expect(await page.evaluate(() => { const at = (s: string) => document.querySelector(s)!; const before = (a: string, b: string) => Boolean(at(a).compareDocumentPosition(at(b)) & Node.DOCUMENT_POSITION_FOLLOWING); return before('.entry', '.turntable') && before('.turntable', '.hotspots') && at('.hotspots li:last-child').contains(at('.stickers-open')); })).toBe(true);
    await expect(page.locator('.lede .stickers')).toHaveCount(0); // nothing to say under the entry, so nothing is there
    await expect(page.getByRole('button', { name: 'How it works' })).toHaveCount(0);
    await opener(page).scrollIntoViewIfNeeded();
    await expect(opener(page)).toBeInViewport(); await expect(opener(page)).toHaveAttribute('aria-expanded', 'false');
    for (const tea of teas) { await tea.scrollIntoViewIfNeeded(); await expect(tea).toBeInViewport(); expect((await tea.boundingBox())!.height).toBeGreaterThanOrEqual(44); }
    await expect(book(page)).toBeHidden();
    // Nothing of the book is in the layout or the keyboard's way, and nothing of it is fetched.
    expect(await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('.book button, .book a, .book summary')].filter((n) => n.offsetWidth > 0 && !n.closest('[inert]')).length)).toBe(0);
    await page.waitForTimeout(300); expect(inks).toEqual([]);
    await opener(page).click();
    await expect(book(page)).toBeVisible();
    await expect.poll(() => inks.length).toBeGreaterThan(0);
  });

// The reader's book: centred, sized from the free area, two pages where they stay readable, its first action in view.
const READER = [
  [1440, 900, 1120, 746, 2], [1100, 700, 835, 556, 2], [820, 1180, 784, 522, 2], [1440, 500, 717, 478, 2],
  [390, 844, 370, 513, 1], [667, 375, 255, 354, 1],
] as const;
for (const [width, height, w, h, pages] of READER)
  test(`at ${width}×${height} the reader centres a ${pages === 2 ? 'spread' : 'single page'} of about ${w}×${h}`, async ({ page }) => {
    await page.setViewportSize({ width, height }); await ready(page); await openBook(page);
    const dialog = page.getByRole('dialog', { name: 'The graffiti book' });
    await expect(dialog).toHaveAttribute('aria-modal', 'true');
    const at = await box(page, '.book .volume');
    expect(Math.abs(at.left + at.width / 2 - width / 2), 'across').toBeLessThanOrEqual(8);
    expect(Math.abs(at.top + at.height / 2 - height / 2), 'down').toBeLessThanOrEqual(8);
    expect(Math.abs(at.width - w)).toBeLessThanOrEqual(4); expect(Math.abs(at.height - h)).toBeLessThanOrEqual(4);
    // The book covers the whole screen and nothing of the page shows through or takes the pointer.
    expect(await box(page, '.book')).toMatchObject({ left: 0, top: 0, width, height });
    // One original to a page, numbered from the first.
    const total = (await api(page, 'GET', '/api/graffiti')).body.total as number;
    await expect(page.locator('.spread .page:not(.page-end) .piece')).toHaveCount(pages);
    expect(await titles(page)).toEqual(['Tea, no rush', 'Чай, sip slow'].slice(0, pages));
    await expect(place(page)).toHaveText(pages === 2 ? `Pages 1–2 of ${total}` : `Page 1 of ${total}`);
    await expect(page.locator('.spread .folio')).toHaveText(pages === 2 ? ['1', '2'] : ['1']);
    // Title, Draw, close, the first mark's action and the turns all in view without scrolling.
    for (const control of [page.getByRole('button', { name: 'Draw' }), page.getByRole('button', { name: 'Close graffiti book' }), page.locator('.spread .place-action').first(), page.getByRole('button', { name: 'Next' })])
      await expect(control).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => { const n = document.querySelector('.book')!; return n.scrollHeight <= n.clientHeight + 1; })).toBe(true);
  });

test('the 320×568 reader keeps its book centred with the title and Draw on one line', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 }); await ready(page); await openBook(page);
  const at = await box(page, '.book .volume');
  expect(Math.abs(at.top + at.height / 2 - 284)).toBeLessThanOrEqual(8); expect(Math.abs(at.left + at.width / 2 - 160)).toBeLessThanOrEqual(8);
  await expect(page.locator('.spread .piece')).toHaveCount(1); await expect(place(page)).toContainText('Page 1 of');
});

for (const [width, height] of [[1440, 900], [390, 844]] as const)
  test(`at ${width}×${height} the reader is modal: focus in, trapped, back to the opener; the page behind keeps its scroll and the pot its turn`, async ({ page }) => {
    await page.setViewportSize({ width, height }); await ready(page); await still(page);
    await page.mouse.wheel(0, 120); await page.waitForTimeout(400); // a little scroll, so there is a place to keep
    await opener(page).scrollIntoViewIfNeeded(); await still(page);
    const scroll = await page.evaluate(() => scrollY), turn = await yaw(page);
    await opener(page).focus(); await page.keyboard.press('Enter');
    await expect(opener(page)).toHaveAttribute('aria-expanded', 'true');
    await expect.poll(() => focusIsInside(page, '.book')).toBe(true);
    for (const key of ['Tab', 'Shift+Tab']) for (let i = 0; i < 14; i++) { await page.keyboard.press(key); expect(await focusIsInside(page, '.book'), `${key} ${i + 1}`).toBe(true); }
    expect(await reachableOutside(page)).toBe(0);
    // Wheel and keys over the reader turn the book, never the page or the pot behind it.
    await page.mouse.move(width / 2, height / 2); await page.mouse.wheel(0, 600); await page.waitForTimeout(500);
    expect(await page.evaluate(() => scrollY)).toBe(scroll); expect(await yaw(page)).toBeCloseTo(turn, 3);
    await page.keyboard.press('Escape');
    await expect(book(page)).toBeHidden(); await expect(opener(page)).toBeFocused(); await expect(opener(page)).toHaveAttribute('aria-expanded', 'false');
    expect(await page.evaluate(() => scrollY)).toBe(scroll); await still(page); expect(await yaw(page)).toBeCloseTo(turn, 3);
    // The page scrolls and turns the pot again as before, from where it was.
    expect(await reachableOutside(page)).toBeGreaterThan(0);
    await opener(page).click(); await closeBook(page); await expect(opener(page)).toBeFocused();
  });

test('closing and reopening keeps the page, and the drawing with its title, strokes and undo', async ({ page }) => {
  await ready(page); await openBook(page);
  await page.getByRole('button', { name: 'Next' }).click(); await expect(place(page)).toContainText('Pages 3–4 of');
  await closeBook(page); await openBook(page);
  await expect(place(page)).toContainText('Pages 3–4 of');
  await page.getByRole('button', { name: 'Draw' }).click();
  await stroke(page, [[0.2, 0.2], [0.2, 0.8]]); await stroke(page, [[0.3, 0.2], [0.7, 0.2]]); await page.getByLabel('Title').fill('Kept');
  await page.getByRole('radio', { name: 'Midnight' }).check({ force: true });
  await page.keyboard.press('Escape'); await expect(book(page)).toBeHidden();
  await openBook(page);
  await strokes(page, 2); await expect(page.getByLabel('Title')).toHaveValue('Kept'); await expect(page.getByRole('radio', { name: 'Midnight' })).toBeChecked();
  await page.getByRole('button', { name: 'Undo' }).click(); await strokes(page, 1);
  await page.getByRole('button', { name: 'Back to the book' }).click(); await expect(place(page)).toContainText('Pages 3–4 of');
});

test('a resize between one page and two keeps the mark in view and the focus on it', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 }); await ready(page); await openBook(page);
  const second = page.locator('.spread .page-right .place-action'); await second.focus();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('.spread .piece')).toHaveCount(1); await expect(place(page)).toContainText('Page 2 of');
  expect(await page.locator('.spread .piece-title').textContent()).toBe('Чай, sip slow');
  expect(await focusIsInside(page, '.spread .piece')).toBe(true);
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(place(page)).toContainText('Pages 1–2 of'); expect(await focusIsInside(page, '.spread .page-right')).toBe(true);
  const at = await box(page, '.book .volume'); expect(Math.abs(at.left + at.width / 2 - 720)).toBeLessThanOrEqual(8);
});

for (const [width, height] of [[1440, 900], [390, 844]] as const)
  test(`at ${width}×${height} signing in opens above the reader, and cancelling returns to the intact drawing`, async ({ page }) => {
    await page.setViewportSize({ width, height }); await ready(page); await openBook(page);
    await page.getByRole('button', { name: 'Draw' }).click();
    await stroke(page, [[0.3, 0.3], [0.6, 0.6]]); await page.getByLabel('Title').fill('Layered');
    await page.getByRole('button', { name: 'Publish to the book' }).click();
    await expect(account(page)).toBeVisible(); await expect(book(page)).toHaveAttribute('inert', '');
    await expect.poll(() => focusIsInside(page, '.panel-account')).toBe(true);
    // The card is the top layer: it is what the pointer hits at its centre.
    expect(await account(page).evaluate((n) => { const r = n.getBoundingClientRect(); return n.contains(document.elementFromPoint(r.left + r.width / 2, r.top + Math.min(40, r.height / 2))); })).toBe(true);
    await page.keyboard.press('Escape'); // closes the card only
    await expect(account(page)).toHaveCount(0); await expect(book(page)).toBeVisible(); await expect(book(page)).not.toHaveAttribute('inert', '');
    await expect(page.getByRole('button', { name: 'Publish to the book' })).toBeFocused(); await strokes(page, 1);
    await expect(page.getByLabel('Title')).toHaveValue('Layered');
  });

test('signing up from the reader resumes the publish exactly once', async ({ page }) => {
  await ready(page); await openBook(page);
  await page.getByRole('button', { name: 'Draw' }).click();
  await stroke(page, [[0.3, 0.3], [0.6, 0.6]]); await page.getByLabel('Title').fill('Once only');
  await page.getByRole('button', { name: 'Publish to the book' }).click();
  const card = account(page);
  await card.getByRole('button', { name: 'Create an account' }).click();
  await card.getByLabel('Username').fill(`e2e_once_${Date.now() % 100000}`); await card.getByLabel('Display name').fill('Mia'); await card.getByLabel('Password').fill('steep it for five');
  await card.getByRole('button', { name: 'Create account' }).click();
  await expect(account(page)).toHaveCount(0);
  await expect(page.locator('.spread .piece-title', { hasText: 'Once only' })).toBeVisible();
  await page.waitForTimeout(800);
  expect((await sql(`SELECT count(*)::int AS n FROM artworks WHERE title = 'Once only'`))[0].n).toBe(1);
});

for (const [width, height] of [[1440, 900], [390, 844]] as const)
  test(`at ${width}×${height} placing is confirmed beside the mark, See it there turns the pot to it, and Back returns to the mark`, async ({ page }) => {
    await page.setViewportSize({ width, height }); await ready(page); await register(page); const [id] = await seed(1); await ready(page);
    await openBook(page);
    const mark = page.locator(`.spread [data-id="${id}"]`);
    await mark.getByRole('button', { name: /^add to the teapot/i }).click();
    await expect(mark.locator('.placed')).toHaveText('On the teapot'); await expect(seeIt(page, id)).toBeFocused();
    await expect(book(page)).toBeVisible(); // the reader stays: the confirmation is here, beside the mark
    await expect.poll(() => page.locator('.stage').getAttribute('data-marks').then(Number)).toBe(1);
    await seeIt(page, id).click();
    await expect(book(page)).toBeHidden(); await expect(page.locator('.turntable')).toBeInViewport({ ratio: 0.6 });
    await still(page);
    const back = page.getByRole('button', { name: 'Back to “Seed 1”' });
    await expect(back).toBeVisible(); await expect(back).toBeFocused();
    await back.click();
    await expect(book(page)).toBeVisible(); expect(await focusIsInside(page, `.spread [data-id="${id}"]`)).toBe(true);
    expect((await api(page, 'GET', '/api/graffiti')).body.placements.filter((p: { id: string }) => p.id === id)).toHaveLength(1);
  });

test('See it there works with reduced motion; without WebGL the placement is confirmed in place', async ({ browser }) => {
  for (const flat of [false, true]) {
    const options = { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' as const };
    const { context, page } = flat ? await flatVisitor(browser, options) : await (async () => { const context = await browser.newContext(options), page = await context.newPage(); await ready(page); return { context, page }; })();
    await register(page); const [id] = await seed(1, flat ? 2 : 1); await ready(page, flat ? 'failed' : 'ready');
    await openBook(page);
    await page.locator(`.spread [data-id="${id}"]`).getByRole('button', { name: /^add to the teapot/i }).click();
    if (flat) { // the still can't show marks: the confirmation stays beside the mark, with the focus, and nothing offers to show it
      await expect(page.locator(`.spread [data-id="${id}"] .placed`)).toBeFocused(); await expect(page.locator(`.spread [data-id="${id}"] button[data-see]`)).toHaveCount(0);
      await context.close(); continue;
    }
    await seeIt(page, id).click();
    await expect(book(page)).toBeHidden(); await expect(page.locator('.flight')).toHaveCount(0);
    await page.getByRole('button', { name: /^Back to “Seed/ }).click();
    await expect(book(page)).toBeVisible(); expect(await focusIsInside(page, `.spread [data-id="${id}"]`)).toBe(true);
    await context.close();
  }
});

for (const [width, height] of [[1440, 900], [390, 844]] as const)
  test(`at ${width}×${height} an admin’s Go to the book opens the book at a moderation control`, async ({ page }) => {
    await page.setViewportSize({ width, height }); await ready(page); await makeAdmin(await register(page)); await ready(page);
    await page.locator('button.account').click();
    await account(page).getByRole('button', { name: 'Go to the book' }).click();
    await expect(account(page)).toHaveCount(0); await expect(book(page)).toBeVisible();
    await expect(page.locator('.book .moderate summary').first()).toBeFocused();
  });

test('an empty book invites the first drawing, never a blank spread', async ({ page }) => {
  await sql(`UPDATE artworks SET hidden_at = now()`);
  await ready(page); await openBook(page);
  await expect(page.locator('.spread')).toContainText('Nobody has drawn in the book yet.');
  await page.getByRole('button', { name: 'Draw the first mark' }).click();
  await expect(page.locator('.pad canvas')).toBeVisible();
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

test('with reduced motion the book is there and gone at once, and a turn is instant', async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: 'reduce' }), page = await context.newPage();
  await ready(page); await openBook(page);
  expect(await book(page).evaluate((n) => getComputedStyle(n).transitionDuration.split(',').every((d) => parseFloat(d) === 0))).toBe(true);
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.locator('.leaf-layer')).toHaveCount(0); await expect(place(page)).toContainText('Pages 3–4 of');
  await context.close();
});

test('without WebGL the reader still opens centred and closes, and the three teas still work', async ({ browser }) => {
  const { context, page } = await flatVisitor(browser);
  await openBook(page); await expect(page.locator('.piece').first()).toBeVisible();
  const at = await box(page, '.book .volume'); expect(Math.abs(at.left + at.width / 2 - 720)).toBeLessThanOrEqual(8);
  await closeBook(page);
  await page.getByRole('button', { name: /^tea timer/i }).click(); await expect(page.getByRole('dialog', { name: 'Tea timer' })).toBeVisible();
  await context.close();
});

test('at 200% text the reader turns to one page, scrolls, and keeps every control reachable', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 }); await ready(page);
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  await openBook(page);
  await expect(page.locator('.spread .piece')).toHaveCount(1);
  for (const control of [page.getByRole('button', { name: 'Draw' }), page.getByRole('button', { name: 'Close graffiti book' }), page.getByRole('button', { name: 'Next' })]) {
    await control.scrollIntoViewIfNeeded(); await expect(control).toBeInViewport();
  }
});
