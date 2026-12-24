// The tea room's handoff captures and numbers at the brief's six sizes: at rest (with close-ups of the foot's contact
// and the window's light), the book open, a full turn (four
// quarters), the lid open and without WebGL; plus the startup marks, the draw buffer and how long a turn key takes to
// reach the screen. Read-only apart from the throwaway account it registers: run it only against a local server on a
// throwaway database (e2e/server.ts).
//   node design/tea-editorial/tea-room/qa/capture.mjs http://localhost:3210 design/tea-editorial/tea-room/qa/after
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [origin, out] = process.argv.slice(2);
if (!origin || !out) throw new Error('Provide origin and output directory.');
const SIZES = [[1440, 900, 1], [1100, 700, 1], [820, 1180, 2, true], [390, 844, 3, true], [320, 568, 2, true], [667, 375, 3, true]];
const NO_WEBGL = () => { const real = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return kind.startsWith('webgl') ? null : real.call(this, kind, ...rest); }; };
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
await mkdir(out, { recursive: true });
const settle = (page) => page.waitForFunction(() => !document.querySelector('.stage')?.hasAttribute('data-turning'), null, { timeout: 5000 }).catch(() => {}).then(() => page.waitForTimeout(400));
const results = [];

for (const [width, height, dpr, touch] of SIZES) {
  const name = `${width}x${height}`, shot = (page, what) => page.screenshot({ path: join(out, `${name}-${what}.png`) });
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, hasTouch: !!touch, isMobile: !!touch });
  const page = await context.newPage();
  await page.goto(origin); await page.waitForSelector('.stage[data-status="ready"]', { timeout: 60000 }); await page.waitForTimeout(800);
  const numbers = await page.evaluate(() => {
    const canvas = document.querySelector('.stage canvas.scene'), stage = document.querySelector('.stage');
    const marks = Object.fromEntries(performance.getEntriesByType('mark').filter((m) => m.name.startsWith('tea:')).map((m) => [m.name, Math.round(m.startTime)]));
    const bytes = Object.fromEntries(performance.getEntriesByType('resource').filter((r) => /\.(glb|webp)$/.test(r.name)).map((r) => [r.name.split('/').pop(), r.encodedBodySize || r.transferSize]));
    return { marks, bytes, buffer: [canvas.width, canvas.height], room: getComputedStyle(document.querySelector('.room')).backgroundImage, belly: Number(stage.dataset.belly), cupRatio: Number(stage.dataset.cupRatio), set: stage.dataset.set };
  });
  await shot(page, '1-rest');
  // Close-ups: where the pot's foot meets the tabletop (contact shadow) and the window's light on the wall and sill.
  const near = await page.evaluate(() => {
    const f = document.querySelector('.turntable').getBoundingClientRect(), r = document.querySelector('.room').getBoundingClientRect();
    const [l, t, , b] = document.querySelector('.stage').dataset.set.split(' ').map(Number), h = b - t;
    const top = Math.max(0, r.top), sky = Math.max(60, f.top + t - top);
    return {
      foot: { x: Math.max(0, f.left + l), y: f.top + b - 0.4 * h, width: Math.min(innerWidth - Math.max(0, f.left + l), 0.9 * h * 1.6), height: 0.4 * h + 24 },
      window: { x: Math.max(0, r.left), y: top, width: Math.min(innerWidth - Math.max(0, r.left), r.width * 0.8), height: Math.min(sky, innerHeight - top) },
    };
  });
  await page.screenshot({ path: join(out, `${name}-1-foot.png`), clip: near.foot });
  await page.screenshot({ path: join(out, `${name}-1-window.png`), clip: near.window });
  // Input response: a turn key to the next painted frame with the new yaw, five times.
  await page.locator('.turntable').focus();
  const responses = [];
  for (let i = 0; i < 5; i++) {
    const t = await page.evaluate(() => new Promise((done) => {
      const stage = document.querySelector('.stage'), from = stage.dataset.yaw, start = performance.now();
      const watch = () => (stage.dataset.yaw !== from ? requestAnimationFrame(() => done(performance.now() - start)) : requestAnimationFrame(watch));
      document.querySelector('.turntable').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true })); watch();
    }));
    responses.push(Math.round(t)); await settle(page);
  }
  await page.keyboard.press('Home'); await settle(page);
  // A full turn in quarters: the arrow keys turn 15 degrees, so six presses a quarter.
  for (let q = 0; q < 4; q++) {
    await page.locator('.room').screenshot({ path: join(out, `${name}-2-turn-${q * 90}.png`) });
    for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight');
    await settle(page);
  }
  await page.keyboard.press('Home'); await settle(page);
  await page.getByRole('button', { name: 'Add stickers' }).click(); await page.waitForTimeout(900); await shot(page, '3-book');
  await page.keyboard.press('Escape'); await page.waitForTimeout(500);
  await page.getByRole('button', { name: /^Join the line/ }).click(); await page.waitForTimeout(1400); await shot(page, '4-lid-open');
  await context.close();
  const flat = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, hasTouch: !!touch });
  await flat.addInitScript(NO_WEBGL);
  const plain = await flat.newPage(); await plain.goto(origin); await plain.waitForSelector('.stage[data-status="failed"]', { timeout: 30000 });
  await plain.locator('.still').evaluate((img) => img.decode()); await plain.waitForTimeout(300); await plain.screenshot({ path: join(out, `${name}-5-no-webgl.png`) });
  await flat.close();
  results.push({ size: name, ...numbers, keyToFrame: responses });
  console.log(name, JSON.stringify(results.at(-1)));
}
await writeFile(join(out, 'numbers.json'), `${JSON.stringify(results, null, 2)}\n`);
await browser.close();
