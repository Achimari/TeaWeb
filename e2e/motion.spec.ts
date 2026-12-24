// What moves, and what happens when something gets in its way: the ink's flight, the turning leaf, the turning pot.
import { expect, type Page } from '@playwright/test';
import { add, api, flatVisitor, makeAdmin, marks, openBook, piece, placed, publish, ready, register, seed, seeIt, sql, test, visitor, closeBook } from './fixtures';

// Stops the page's clock with the mark half way to the pot, so an interruption can only arrive in mid-air.
async function flyHalfWay(page: Page, id: string) {
  await page.evaluate(() => {
    const w = window as unknown as { seen: { gone: number; settled: string[] } }; w.seen = { gone: 0, settled: [] };
    const stage = document.querySelector('.stage')!; stage.removeAttribute('data-settled');
    new MutationObserver((all) => { for (const m of all) for (const n of m.removedNodes) if ((n as Element).classList?.contains('flight')) w.seen.gone++; }).observe(document.body, { childList: true });
    new MutationObserver(() => w.seen.settled.push(stage.getAttribute('data-settled')!)).observe(stage, { attributes: true, attributeFilter: ['data-settled'] });
  });
  // Placed beside the mark first; See it there closes the reader and sends the ink from its page to the pot.
  await add(page, id).click(); await expect(seeIt(page, id)).toBeVisible();
  await page.clock.install(); await page.clock.pauseAt(Date.now() + 1000);
  await seeIt(page, id).click(); await page.clock.runFor(50); // past the reader's closing frames
  await expect(page.locator('.flight')).toHaveCount(1);
  await page.clock.runFor(300);
  await expect(page.locator('.flight')).toHaveCount(1);
}
const seen = (page: Page) => page.evaluate(() => (window as unknown as { seen: { gone: number; settled: string[] } }).seen);

const INTERRUPTIONS: [string, (page: Page) => Promise<void>][] = [
  ['a drag on the pot', async (page) => { const box = (await page.locator('.turntable').boundingBox())!; await page.mouse.move(box.x + box.width * 0.3, box.y + 350); await page.mouse.down(); await page.mouse.move(box.x + box.width * 0.38, box.y + 350, { steps: 4 }); await page.mouse.up(); }],
  ['a resize', (page) => page.setViewportSize({ width: 1300, height: 860 })],
  ['an arrow key on the pot', async (page) => { await page.locator('.turntable').focus(); await page.keyboard.press('ArrowRight'); }],
  ['asking for less motion', (page) => page.emulateMedia({ reducedMotion: 'reduce' })],
];
for (const [name, interrupt] of INTERRUPTIONS) test(`${name} in mid-flight settles the mark once, where it was saved`, async ({ browser }) => {
  const { context, page, errors } = await visitor(browser); await register(page);
  const id = await publish(page, 'Settle'), before = await marks(page);
  await flyHalfWay(page, id); await interrupt(page);
  await expect(page.locator('.flight')).toHaveCount(0);
  expect(await page.locator('.stage').getAttribute('data-landed')).toBeNull(); // interrupted, not landed
  await page.clock.resume();
  await expect(page.getByRole('button', { name: 'Back to “Settle”' })).toBeVisible(); await page.waitForTimeout(1200);
  expect(await seen(page)).toEqual({ gone: 1, settled: [`${id} interrupted`] });
  expect(await marks(page)).toBe(before + 1);
  expect(await sql('SELECT slot FROM placements WHERE artwork_id = $1', [id])).toEqual([{ slot: 'c1' }]);
  await ready(page); await openBook(page); await expect(placed(page, id)).toBeVisible(); expect(await marks(page)).toBe(before + 1);
  expect(errors).toEqual([]);
  await context.close();
});

test('left alone, the mark lands once', async ({ browser }) => {
  const { context, page } = await visitor(browser); await register(page);
  const id = await publish(page, 'Lands');
  await flyHalfWay(page, id); await page.clock.runFor(1200);
  await expect(page.locator('.flight')).toHaveCount(0);
  expect(await seen(page)).toEqual({ gone: 1, settled: [`${id} landed`] });
  await expect(page.locator('.stage')).toHaveAttribute('data-landed', id);
  await context.close();
});

