// The twilight field and the live set as one picture (design/tea-editorial/tea-room/README.md). At every checked size
// the field is one static CSS layer (a fallback colour and two gradients, no image), the arc of light runs across the
// whole room, rising behind the set; both feet stand on the lighter floor in front of it; the handle and the spout are
// seen against the light, not the dark sky; and the field stays put through a turn, with the lid open, through the
// still-to-live handoff and when the no-WebGL note lengthens the room. Points are projected with the scene's own camera
// (data-camera: position, the frame in the canvas, the canvas; teapot-scene.ts: the view basis, 26° field,
// setViewOffset); the field is read from the browser's own pixels, with everything but the room's background hidden.
import { expect, type Page } from '@playwright/test';
import { test, flatVisitor } from './fixtures';

const SIZES = [[1440, 900], [1100, 700], [820, 1180], [390, 844], [320, 568], [667, 375], [1440, 500]] as const;
// In the pot's own frame (design/tea-editorial/tea-room/qa/abstract-study/landmarks.mjs), turned to the home yaw.
const HOME_YAW = -0.2, FEET = { pot: [0, 0, 0], cup: [3.33, 0, -0.78] }, POT = { knob: [0, 2.28, 0], spout: [2.42, 1.98, 0], handle: [-1.92, 1.74, 0] };
const turned = ([x, y, z]: number[]) => [x * Math.cos(HOME_YAW) + z * Math.sin(HOME_YAW), y, -x * Math.sin(HOME_YAW) + z * Math.cos(HOME_YAW)];

function projector(camera: string) {
  const [px, py, pz, fl, ft, fw, fh] = camera.split(' ').map(Number);
  const n = (v: number[]) => { const l = Math.hypot(...v); return v.map((c) => c / l); };
  const view = n([0.12, 0.4, 1]), right = n([view[2], 0, -view[0]]), up = [view[1] * right[2] - view[2] * right[1], view[2] * right[0] - view[0] * right[2], view[0] * right[1] - view[1] * right[0]];
  const t = Math.tan((26 * Math.PI) / 360), dot = (a: number[], b: number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  return (p: number[]) => {
    const d = [p[0] - px, p[1] - py, p[2] - pz], z = -dot(d, view);
    return [fl + ((dot(d, right) / (z * t * (fw / fh)) + 1) / 2) * fw, ft + ((1 - dot(d, up) / (z * t)) / 2) * fh];
  };
}
// The camera as the page reports it, and the frame's corner in the room, so a still's frame can be matched to it.
const scene = (page: Page) => page.evaluate(() => { const r = document.querySelector('.room')!.getBoundingClientRect(), f = document.querySelector('.turntable')!.getBoundingClientRect(); return { camera: document.querySelector('.stage')!.getAttribute('data-camera')!, frame: [f.left - r.left, f.top - r.top] }; });
// The field as CSS lays it: its box, its layer and the colour under it. Equal before and after means it never moved.
const layout = (page: Page) => page.evaluate(() => {
  const room = document.querySelector('.room')!, r = room.getBoundingClientRect(), css = getComputedStyle(room, '::before');
  return { box: [r.left + scrollX, r.top + scrollY, r.width, r.height], image: css.backgroundImage, inset: [css.top, css.right, css.bottom, css.left], colour: getComputedStyle(room).backgroundColor };
});

type Field = { width: number; height: number; at(x: number, y: number): number; ridge(x: number): number };
// The room's own background as the browser paints it, as relative luminance per CSS px of the room.
async function field(page: Page): Promise<Field> {
  const hide = await page.addStyleTag({ content: '.tea * { visibility: hidden !important; transition: none !important } .room { visibility: visible !important } .room > * { visibility: hidden !important }' });
  const r = await page.locator('.room').evaluate((n) => { const b = n.getBoundingClientRect(); return { x: b.left + scrollX, y: b.top + scrollY, width: b.width, height: b.height }; });
  const png = await page.screenshot({ fullPage: true, clip: r, animations: 'disabled', scale: 'css' });
  await hide.evaluate((n) => (n as Element).remove());
  const lum = await page.evaluate(async (src) => {
    const img = new Image(); img.src = src; await img.decode();
    const c = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height }), x = c.getContext('2d')!; x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data, lin = (v: number) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    const out: number[] = []; for (let i = 0; i < d.length; i += 4) out.push(0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]));
    return { w: c.width, h: c.height, out };
  }, `data:image/png;base64,${png.toString('base64')}`);
  const at = (x: number, y: number) => lum.out[Math.min(lum.h - 1, Math.max(0, Math.round(y))) * lum.w + Math.min(lum.w - 1, Math.max(0, Math.round(x)))];
  // The brightest row of a column: where the arc crosses it.
  // The outermost rows are skipped: where the room starts on a fractional pixel, WebKit's clip takes a row of paper.
  const ridge = (x: number) => { let best = 3; for (let y = 3; y < lum.h - 3; y++) if (at(x, y) > at(x, best)) best = y; return best; };
  return { width: lum.w, height: lum.h, at, ridge };
}
async function load(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await page.goto('/'); await page.waitForSelector('.stage[data-status="ready"][data-camera]'); await page.evaluate(() => document.fonts.ready);
  await expect(page.locator('.stage[data-moving], .stage[data-turning]')).toHaveCount(0);
}

