// The room photograph and the live set as one picture: at every checked size the photo covers the room with no blank
// strip, both feet stand on the oak in front of the table's rear edge, the sill's front stays above the lid's knob,
// some garden shows, and the photo stays put as the pot turns. The feet are projected with the scene's own camera
// (data-camera: position, the frame in the canvas, the canvas; teapot-scene.ts: the view basis, 26° field,
// setViewOffset); the photo's landmarks are fractions of public/room/oak-window.webp (design/tea-editorial/tea-room/README.md).
import { expect, type Page } from '@playwright/test';
import { test, flatVisitor } from './fixtures';

const IMAGE = { width: 1536, height: 1024 };
const PANES_END = 0.283, SILL_FRONT = 0.376, REAR_EDGE = [0.363, 0.45] as const; // at the image's left and right edges
const SIZES = [[1440, 900], [1100, 700], [820, 1180], [390, 844], [320, 568], [667, 375], [1440, 500]] as const;

type Photo = { left: number; top: number; width: number; height: number; room: [number, number] };
// Where the photograph lies in the room, in the room's px: the ::before box stands on the room's foot and the image
// covers it at its own aspect, placed by background-position.
const photo = (page: Page) => page.evaluate(({ w, h }) => {
  const room = document.querySelector('.room')!, r = room.getBoundingClientRect(), css = getComputedStyle(room, '::before');
  const boxH = parseFloat(css.height), [px, py] = css.backgroundPosition.split(' ').map((v) => parseFloat(v) / 100);
  const scale = Math.max(r.width / w, boxH / h), width = w * scale, height = h * scale;
  return { left: (r.width - width) * px, top: r.height - boxH + (boxH - height) * py, width, height, room: [r.width, r.height] as [number, number], size: css.backgroundSize, image: css.backgroundImage };
}, { w: IMAGE.width, h: IMAGE.height });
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
const edgeAt = (p: Photo, x: number) => p.top + p.height * (REAR_EDGE[0] + (REAR_EDGE[1] - REAR_EDGE[0]) * ((x - p.left) / p.width));
// The camera as the page reports it, and the frame's corner in the room, so a still's frame can be matched to it.
const scene = (page: Page) => page.evaluate(() => { const r = document.querySelector('.room')!.getBoundingClientRect(), f = document.querySelector('.turntable')!.getBoundingClientRect(); return { camera: document.querySelector('.stage')!.getAttribute('data-camera'), frame: [f.left - r.left, f.top - r.top] }; });

function expectComposed(p: Photo & { size: string; image: string }, at: (q: number[]) => number[]) {
  expect(p.image).toMatch(/oak-window\.webp/);
  expect(p.size).toBe('cover'); // its own aspect: never stretched or tiled
  // No blank strip on any side.
  expect(p.left).toBeLessThanOrEqual(0.5); expect(p.top).toBeLessThanOrEqual(0.5);
  expect(p.left + p.width).toBeGreaterThanOrEqual(p.room[0] - 0.5); expect(p.top + p.height).toBeGreaterThanOrEqual(p.room[1] - 0.5);
  // Both feet on the wood: in front of the rear edge, inside the room.
  for (const [name, foot] of [['pot', [0, 0, 0]], ['cup', [3.33, 0, -0.78]]] as const) {
    const [x, y] = at([...foot]);
    expect(y, `the ${name}'s foot sits ${Math.round(y - edgeAt(p, x))}px in front of the table's rear edge`).toBeGreaterThan(edgeAt(p, x) + 40);
    expect(y).toBeLessThan(p.room[1]); expect(x).toBeGreaterThan(0); expect(x).toBeLessThan(p.room[0]);
  }
  // The knob stays clear of the sill (on the narrowest phone it only just clears the table's rear edge).
  const [kx, ky] = at([0, 2.26, 0]);
  expect(ky, 'the knob is below the sill').toBeGreaterThan(p.top + SILL_FRONT * p.height);
  expect(ky - edgeAt(p, kx), 'the rear edge passes behind the lid').toBeGreaterThan(-4);
  // Some garden shows above the sill.
  expect(p.top + PANES_END * p.height, 'the garden').toBeGreaterThan(24);
}

for (const [width, height] of SIZES) {
  test(`at ${width}×${height} the set stands on the photographed oak, with the window behind it`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/'); await page.waitForSelector('.stage[data-status="ready"][data-camera]'); await page.evaluate(() => document.fonts.ready);
    const p = await photo(page);
    expectComposed(p, projector((await scene(page)).camera!));
    // The photo stays put as the pot turns.
    await page.locator('.turntable').focus();
    for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight');
    await expect(page.locator('.stage[data-turning]')).toHaveCount(0);
    expect(await photo(page)).toEqual(p);
  });
}

// Without WebGL the note adds a row under the still, and the room grows by it: the photo is cropped by the same rule
// (12–17% closer in, as the room is taller; never a separate crop), and the still's set still stands on the oak under
// the window. Not at 320×568: there the closer crop brings the sill's front about 8px down over the knob (a known
// compromise, design/tea-editorial/tea-room/README.md), which the live view, the one nearly every visitor sees, avoids.
for (const [width, height] of [[667, 375], [390, 844], [1440, 900]] as const) {
  test(`at ${width}×${height} without WebGL the still stands on the photographed oak too`, async ({ page, browser }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/'); await page.waitForSelector('.stage[data-status="ready"][data-camera]'); await page.evaluate(() => document.fonts.ready);
    const live = await scene(page), at = projector(live.camera!);
    const { context, page: flat } = await flatVisitor(browser, { viewport: { width, height } });
    await expect(flat.locator('.stage-note')).toBeVisible(); await flat.evaluate(() => document.fonts.ready);
    const still = await scene(flat), [dx, dy] = [still.frame[0] - live.frame[0], still.frame[1] - live.frame[1]];
    expectComposed(await photo(flat), (q) => { const [x, y] = at(q); return [x + dx, y + dy]; });
    await context.close();
  });
}
