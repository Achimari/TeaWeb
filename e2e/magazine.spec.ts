// The magazine: one dictionary entry set as real serif text beside the sculpture, Add stickers as the way into
// the book, and scrolling that turns the pot (wheel over the set where the page fits; the page's own scroll where
// it doesn't), never both at once and never when something else scrolled the page.
import { expect, type CDPSession, type Page } from '@playwright/test';
import { account, add, newName, openBook, opener, PASSWORD, placed, ready, sql, test } from './fixtures';

const DEFINITION = 'a hot beverage made by infusing the dried crushed leaves of the tea plant in boiling water.\nthe ultimate comfort drink.';
const yaw = (page: Page) => page.locator('.stage').getAttribute('data-yaw').then(Number);
// The turn once it has stopped: two reads a beat apart agree.
async function rest(page: Page) {
  let last = NaN;
  for (let i = 0; i < 50; i++) { await page.waitForTimeout(120); const now = await yaw(page); if (now === last) return now; last = now; }
  throw new Error('The pot never stopped turning');
}
const scrollY = (page: Page) => page.evaluate(() => window.scrollY);
const TURN_PER_PIXEL = (Math.PI * 2) / 1400; // src/lib/rotation.ts

for (const [width, height] of [[1440, 900], [390, 844], [320, 568]] as const)
  test(`at ${width}×${height} the entry is live serif text, set like the print, that fits its tracks`, async ({ page }) => {
    await page.setViewportSize({ width, height }); await ready(page); await page.evaluate(() => document.fonts.ready);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tea.');
    await expect(page.locator('.pron')).toHaveText('[tee] noun.');
    const found = await page.evaluate(() => {
      const h1 = document.querySelector('.headword')!, def = document.querySelector<HTMLElement>('.definition')!, pron = document.querySelector('.pron')!, pos = pron.querySelector('i')!;
      const style = getComputedStyle(h1), family = style.fontFamily.split(',')[0].replaceAll('"', '');
      const text = (node: Element) => { const r = document.createRange(); r.selectNodeContents(node); return r.getBoundingClientRect(); };
      // Where "the ultimate comfort drink." starts: its own line, at the definition's left edge.
      const second = document.createRange(), after = def.querySelector('br')!.nextSibling!; second.setStart(after, 0); second.setEnd(after, 1);
      const entry = document.querySelector('.entry')!.getBoundingClientRect();
      // The whole entry selects as one piece of text, in reading order.
      const selection = getSelection()!; selection.selectAllChildren(document.querySelector('.entry')!); const selected = selection.toString(); selection.removeAllRanges();
      const loaded = (weight: string, fontStyle: string) => [...document.fonts].some((f) => f.family.replaceAll('"', '') === family && f.weight === weight && f.style === fontStyle && f.status === 'loaded');
      return {
        definition: def.innerText, selected, family, fallback: style.fontFamily,
        upright: [h1, def, pron].every((n) => getComputedStyle(n).fontStyle === 'normal'),
        noun: { style: getComputedStyle(pos).fontStyle, weight: getComputedStyle(pos).fontWeight, synthesis: getComputedStyle(pos).fontSynthesis },
        weight: style.fontWeight, selectable: [h1, pron, def].every((n) => getComputedStyle(n).userSelect !== 'none'),
        loaded: { upright: loaded('400', 'normal'), boldItalic: loaded('700', 'italic') },
        rule: { width: getComputedStyle(pron).borderBottomWidth, color: getComputedStyle(pron).borderBottomColor },
        lineStart: Math.abs(second.getBoundingClientRect().left - text(def).left), headword: text(h1), entry: { left: entry.left, right: entry.right },
        sideways: document.documentElement.scrollWidth - innerWidth,
      };
    });
    expect(found.definition).toBe(DEFINITION);
    expect(found.selected.replace(/\s+/g, ' ').trim()).toBe(`Tea. [tee] noun. ${DEFINITION.replace('\n', ' ')}`);
    expect(found.family).toBe('sourceSerif'); // next/font's name for the self-hosted Source Serif 4
    expect(found.fallback).toMatch(/Georgia.*serif$/); // a serif to the end, however the font fails
    expect(found.loaded).toEqual({ upright: true, boldItalic: true }); // both real files, not synthesised styles
    expect(found.upright).toBe(true); expect(found.weight).toBe('400'); expect(found.selectable).toBe(true);
    expect(found.noun).toEqual({ style: 'italic', weight: '700', synthesis: 'none' });
    expect(found.rule.width).toBe('1px'); expect(found.rule.color).toBe('rgb(24, 24, 28)');
    expect(found.lineStart).toBeLessThan(1);
    expect(found.headword.left).toBeGreaterThanOrEqual(0); expect(found.headword.right).toBeLessThanOrEqual(width);
    expect(found.headword.right).toBeLessThanOrEqual(found.entry.right + 2); // its own tracks, clear of the set
    expect(found.sideways).toBe(0);
  });