function expectComposed(f: Field, at: (q: number[]) => number[], what: string) {
  // The arc runs right across the room: at each side and in the middle it crosses well inside the room, the sky over
  // it far darker, and it rises toward the middle, behind the set.
  const sky = f.at(f.width / 2, 4);
  expect(sky, `${what}: the upper field is deep blue`).toBeLessThan(0.06);
  for (const x of [2, f.width / 2, f.width - 3]) {
    const y = f.ridge(x), peak = f.at(x, y);
    expect(y, `${what}: the arc crosses x ${Math.round(x)} inside the room`).toBeGreaterThan(0.08 * f.height); expect(y).toBeLessThan(0.86 * f.height);
    expect(f.at(x, 4), `${what}: sky over the arc at x ${Math.round(x)}`).toBeLessThan(0.5 * peak);
  }
  expect(f.ridge(2), `${what}: the arc is lower at the left than in the middle`).toBeGreaterThan(f.ridge(f.width / 2) + 4);
  expect(f.ridge(f.width - 3), `${what}: and at the right`).toBeGreaterThan(f.ridge(f.width / 2) + 4);
  // Both feet stand in front of the arc, on the lighter floor: lighter than the sky by far, and below the ridge.
  for (const [name, foot] of Object.entries(FEET)) {
    const [x, y] = at(name === 'pot' ? turned(foot) : foot);
    expect(x, `${what}: the ${name}'s foot is in the room`).toBeGreaterThan(0); expect(x).toBeLessThan(f.width); expect(y).toBeLessThan(f.height);
    expect(y - f.ridge(x), `${what}: the ${name}'s foot is in front of the arc`).toBeGreaterThan(24);
    expect(f.at(x, y), `${what}: the ${name}'s foot is on the lit floor`).toBeGreaterThan(Math.max(0.1, 4 * sky));
  }
  // The handle's top and the spout's lip are seen against the light, so the cobalt silhouette reads; the knob is never
  // lost in the dark sky either.
  for (const [name, point, least] of [['handle', POT.handle, 0.2], ['spout', POT.spout, 0.2], ['knob', POT.knob, 0.08]] as const) {
    const [x, y] = at(turned(point));
    expect(f.at(x, y), `${what}: the field behind the ${name}`).toBeGreaterThan(least);
  }
}

