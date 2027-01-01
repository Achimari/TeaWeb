// The coordinated first view and the painted stoneware set (design/tea-editorial/painted-stoneware/LAYOUT-AND-FORM.md).
// Every number here is the brief's own formula, checked against what the browser actually laid out and what the
// scene actually projected (the stage's data-set: the pot and cup's outline in the canvas, from the rendered mesh).
import { expect, type Page } from '@playwright/test';
import { test } from './fixtures';

const clamp = (lo: number, v: number, hi: number) => Math.max(lo, Math.min(v, hi));
type Layout = 'short' | 'wide' | 'tablet' | 'phone';
function plan(W: number, H: number, inset = { left: 0, right: 0 }) {
  const m = clamp(16, 0.045 * W, 88), L = Math.max(m, inset.left, (W - 1440) / 2), R = Math.max(m, inset.right, (W - 1440) / 2), C = W - L - R;
  const g = clamp(12, 0.018 * C, 24), k = clamp(12, 0.025 * C, 28);
  // Media queries can't see safe insets, so the topology follows the zero-inset content width (the brief's thresholds).
  const C0 = W - 2 * Math.max(m, (W - 1440) / 2);
  const layout: Layout = H < 560 && W > H && C0 >= 576 ? 'short' : C0 >= 960 && H >= 560 ? 'wide' : C0 >= 680 ? 'tablet' : 'phone';
  const N = { short: 6, wide: 12, tablet: 8, phone: 4 }[layout], t = (C - (N - 1) * g) / N;
  const x = (i: number) => L + (i - 1) * (t + g), span = (j: number) => j * t + (j - 1) * g;
  // From 1280×760 the wide spread gives the set eight tracks and the entry four.
  const large = layout === 'wide' && W >= 1280 && H >= 760;
  const [entry, scene] = large ? [[1, 4], [5, 8]] : { short: [[1, 2], [3, 4]], wide: [[1, 5], [6, 7]], tablet: [[2, 6], [2, 6]], phone: [[1, 4], [1, 4]] }[layout];
  return { layout, large, L, C, g, k, entry: { x: x(entry[0]), width: span(entry[1]) }, scene: { x: x(scene[0]), width: span(scene[1]) } };
}
// How far past the frame the set may reach where only the room is behind it (globals.css: --lift, --reach-*).
const reachOf = (page: Page) => page.locator('.turntable').evaluate((n) => { const css = getComputedStyle(n), px = (v: string) => parseFloat(css.getPropertyValue(v)) || 0; return { top: px('--lift'), left: px('--reach-left'), right: px('--reach-right') }; });
const measure = (page: Page) => page.evaluate(() => {
  const box = (s: string) => { const r = document.querySelector(s)!.getBoundingClientRect(); return { left: r.left, top: r.top + scrollY, width: r.width, height: r.height, bottom: r.bottom + scrollY, right: r.right }; };
  const stage = document.querySelector<HTMLElement>('.stage')!, set = (stage.dataset.set ?? '').split(' ').map(Number);
  return { masthead: box('.masthead'), entry: box('.entry'), lede: box('.lede'), text: box('.definition'), canvas: box('.turntable'), actions: box('.actions'), set, gap: Number(stage.dataset.cupGap), band: parseFloat(getComputedStyle(stage).paddingTop), // the room's band over a stacked frame
   
    first: document.querySelector('.actions button')!.textContent, sideways: document.documentElement.scrollWidth - innerWidth, tall: document.documentElement.scrollHeight - innerHeight };
});
async function load(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height }); await page.goto('/');
  await page.waitForSelector('.stage[data-status="ready"][data-set]'); await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('.stage[data-moving], .stage[data-turning]')).toHaveCount(0);
  return measure(page);
}
const near = (actual: number, expected: number, what: string, within = 1.5) => expect(Math.abs(actual - expected), `${what}: ${actual.toFixed(1)} vs ${expected.toFixed(1)}`).toBeLessThanOrEqual(within);