const leaf = (page: Page) => page.evaluate(() => { const layer = document.querySelector('.leaf-layer'), all = [...(layer?.querySelectorAll('canvas') ?? [])]; return { nodes: layer?.querySelectorAll('*').length ?? 0, canvases: all.length, bytes: all.reduce((sum, c) => sum + c.width * c.height * 4, 0) }; });
test('a turning page is a light picture of the book, not copies of it', async ({ browser }, info) => {
  const { context, page } = await visitor(browser); await openBook(page);
  await page.evaluate(() => { const real = Element.prototype.animate; Element.prototype.animate = function (...a) { const motion = real.apply(this, a); motion.pause(); return motion; }; }); // holds the leaf in the air
  await page.getByRole('button', { name: 'Next' }).click();
  const held = await leaf(page); info.annotations.push({ type: 'leaf', description: JSON.stringify(held) }); console.log('leaf', JSON.stringify(held));
  expect(held.canvases).toBeGreaterThan(0);
  // At most the three faces a turn shows (its front, its back and the page it lands on), as strips: never the book.
  const face = await page.locator('.spread .page').first().evaluate((n: HTMLElement) => { const s = Math.min(devicePixelRatio, 1.5); return Math.ceil(n.offsetWidth * s) * Math.ceil(n.offsetHeight * s) * 4; });
  expect(held.nodes).toBeLessThanOrEqual(60); expect(held.canvases).toBeLessThanOrEqual(14); expect(held.bytes).toBeLessThanOrEqual(3.05 * face);
  await page.getByRole('button', { name: 'Next' }).click(); expect((await leaf(page)).nodes).toBe(held.nodes); // the next turn takes its place
  await context.close();
});

for (const [name, change] of [['asking for less motion', (page: Page) => page.emulateMedia({ reducedMotion: 'reduce' })], ['resizing the window', (page: Page) => page.setViewportSize({ width: 1200, height: 800 })], ['picking up the pen', (page: Page) => page.getByRole('button', { name: 'Draw' }).click()]] as const)
  test(`${name} during a page turn clears the leaf away`, async ({ browser }) => {
    const { context, page } = await visitor(browser); await openBook(page);
    await page.evaluate(() => { const real = Element.prototype.animate; Element.prototype.animate = function (...a) { const motion = real.apply(this, a); motion.pause(); return motion; }; });
    await page.getByRole('button', { name: 'Next' }).click(); await expect(page.locator('.leaf-layer')).toHaveCount(1);
    await change(page);
    await expect(page.locator('.leaf-layer')).toHaveCount(0, { timeout: 1000 });
    await context.close();
  });

test('after several page turns nothing keeps drawing', async ({ browser }) => {
  const { context, page } = await visitor(browser); await openBook(page);
  await page.evaluate(() => { const raf = window.requestAnimationFrame.bind(window); const w = window as unknown as { frames: number }; w.frames = 0; window.requestAnimationFrame = (f) => { w.frames++; return raf(f); }; });
  for (let i = 0; i < 4; i++) { await page.getByRole('button', { name: i % 2 ? 'Previous' : 'Next' }).click(); await page.waitForTimeout(150); }
  await page.waitForTimeout(1000);
  const rest = () => page.evaluate(() => ({ frames: (window as unknown as { frames: number }).frames, running: document.getAnimations().filter((a) => a.playState === 'running').length, layers: document.querySelectorAll('.leaf-layer').length }));
  const before = await rest(); await page.waitForTimeout(700);
  expect(await rest()).toEqual({ frames: before.frames, running: 0, layers: 0 });
  await context.close();
});