for (const [width, height] of SIZES) {
  test(`at ${width}×${height} the set stands on the lit floor under the arc, and the field stays put as it turns`, async ({ page }) => {
    const rooms: string[] = []; page.on('request', (r) => { const path = new URL(r.url()).pathname; if (path === '/models/room.glb' || path.startsWith('/room/')) rooms.push(path); });
    await load(page, width, height);
    const before = await layout(page);
    expect(before.image, 'one CSS field: two gradients and no image').toMatch(/^radial-gradient\(.*\), radial-gradient\(.*\)$/);
    expect(before.image).not.toMatch(/url\(/);
    expect(before.colour, 'the fallback under it').toBe('rgb(96, 122, 156)');
    expectComposed(await field(page), projector((await scene(page)).camera), `${width}×${height}`);
    // A turn moves the set, never the field.
    await page.locator('.turntable').focus();
    for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight');
    await expect(page.locator('.stage[data-turning]')).toHaveCount(0);
    expect(await layout(page)).toEqual(before);
    expect(rooms, 'no room image or room model is fetched').toEqual([]);
  });
}

// With the lid open the set is refitted, but the field is not: the same box and layer, mid-turn included.
for (const [width, height] of [[1440, 900], [390, 844]] as const) {
  test(`at ${width}×${height} the field stays put with the lid open and through a turn`, async ({ page }) => {
    await load(page, width, height);
    const before = await layout(page), ridge = (await field(page)).ridge(width / 4);
    await page.getByRole('button', { name: /^join the line/i }).click(); await expect(page.getByRole('dialog', { name: 'Join the line' })).toBeVisible();
    await expect(page.locator('.stage[data-moving]')).toHaveCount(0);
    expect(await layout(page)).toEqual(before);
    await page.locator('.turntable').focus();
    for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowLeft');
    await expect(page.locator('.stage[data-turning]')).toHaveCount(0);
    expect(await layout(page)).toEqual(before);
    expect(Math.abs((await field(page)).ridge(width / 4) - ridge), 'the arc never moves').toBeLessThanOrEqual(1);
  });
}

// The still and the live canvas share one field: the handoff swaps what is drawn over it and nothing else.
for (const [width, height] of [[1440, 900], [390, 844], [667, 375]] as const) {
  test(`at ${width}×${height} the field is the same behind the still and the live set`, async ({ page }) => {
    let release!: () => void;
    const held = new Promise<void>((resolve) => { release = resolve; });
    await page.route('**/models/teapot.glb', async (route) => { await held; await route.continue(); });
    await page.setViewportSize({ width, height });
    await page.goto('/', { waitUntil: 'domcontentloaded' }); await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('.still')).toBeVisible(); await page.locator('.still').evaluate((img: HTMLImageElement) => img.decode());
    const still = await layout(page), stillRidge = (await field(page)).ridge(width / 3);
    release(); // only now is the model let through
    await expect(page.locator('.stage')).toHaveAttribute('data-status', 'ready'); await expect(page.locator('.still')).toHaveCount(0);
    expect(await layout(page)).toEqual(still);
    expect(Math.abs((await field(page)).ridge(width / 3) - stillRidge)).toBeLessThanOrEqual(1);
  });
}

// Without WebGL the note adds a row under the still and the room grows by it; the field is laid from the room's top,
// so the arc stays where it was against the pottery, and the set still stands on the lit floor.
for (const [width, height] of [[667, 375], [390, 844], [320, 568], [1440, 900]] as const) {
  test(`at ${width}×${height} without WebGL the arc stays behind the same part of the still`, async ({ page, browser }) => {
    await load(page, width, height);
    const live = await scene(page), at = projector(live.camera), liveField = await field(page);
    const { context, page: flat } = await flatVisitor(browser, { viewport: { width, height } });
    await expect(flat.locator('.stage-note')).toBeVisible(); await flat.evaluate(() => document.fonts.ready);
    // The set in the still is where the still puts its reference frame (globals.css: .still, --sx/--sy in still px),
    // which side by side is not where the note has moved the empty turntable frame.
    await flat.locator('.still').evaluate((img: HTMLImageElement) => img.decode());
    const still = await flat.evaluate(() => {
      const img = document.querySelector<HTMLImageElement>('.still')!, r = img.getBoundingClientRect(), room = document.querySelector('.room')!.getBoundingClientRect(), css = getComputedStyle(img);
      const sp = r.width / img.naturalWidth; return [r.left - room.left + parseFloat(css.getPropertyValue('--sx')) * sp, r.top - room.top + parseFloat(css.getPropertyValue('--sy')) * sp];
    });
    const [dx, dy] = [still[0] - live.frame[0], still[1] - live.frame[1]], shifted = (q: number[]) => { const [x, y] = at(q); return [x + dx, y + dy]; };
    const flatField = await field(flat);
    expectComposed(flatField, shifted, `${width}×${height} without WebGL`);
    const [kx, ky] = at(turned(POT.knob)), [sx, sy] = shifted(turned(POT.knob));
    expect(Math.abs((flatField.ridge(sx) - sy) - (liveField.ridge(kx) - ky)), 'the arc against the knob, still vs live').toBeLessThanOrEqual(4);
    await context.close();
  });
}