for (const [width, height] of [[320, 568], [390, 844], [430, 932], [667, 375], [820, 1180], [1024, 768], [1100, 700], [1440, 900], [1920, 1080],
  [632, 375], [633, 375], [747, 900], [748, 900], [1054, 700], [1055, 700], [1440, 559], [1440, 560]] as const)
  test(`at ${width}×${height} the entry, the frame and its actions sit on the brief's tracks`, async ({ page }) => {
    const found = await load(page, width, height), p = plan(width, height), B = found.masthead.bottom, A = found.actions.height;
    near(found.entry.left, p.entry.x, 'entry x'); expect(found.entry.width).toBeLessThanOrEqual(p.entry.width + 1);
    near(found.canvas.left, p.scene.x, 'scene x'); near(found.canvas.width, p.scene.width, 'scene width');
    near(found.actions.left, p.scene.x, 'actions x'); near(found.actions.width, p.scene.width, 'actions width');
    expect(found.first).toContain('Tea timer'); // the strip: the three teas, the timer first
    // Stacked frames grow with a tall screen (0.4px of height per px over 620), up to 0.8 of their width.
    const Sw = p.scene.width, stacked = clamp(176, Math.min(0.8 * Sw, Math.max(0.66 * Sw, 0.66 * Sw + 0.4 * (height - 620)), 0.45 * height), 460), S = {
      wide: p.large ? clamp(260, Math.min(0.64 * Sw, 0.64 * height), 560) : clamp(260, Math.min(0.64 * Sw, 0.62 * height), 520), tablet: stacked, phone: stacked,
      short: clamp(154, Math.min(0.61 * Sw, height - B - p.k - 16 - 12 - A), 260),
    }[p.layout];
    near(found.canvas.height, S, `${p.layout} frame height`, 2);
    near(found.actions.top, found.canvas.bottom + 12, 'frame to actions');
    if (p.layout === 'wide' || p.layout === 'short') {
      const F = p.layout === 'wide' ? 24 : 16, sceneTop = B + Math.max(p.k, (height - B - F - (S + 12 + A)) / 2);
      near(found.canvas.top, sceneTop, 'scene top', 2); near(found.lede.top, sceneTop, 'the entry starts level with the frame', 2);
      expect(found.tall, 'the first view holds it all').toBeLessThanOrEqual(0);
    } else {
      near(found.entry.top, B + p.k, 'entry top'); near(found.canvas.top, found.entry.bottom + p.k + found.band, 'scene follows the entry, past the room’s band');
      expect(found.band, 'a band of the room shows over the frame').toBeGreaterThanOrEqual(height <= 640 ? 24 : 52);
    }
    // The set inside its padded frame, or past it only where the room is behind it, set down just above the actions.
    const P = clamp(12, 0.032 * Sw, 24), [l, t, r, b] = found.set, reach = await reachOf(page);
    expect(l).toBeGreaterThanOrEqual(P - reach.left - 3); expect(t).toBeGreaterThanOrEqual(P - reach.top - 3); expect(r).toBeLessThanOrEqual(found.canvas.width - P + reach.right + 3); expect(b).toBeLessThanOrEqual(found.canvas.height - P + 3);
    const below = found.actions.top - (found.canvas.top + b);
    // With the cup set back behind the pot's shoulder, the lowest point of the full sweep is the handle's foot swinging
    // toward the viewer, well below the resting set: up to a quarter of the frame stays as tabletop under it (90px of
    // 554 at 1440×900, 81 of 347 at 1440×560; 56px in the shortest frames). The full turn's own clearance is checked below.
    expect(below, 'lowest ceramic to the actions').toBeGreaterThanOrEqual(16); expect(below).toBeLessThanOrEqual(Math.max(56, 0.25 * found.canvas.height));
    // The floor between the pot and the cup scales with the frame: 4% of its height, 7px in the smallest 154px frame.
    expect(found.gap, 'a little floor between the pot and the cup').toBeGreaterThanOrEqual(Math.round(0.04 * found.canvas.height));
    expect(found.sideways).toBe(0);
  });

