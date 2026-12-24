// The reader and the pen at every size, and with the visitor's text twice as large: every caption, place and button
// whole, nothing spilling off its page.
import { expect, type Page } from '@playwright/test';
import { api, makeAdmin, openBook, ready as load, register, seed, sql, stroke, strokes, test } from './fixtures';

const ready = async (page: Page) => { await load(page); await openBook(page); }; // every check here is about the open book

const LONG = ['Never hurry a pot of good strong tea!!!!', 'Wwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwwww'];
const measure = (page: Page) => page.evaluate(() => {
  const box = (n: Element) => n.getBoundingClientRect(), all = (s: string) => [...document.querySelectorAll<HTMLElement>(s)].filter((n) => n.offsetWidth > 0);
  const cut = all('.piece-title, .piece-by').filter((n) => n.scrollWidth > n.clientWidth + 1 || n.scrollHeight > n.clientHeight + 1 || getComputedStyle(n).textOverflow === 'ellipsis' && n.scrollWidth > n.clientWidth).map((n) => n.textContent);
  const slivers = all('.piece-title').filter((n) => { const r = document.createRange(); r.selectNodeContents(n); return new Set([...r.getClientRects()].map((c) => Math.round(c.top))).size > 2; }).map((n) => n.textContent);
  const spills = all('.spread .page').filter((n) => [...n.querySelectorAll('.plate, .piece-title, .piece-by, .piece-act > *, .moderate > summary')].some((c) => (box(c).bottom > box(n).bottom + 1 && n.scrollHeight <= n.clientHeight + 1) || box(c).right > box(n).right + 1 || box(c).left < box(n).left - 1)).map((n) => n.textContent);
  const small = all('.book button, .stickers-open, .account').filter((n) => box(n).height < 43.9 || box(n).width < 43.9).map((n) => `${n.textContent} ${Math.round(box(n).width)}×${Math.round(box(n).height)}`);
  const status = document.querySelector('.book-place')!, range = document.createRange(); range.selectNodeContents(status);
  return { cut, slivers, spills, small, sideways: document.documentElement.scrollWidth - innerWidth, statusLines: new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size, tile: Math.min(...all('.spread .plate').map((n) => box(n).height)) };
});
for (const [width, height, text] of [[1440, 900, 100], [1100, 640, 100], [1100, 900, 100], [800, 900, 100], [390, 844, 100], [320, 640, 100], [667, 375, 100], [1440, 900, 200], [390, 844, 200]] as const)
  test(`names, places and buttons are whole at ${width}×${height}${text > 100 ? `, text at ${text}%` : ''}`, async ({ page }) => {
    await seed(40); await sql(`UPDATE artworks SET title = $1 WHERE title = 'Seed 40'`, [LONG[0]]); await sql(`UPDATE artworks SET title = $1 WHERE title = 'Seed 39'`, [LONG[1]]);
    await page.setViewportSize({ width, height }); await ready(page);
    if (text > 100) await page.addStyleTag({ content: `html { font-size: ${text}% }` });
    await expect.poll(async () => (await measure(page)).sideways).toBe(0);
    // Large text may wrap a title over more lines, and a page that can't hold its caption scrolls (it never spills).
    const found = await measure(page); expect(found).toMatchObject({ cut: [], spills: [], small: [], sideways: 0, statusLines: 1 }); if (text === 100) expect(found.slivers).toEqual([]);
    expect(found.tile).toBeGreaterThanOrEqual(80);
    if (text === 100) {
      // Forty Ws with nowhere to break may make a short page taller, rather than be cut. Titles people write don't.
      await sql(`UPDATE artworks SET title = 'Seed 39' WHERE title = $1`, [LONG[1]]); await ready(page);
      if (!(height < 560 && width > height)) expect(await page.evaluate(() => { const box = (s: string) => document.querySelector(s)!.getBoundingClientRect(); return box('.reader-label button').top < box('.book-title').bottom; }), 'Draw is beside the title').toBe(true); // in the side margin it sits under it
      if (width >= 1100) expect(await page.evaluate(() => document.documentElement.scrollHeight - innerHeight), 'one screen').toBeLessThanOrEqual(0);
    }
    // Turning pages never moves the buttons from under the hand.
    const y = () => page.locator('.book-nav').evaluate((n) => Math.round(n.getBoundingClientRect().top - document.querySelector('.book')!.getBoundingClientRect().top)), at: number[] = [await y()];
    for (let i = 0; i < 3; i++) { await page.locator('.book-nav button').last().click(); at.push(await y()); }
    if (text === 100) expect(Math.max(...at) - Math.min(...at), at.join()).toBeLessThanOrEqual(1);
  });