test('without its fonts the entry falls back whole: same words, nothing cut, no sideways scroll', async ({ page }) => {
  await page.route('**/*.woff2', (route) => route.abort());
  for (const [width, height] of [[1440, 900], [320, 568]] as const) {
    await page.setViewportSize({ width, height }); await ready(page);
    expect(await page.locator('.definition').innerText()).toBe(DEFINITION);
    const fit = await page.evaluate(() => { const r = document.createRange(); r.selectNodeContents(document.querySelector('.headword')!); const b = r.getBoundingClientRect(); return { left: b.left, right: b.right, sideways: document.documentElement.scrollWidth - innerWidth }; });
    expect(fit.left).toBeGreaterThanOrEqual(0); expect(fit.right).toBeLessThanOrEqual(width); expect(fit.sideways).toBe(0);
    expect(await page.locator('.headword').evaluate((n) => getComputedStyle(n).fontFamily)).toMatch(/serif$/); // the fallback is still a serif
    await expect(opener(page)).toBeVisible();
  }
});

// MOT-01: an ordinary swipe over a stacked page turns the pot visibly (the audit measured 5° on a phone and 2° on a
// tablet), with the pot still on screen, and the swipe back undoes it.
for (const [width, height] of [[390, 844], [820, 1180]] as const)
  test(`at ${width}×${height} an ordinary touch swipe turns the pot 20–60° while it stays in view, and back`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: width < 700 }), page = await context.newPage();
    await ready(page); const from = await rest(page);
    const cdp: CDPSession = await context.newCDPSession(page);
    await cdp.send('Input.synthesizeScrollGesture', { x: width / 2, y: height * 0.6, yDistance: -200, gestureSourceType: 'touch', speed: 800 });
    const turned = Math.abs(await rest(page) - from) * 180 / Math.PI;
    expect(turned).toBeGreaterThanOrEqual(20); expect(turned).toBeLessThanOrEqual(60);
    const box = (await page.locator('.turntable').boundingBox())!;
    expect(box.y + box.height / 2).toBeGreaterThan(0); expect(box.y + box.height / 2).toBeLessThan(height); // the pot is in view
    await cdp.send('Input.synthesizeScrollGesture', { x: width / 2, y: height * 0.4, yDistance: 600, gestureSourceType: 'touch', speed: 800 });
    expect(await scrollY(page)).toBe(0); expect(await rest(page)).toBeCloseTo(from, 2);
    await context.close();
  });

test('on a fitted desktop page reduced motion leaves the wheel alone, and the change applies while the page is open', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 }); await ready(page);
  const from = await rest(page), box = (await page.locator('.turntable').boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.mouse.wheel(0, 200); expect(await rest(page)).toBe(from);
  await page.locator('.turntable').focus(); await page.keyboard.press('ArrowRight'); // deliberate turns still work, at once
  expect(await rest(page) - from).toBeCloseTo(Math.PI / 12, 3);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const before = await rest(page); await page.mouse.wheel(0, 200);
  expect(await rest(page) - before).toBeCloseTo(200 * TURN_PER_PIXEL, 3);
});

test('where the page fits, the wheel over the set turns the pot both ways and the page stays put', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 }); await ready(page);
  expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeLessThanOrEqual(0);
  const from = await rest(page), box = (await page.locator('.turntable').boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, 200); const down = await rest(page);
  expect(down - from).toBeCloseTo(200 * TURN_PER_PIXEL, 3); expect(await scrollY(page)).toBe(0);
  await page.mouse.wheel(0, -200); expect(await rest(page)).toBeCloseTo(from, 3);
  // Pinch and ctrl-wheel stay the browser's zoom.
  expect(await page.locator('.turntable').evaluate((n) => { const e = new WheelEvent('wheel', { deltaY: 100, ctrlKey: true, bubbles: true, cancelable: true }); n.dispatchEvent(e); return e.defaultPrevented; })).toBe(false);
  expect(await rest(page)).toBeCloseTo(from, 3);
});