// A notch or rounded corner on its side (a phone in landscape): the margins take the safe inset, the tracks follow.
test('with a nonzero safe-area inset the tracks move in and nothing crosses it', async ({ page }) => {
  const cdp = await page.context().newCDPSession(page);
  try { await cdp.send('Emulation.setSafeAreaInsetsOverride' as never, { insets: { top: 0, left: 59, bottom: 21, right: 59 } } as never); } catch { test.skip(true, 'this Chromium cannot emulate safe areas'); }
  const found = await load(page, 932, 430), p = plan(932, 430, { left: 59, right: 59 });
  expect(p.layout).toBe('short');
  near(found.entry.left, p.entry.x, 'entry x'); near(found.canvas.left, p.scene.x, 'scene x'); near(found.canvas.width, p.scene.width, 'scene width');
  expect(found.canvas.left + found.canvas.width).toBeLessThanOrEqual(932 - 59 + 0.5);
  expect(found.sideways).toBe(0);
});

// One steady camera holds the whole turn, the lid seated and open, at both ends of the frame's shape: the set never
// leaves its padded frame (past it only where the room is behind it, never onto the masthead or the actions) and the
// camera never moves with the yaw.
for (const [width, height] of [[1440, 900], [1440, 500], [320, 568]] as const)
  for (const lid of [false, true])
    test(`at ${width}×${height} a full turn${lid ? ' with the lid open' : ''} stays inside the frame`, async ({ browser }) => {
      const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce' }), page = await context.newPage(); // turns land at once
      const found = await load(page, width, height);
      if (lid) { await page.getByRole('button', { name: /^join the line/i }).click(); await expect(page.getByRole('dialog', { name: 'Join the line' })).toBeVisible(); }
      const box = await page.locator('.turntable').boundingBox(), P = clamp(12, 0.032 * box!.width, 24), reach = await reachOf(page);
      const masthead = (await page.locator('.masthead').boundingBox())!, actions = (await page.locator('.actions').boundingBox())!;
      await page.locator('.turntable').focus();
      let yaw = await page.locator('.stage').getAttribute('data-yaw');
      for (let i = 0; i < 24; i++) {
        await page.keyboard.press('ArrowRight');
        await expect(page.locator('.stage')).not.toHaveAttribute('data-yaw', yaw!); yaw = await page.locator('.stage').getAttribute('data-yaw');
        await expect(page.locator('.stage[data-moving]')).toHaveCount(0);
        const [l, t, r, b] = (await page.locator('.stage').getAttribute('data-set'))!.split(' ').map(Number);
        expect(l, `${i * 15 + 15}°`).toBeGreaterThanOrEqual(P - reach.left - 3); expect(t).toBeGreaterThanOrEqual(P - reach.top - 3);
        expect(r).toBeLessThanOrEqual(box!.width - P + reach.right + 3); expect(b).toBeLessThanOrEqual(box!.height - P + 3);
        expect(box!.y + b, 'clear of the actions').toBeLessThan(actions.y); // the room carries the set; the controls never sit on it
        if (box!.x + l < masthead.x + masthead.width && box!.x + r > masthead.x) expect(box!.y + t, 'clear of the masthead').toBeGreaterThan(masthead.y + masthead.height);
      }
      expect(found.sideways).toBe(0);
      await context.close();
    });

// The cup reads as the pot's companion, not its rival: its apparent diameter is about half to three-fifths of the
// pot's belly at both ends of the frame's shape (the reference's proportion), and the two never touch on screen.
for (const [width, height] of [[1440, 900], [1440, 530], [390, 844], [320, 568]] as const)
  test(`at ${width}×${height} the cup is 0.50–0.62 of the pot's belly across`, async ({ page }) => {
    const found = await load(page, width, height), ratio = Number(await page.locator('.stage').getAttribute('data-cup-ratio'));
    expect(ratio).toBeGreaterThanOrEqual(0.5); expect(ratio).toBeLessThanOrEqual(0.62);
    expect(found.gap).toBeGreaterThan(0);
  });