test('the actions stay where they are, and visible, while the pot turns', async ({ browser }) => {
  const { context, page } = await visitor(browser);
  const places = () => page.locator('.stickers-open, .hotspot').evaluateAll((all) => all.map((n) => { const r = n.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Number(getComputedStyle(n).opacity)]; }));
  const before = await places();
  await page.locator('.turntable').focus(); await page.clock.install(); await page.clock.pauseAt(Date.now() + 1000); // the turn can't end
  await page.keyboard.press('ArrowLeft'); await page.clock.runFor(32);
  await page.keyboard.press('Tab'); // the entry's Add stickers comes before the pot; after the pot, its parts
  await expect(page.locator('.stage')).toHaveAttribute('data-turning', 'true');
  await expect(page.locator('.hotspot-spout')).toBeFocused();
  expect(await places()).toEqual(before); // one keyboard stop each, in the same place, all opaque
  expect(before.every(([, , opacity]) => opacity === 1), JSON.stringify(before)).toBe(true);
  await context.close();
});

test('without WebGL: the pot’s status is told, not offered; nothing dead in the tab order; three working teas', async ({ browser }) => {
  const { context, page } = await flatVisitor(browser); await register(page);
  const id = await publish(page, 'Flat');
  await add(page, id).focus(); await page.keyboard.press('Enter');
  await expect(placed(page, id)).toHaveText('On the teapot');
  await expect(piece(page, id).locator('button[data-see]')).toHaveCount(0); await expect(page.getByText('See it there')).toHaveCount(0);
  await expect(placed(page, id)).toBeFocused(); // the button went; the focus is on what took its place
  expect(await page.locator('.turntable').getAttribute('tabindex')).toBeNull();
  expect(await page.locator('.turntable').getAttribute('aria-label')).toBeNull();
  await closeBook(page); // the teas rest behind the open reader
  for (const [label, title] of [['Tea timer', 'Tea timer'], ['Join the line', 'Join the line'], ['Last five', 'Last five']]) {
    const button = page.locator('.hotspots').getByRole('button', { name: label });
    await button.focus(); await page.keyboard.press('Enter'); await expect(page.getByRole('dialog', { name: title })).toBeVisible();
    await page.keyboard.press('Escape'); await expect(button).toBeFocused();
    await button.click(); await expect(page.getByRole('dialog', { name: title })).toBeVisible(); await page.keyboard.press('Escape'); await expect(button).toBeFocused();
  }
  await context.close();
});

test('“See it there” goes when the mark does', async ({ browser }) => {
  // Reading the book, which is over the pot: placing leaves the note beside the mark.
  const me = await visitor(browser, { viewport: { width: 390, height: 844 } }), admin = await visitor(browser);
  await register(me.page); await makeAdmin(await register(admin.page));
  const id = await publish(me.page, 'Brief');
  await add(me.page, id).click();
  const note = me.page.getByRole('button', { name: 'See it there' }); await expect(note).toBeVisible();
  await api(admin.page, 'DELETE', `/api/graffiti/${id}/placement`);
  await expect(add(me.page, id)).toBeVisible(); await expect(note).toHaveCount(0);
  await api(admin.page, 'PUT', `/api/graffiti/${id}/placement`); // someone else puts it back: that isn't news to announce here
  await expect(placed(me.page, id)).toBeVisible(); await expect(note).toHaveCount(0);
  await me.context.close(); await admin.context.close();
});

test('onto the pot and off it again, over and over, the GPU holds the same', async ({ browser }) => {
  const { context, page } = await visitor(browser); await makeAdmin(await register(page));
  await ready(page); const [id] = await seed(1); await ready(page); await openBook(page);
  const held: (string | null)[] = [];
  for (let round = 0; round < 4; round++) {
    await add(page, id).click(); await seeIt(page, id).click();
    await expect(page.locator('.stage')).toHaveAttribute('data-landed', id); await page.waitForTimeout(700); // landed and dry
    held.push(await page.locator('.stage').getAttribute('data-gpu'));
    await page.locator('.stage').evaluate((stage) => stage.removeAttribute('data-landed'));
    expect((await api(page, 'DELETE', `/api/graffiti/${id}/placement`)).status).toBe(200); await openBook(page); await expect(add(page, id)).toBeVisible();
  }
  expect(held[0]).toMatch(/^\d+ geometries, \d+ textures$/);
  expect(new Set(held).size, held.join(' | ')).toBe(1);
  await context.close();
});