// The fitted spread takes the wheel anywhere over its ordinary content: the definition and the quiet page around it,
// not just the scene. Controls keep theirs.
test('where the page fits, the wheel over the definition or the empty margin turns the pot, and back', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 }); await ready(page);
  const from = await rest(page), definition = (await page.locator('.definition').boundingBox())!, below = (await page.locator('.entry').boundingBox())!;
  for (const [x, y] of [[definition.x + 20, definition.y + definition.height / 2], [below.x + 20, below.y + below.height + 40]] as const) {
    await page.mouse.move(x, y);
    await page.mouse.wheel(0, 200); expect(await rest(page) - from).toBeCloseTo(200 * TURN_PER_PIXEL, 3); expect(await scrollY(page)).toBe(0);
    await page.mouse.wheel(0, -200); expect(await rest(page)).toBeCloseTo(from, 3);
  }
  const button = (await page.getByRole('button', { name: /^last five/i }).boundingBox())!;
  await page.mouse.move(button.x + 5, button.y + 5); await page.mouse.wheel(0, 200); expect(await rest(page)).toBeCloseTo(from, 3);
});

// A few pixels of rounding or incidental overflow are not travel: the wheel still turns the pot by its full distance.
test('a fitted desktop with 3 px of incidental overflow still turns the pot fully under the wheel', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 }); await ready(page);
  await page.addStyleTag({ content: 'html { min-height: calc(100vh + 3px); }' });
  expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBe(3);
  const from = await rest(page), box = (await page.locator('.turntable').boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, 200); expect(await rest(page) - from).toBeCloseTo(200 * TURN_PER_PIXEL, 3);
  await page.mouse.wheel(0, -200); expect(await rest(page)).toBeCloseTo(from, 3);
});

// A landscape phone's compact spread fits the screen, so it keeps a short run of real page travel for a swipe to turn.
test('at 667×375 landscape a vertical touch swipe turns the pot 20–60° while it stays in view, and back', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 667, height: 375 }, hasTouch: true, isMobile: true }), page = await context.newPage();
  await ready(page); const from = await rest(page);
  const range = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  expect(range).toBeGreaterThanOrEqual(120); expect(range).toBeLessThanOrEqual(200);
  const cdp: CDPSession = await context.newCDPSession(page);
  await cdp.send('Input.synthesizeScrollGesture', { x: 333, y: 250, yDistance: -200, gestureSourceType: 'touch', speed: 800 });
  const turned = Math.abs(await rest(page) - from) * 180 / Math.PI;
  expect(turned).toBeGreaterThanOrEqual(20); expect(turned).toBeLessThanOrEqual(60);
  const box = (await page.locator('.turntable').boundingBox())!;
  expect(box.y + box.height / 2).toBeGreaterThan(0); expect(box.y + box.height / 2).toBeLessThan(375);
  await cdp.send('Input.synthesizeScrollGesture', { x: 333, y: 150, yDistance: 600, gestureSourceType: 'touch', speed: 800 });
  expect(await scrollY(page)).toBe(0); expect(await rest(page)).toBeCloseTo(from, 2);
  await context.close();
});

test('on a phone the page scrolls natively and that scroll turns the pot, back again when scrolled back', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }), page = await context.newPage();
  await ready(page); const from = await rest(page);
  // A finger's swipe, as the browser sees one.
  const cdp: CDPSession = await context.newCDPSession(page);
  await cdp.send('Input.synthesizeScrollGesture', { x: 200, y: 300, yDistance: -120, gestureSourceType: 'touch', speed: 600 });
  const down = await rest(page), scrolled = await scrollY(page);
  expect(scrolled).toBeGreaterThan(0);
  expect(down - from).toBeCloseTo(scrolled * TURN_PER_PIXEL, 2); // one path only: the scroll's own distance, not twice
  await cdp.send('Input.synthesizeScrollGesture', { x: 200, y: 300, yDistance: 400, gestureSourceType: 'touch', speed: 600 });
  expect(await scrollY(page)).toBe(0); expect(await rest(page)).toBeCloseTo(from, 2);
  // A mouse wheel over the page does the same.
  await page.mouse.move(200, 200); await page.mouse.wheel(0, 50); await page.waitForTimeout(300);
  expect(await rest(page) - from).toBeCloseTo((await scrollY(page)) * TURN_PER_PIXEL, 2);
  await context.close();
});