// At rest the three parts face the visitor: the spout's tip, the knob and the cup's rim are all in plain sight.
test('at rest the spout, the lid and the cup are all in view', async ({ page }) => {
  await load(page, 1440, 900);
  const hidden = await page.locator('.hotspot-pin').evaluateAll((pins) => pins.map((n) => (n as HTMLElement).dataset.hidden));
  expect(hidden).toEqual(['false', 'false', 'false']);
  // Hovering a tea shows its pin on the clay; leaving takes it away.
  await page.locator('.hotspot-spout').hover();
  await expect(page.locator('.hotspot-pin').first()).toHaveCSS('opacity', '1');
  await page.mouse.move(5, 5); await expect(page.locator('.hotspot-pin').first()).toHaveCSS('opacity', '0');
});

// Without WebGL the still of the room fills the frame (and the room around it), its note under the frame in flow, and
// the same actions under that.
test('without WebGL the still fills the same frame and the actions are under it', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } }), page = await context.newPage();
  await page.addInitScript(() => { const real = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) { return kind.startsWith('webgl') ? null : (real as (...a: unknown[]) => unknown).call(this, kind, ...rest); } as typeof real; });
  await page.goto('/'); await page.waitForSelector('.stage[data-status="failed"]');
  const at = await page.evaluate(() => { const r = (s: string) => document.querySelector(s)!.getBoundingClientRect(); return { still: r('.still'), frame: r('.turntable'), note: r('.stage-note'), actions: r('.actions') }; });
  expect(at.still.left).toBeLessThanOrEqual(at.frame.left + 0.5); expect(at.still.right).toBeGreaterThanOrEqual(at.frame.right - 0.5);
  expect(at.still.top).toBeLessThanOrEqual(at.frame.top + 0.5); expect(at.still.bottom).toBeGreaterThanOrEqual(at.frame.bottom - 0.5);
  near(at.note.top, at.frame.bottom + 12, 'the note under the frame'); near(at.actions.top, at.note.bottom + 12, 'the actions under the note');
  await context.close();
});

// 200% text: the page flows rather than overlapping or scrolling sideways, and every action stays reachable.
for (const [width, height] of [[1440, 900], [390, 844], [320, 568]] as const)
  test(`at ${width}×${height} with text at 200% nothing overlaps or scrolls sideways`, async ({ page }) => {
    await page.setViewportSize({ width, height }); await page.goto('/'); await page.addStyleTag({ content: 'html { font-size: 200% }' });
    await page.waitForSelector('.stage[data-status="ready"]'); await page.waitForTimeout(400);
    const found = await measure(page);
    expect(found.sideways).toBe(0);
    if (width < 1055) expect(found.canvas.top).toBeGreaterThanOrEqual(found.entry.bottom); else expect(found.entry.right).toBeLessThanOrEqual(found.canvas.left);
    for (const name of ['Add stickers', /^tea timer/i, /^join the line/i, /^last five/i]) { const b = page.getByRole('button', { name }); await b.scrollIntoViewIfNeeded(); await expect(b).toBeInViewport(); expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(44); }
  });