test('an admin’s extra buttons fit too, on a small phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 }); await ready(page); await makeAdmin(await register(page));
  const [id] = await seed(1); await api(page, 'PUT', `/api/graffiti/${id}/placement`); await ready(page);
  expect(await measure(page)).toMatchObject({ cut: [], slivers: [], spills: [], small: [], sideways: 0 });
});

test('Undo still works stroke by stroke after a reload', async ({ page }) => {
  await ready(page); await page.getByRole('button', { name: 'Draw' }).click();
  for (const x of [0.2, 0.4, 0.6]) await stroke(page, [[x, 0.2], [x, 0.7]]);
  await ready(page); await page.getByRole('button', { name: 'Draw' }).click(); await strokes(page, 3);
  const undo = page.getByRole('button', { name: 'Undo' });
  await undo.click(); await strokes(page, 2); await undo.click(); await strokes(page, 1);
  await ready(page); await page.getByRole('button', { name: 'Draw' }).click(); await strokes(page, 1); // the undone draft is the one kept
  await undo.click(); await strokes(page, 0); await expect(undo).toBeDisabled();
});

// Luminance contrast between the glaze and the strongest edge colour beside a Midnight stroke.
const edgeContrast = (page: Page) => page.locator('.pad canvas').evaluate((c: HTMLCanvasElement) => {
  const L = (r: number, g: number, b: number) => { const f = (v: number) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const glaze = L(...(getComputedStyle(c).backgroundColor.match(/\d+/g)!.map(Number) as [number, number, number]));
  const row = c.getContext('2d')!.getImageData(0, Math.round(c.height / 2), c.width, 1).data; let best = 1;
  for (let i = 0; i < row.length; i += 4) if (row[i + 3] > 250) { const l = L(row[i], row[i + 1], row[i + 2]); best = Math.max(best, (Math.max(l, glaze) + 0.05) / (Math.min(l, glaze) + 0.05)); }
  return best;
});
test('Midnight can be seen while drawing, and is published exactly as Midnight', async ({ page }) => {
  await ready(page); await register(page); await openBook(page); await page.getByRole('button', { name: 'Draw' }).click();
  await page.getByRole('radio', { name: 'Midnight' }).check({ force: true });
  await stroke(page, [[0.5, 0.2], [0.5, 0.8]]);
  expect(await edgeContrast(page)).toBeGreaterThanOrEqual(3);
  await expect(page.locator('#pad-help')).toContainText('outline');
  await page.getByLabel('Title').fill('Night'); await page.getByRole('button', { name: 'Publish to the book' }).click();
  await expect(page.locator('.piece', { hasText: 'Night' })).toBeVisible();
  const [{ art }] = await sql(`SELECT art FROM artworks WHERE title = 'Night'`) as { art: { strokes: { ink: number; nib: number; points: number[] }[] } }[];
  expect(art.strokes.map(({ ink, nib }) => ({ ink, nib }))).toEqual([{ ink: 2, nib: 1 }]); expect(Object.keys(art)).toEqual(expect.arrayContaining(['v', 'strokes']));
  const colours = await page.locator('.piece', { hasText: 'Night' }).locator('canvas').evaluate((c: HTMLCanvasElement) => { const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data, seen = new Set<string>(); for (let i = 0; i < d.length; i += 4) if (d[i + 3] === 255) seen.add(`${d[i]},${d[i + 1]},${d[i + 2]}`); return [...seen]; });
  expect(colours).toEqual(['23,47,120']); // #172f78 and nothing else
});

test('a pen’s cancelled stroke leaves nothing, and its pressure is kept', async ({ page }) => {
  await ready(page); await page.getByRole('button', { name: 'Draw' }).click();
  const pen = (type: string, x: number, pressure: number) => page.locator('.pad canvas').evaluate((c, { type, x, pressure }) => { const b = c.getBoundingClientRect(); c.setPointerCapture = () => {}; c.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'pen', button: 0, pressure, clientX: b.left + x * b.width, clientY: b.top + b.height / 2 })); }, { type, x, pressure });
  await pen('pointerdown', 0.2, 0.2); await pen('pointermove', 0.4, 0.9); await pen('pointercancel', 0.4, 0); await strokes(page, 0);
  await pen('pointerdown', 0.2, 0.2); await pen('pointermove', 0.4, 0.9); await pen('pointerup', 0.6, 0.6); await strokes(page, 1);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('tea-graffiti-draft')!).strokes[0].points.filter((_: number, i: number) => i % 3 === 2));
  expect(saved).toEqual([0.2, 0.9, 0.6]);
});