test('a jump to the pot, focus finding its place and a panel scrolling inside itself never turn it', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 }); await ready(page); const from = await rest(page);
  // Opening a tea panel brings the set into view above its sheet; closing gives the focus back to the button.
  await page.getByRole('button', { name: /^last five/i }).click(); await expect(page.getByRole('dialog', { name: 'Last five' })).toBeVisible();
  await page.waitForTimeout(800); expect(await scrollY(page)).toBeGreaterThan(0);
  await page.getByRole('dialog').evaluate((n) => n.scrollBy(0, 200));
  await page.keyboard.press('Escape'); await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(await rest(page)).toBe(from);
  // Scrolling the page back to the top by script (as a link to the top would) doesn't either.
  await page.evaluate(() => window.scrollTo({ top: 0 })); await page.waitForTimeout(300);
  expect(await rest(page)).toBe(from);
});

// Just short of the spread (C < 960), the page stacks and scrolls: that scroll turns the pot once, and the open reader
// scrolls only itself, if it scrolls at all.
test('on a wide window just short of the spread the page scrolls and turns the pot once, and the open book scrolls only itself', async ({ page }) => {
  await page.setViewportSize({ width: 1054, height: 600 }); await ready(page); const from = await rest(page); // short enough that the sheet scrolls
  expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBeGreaterThan(0);
  const box = (await page.locator('.turntable').boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + 100); await page.mouse.wheel(0, 120);
  const turned = await rest(page), scrolled = await scrollY(page);
  expect(scrolled).toBeGreaterThan(0); expect(turned - from).toBeCloseTo(scrolled * TURN_PER_PIXEL, 2);
  await openBook(page); await page.waitForTimeout(400);
  const kept = await scrollY(page); // the click brought Add stickers into view first: that scroll is the page's own, and doesn't turn the pot
  expect(await rest(page)).toBe(turned);
  const book = (await page.locator('.book').boundingBox())!, inside = await page.locator('.book').evaluate((n) => n.scrollTop);
  await page.mouse.move(book.x + book.width / 2, book.y + book.height / 2); await page.mouse.wheel(0, 300); await page.waitForTimeout(400);
  if (await page.locator('.book').evaluate((n) => n.scrollHeight > n.clientHeight + 1)) expect(await page.locator('.book').evaluate((n) => n.scrollTop)).toBeGreaterThan(inside);
  expect(await scrollY(page)).toBe(kept); expect(await rest(page)).toBe(turned); // the page and the pot behind the reader stay put
});

test('with reduced motion scrolling is only scrolling, and the keys still turn the pot', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' }), page = await context.newPage();
  await ready(page); const from = await rest(page);
  await page.mouse.move(200, 200); await page.mouse.wheel(0, 60); await page.waitForTimeout(300);
  expect(await scrollY(page)).toBeGreaterThan(0); expect(await rest(page)).toBe(from);
  await page.locator('.turntable').focus(); await page.keyboard.press('ArrowRight');
  expect(await rest(page) - from).toBeCloseTo(Math.PI / 12, 3);
  await context.close();
});

test('Add stickers → a sticker → Add to the teapot: a guest signs up on the way and it goes on once, for everyone', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } }), page = await context.newPage();
  await ready(page);
  await opener(page).click(); await expect(opener(page)).toHaveAttribute('aria-expanded', 'true');
  await add(page, 'original-front').click();
  await expect(account(page)).toContainText('Tea, no rush');
  await account(page).getByRole('button', { name: 'Create an account' }).click();
  await account(page).getByLabel('Username').fill(newName()); await account(page).getByLabel('Display name').fill('Ivy'); await account(page).getByLabel('Password').fill(PASSWORD);
  await page.keyboard.press('Enter');
  await expect(account(page)).toHaveCount(0);
  await expect(placed(page, 'original-front')).toBeVisible(); // On the teapot
  await expect.poll(() => page.locator('.stage').getAttribute('data-marks').then(Number)).toBe(1); // on the pot, behind the reader
  expect(await sql('SELECT count(*)::int AS n FROM placements WHERE artwork_id = $1', ['original-front'])).toEqual([{ n: 1 }]);
  // Closing and reopening keeps the page and the sticker; a reload and another browser show it on the pot.
  await page.getByRole('button', { name: 'Close graffiti book' }).click(); await openBook(page); await expect(placed(page, 'original-front')).toBeVisible();
  const other = await browser.newContext(), them = await other.newPage();
  for (const p of [page, them]) { await ready(p); await expect.poll(() => p.locator('.stage').getAttribute('data-marks').then(Number)).toBe(1); await openBook(p); await expect(placed(p, 'original-front')).toBeVisible(); }
  await context.close(); await other.close();
});