test('one static field stays behind the still and the live set, with no room requests', async ({ page }) => {
  const rooms: string[] = [];
  page.on('request', (request) => {
    const path = new URL(request.url()).pathname;
    if (path === '/models/room.glb' || /^\/room\//.test(path)) rooms.push(path);
  });
  let release!: () => void;
  const held = new Promise<void>((resolve) => { release = resolve; });
  await page.route('**/models/teapot.glb', async (route) => { await held; await route.continue(); });
  const room = page.locator('.room'), layer = () => room.evaluate((n) => { const css = getComputedStyle(n, '::before'); return { image: css.backgroundImage, colour: getComputedStyle(n).backgroundColor, animation: css.animationName, transition: css.transitionProperty }; });
  let still!: Awaited<ReturnType<typeof layer>>;
  try {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('.still')).toBeVisible();
    still = await layer();
  } finally { release(); }
  // Two gradients over a solid colour: the arc of light and the warm glow behind the shoulder; no image, nothing animated.
  expect(still.image).toMatch(/^radial-gradient\(.*\), radial-gradient\(.*\)$/); expect(still.image).not.toMatch(/url\(/);
  expect(still.colour).toBe('rgb(96, 122, 156)'); expect(still.animation).toBe('none');
  await expect(page.locator('.stage')).toHaveAttribute('data-status', 'ready');
  await expect(page.locator('.still')).toHaveCount(0);
  expect(await layer()).toEqual(still); // the same field behind the live set
  expect(rooms).toEqual([]); // no room image and no room model
});

// The still stays until the scene has drawn a frame: "ready" follows the first render, and the first handled input is
// timed on its own.
test('the scene is ready only once it has drawn, and the first turn is timed separately', async ({ page }) => {
  await load(page, 1440, 900);
  const marks = await page.evaluate(() => Object.fromEntries(performance.getEntriesByType('mark').filter((m) => m.name.startsWith('tea:')).map((m) => [m.name, m.startTime])));
  expect(marks['tea:first-render']).toBeDefined(); expect(marks['tea:ready']).toBeGreaterThanOrEqual(marks['tea:first-render']);
  await page.locator('.turntable').focus(); await page.keyboard.press('ArrowRight');
  await expect.poll(() => page.evaluate(() => performance.getEntriesByName('tea:input').length)).toBe(1);
});

// three.js draws with WebGL 2 only: a browser with just WebGL 1 gets the still and never downloads the model.
test('with WebGL 1 only the still and the buttons stay, and the model is never fetched', async ({ page }) => {
  const models: string[] = []; page.on('request', (r) => { if (r.url().endsWith('.glb')) models.push(r.url()); });
  await page.addInitScript(() => { const real = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) { return kind === 'webgl2' ? null : (real as (...a: unknown[]) => unknown).call(this, kind, ...rest); } as typeof real; });
  await page.setViewportSize({ width: 390, height: 844 }); await page.goto('/'); await page.waitForSelector('.stage[data-status="failed"]');
  await page.waitForTimeout(500); expect(models).toEqual([]);
  for (const name of [/^tea timer/i, /^join the line/i, /^last five/i, 'Add stickers']) await expect(page.getByRole('button', { name })).toBeVisible();
});

// Without WebGL the note has a place of its own between the frame (where the still's set is) and the actions: it
// never crosses the cup.
for (const [width, height, text] of [[390, 844, '100%'], [320, 568, '200%'], [667, 375, '100%'], [1440, 900, '100%']] as const)
  test(`at ${width}×${height} with text at ${text} the no-WebGL note sits in its own space`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width, height } }), page = await context.newPage();
    await page.addInitScript(() => { const real = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) { return kind.startsWith('webgl') ? null : (real as (...a: unknown[]) => unknown).call(this, kind, ...rest); } as typeof real; });
    await page.goto('/'); if (text !== '100%') await page.addStyleTag({ content: `html { font-size: ${text} }` });
    await page.waitForSelector('.stage[data-status="failed"]'); await page.locator('.still').evaluate((img: HTMLImageElement) => img.decode());
    const at = await page.evaluate(() => { const r = (s: string) => document.querySelector(s)!.getBoundingClientRect(); return { frame: r('.turntable'), note: r('.stage-note'), actions: r('.actions') }; });
    expect(at.note.height).toBeGreaterThan(0);
    expect(at.note.top, 'the note starts below the frame').toBeGreaterThanOrEqual(at.frame.bottom - 0.5);
    expect(at.actions.top, 'and ends above the actions').toBeGreaterThanOrEqual(at.note.bottom - 0.5);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
    await page.screenshot({ path: test.info().outputPath('fallback.png') });
    await context.close();
  });
