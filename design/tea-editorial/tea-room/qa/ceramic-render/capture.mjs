// Same-pose captures of the live set for before/after comparisons of the ceramic render, plus startup and
// input-to-frame timings. Run from the repo root against a local server (e2e/server.ts or npm start):
//   node design/tea-editorial/tea-room/qa/ceramic-render/capture.mjs http://localhost:3210 design/tea-editorial/tea-room/qa/ceramic-render/after
// TEA_GPU=1 uses the machine's GPU (ANGLE Metal on a Mac) instead of SwiftShader. A placed sticker on the front slot
// makes the "real sticker visible" frames; place one first (the e2e fixtures' seed, or SQL into placements).
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [origin = 'http://localhost:3210', output = 'design/tea-editorial/tea-room/qa/ceramic-render/out'] = process.argv.slice(2);
const gpu = process.env.TEA_GPU === '1', quick = process.env.TEA_QUICK === '1', query = process.env.TEA_QUERY ?? '';
const browser = await chromium.launch({ args: gpu ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
await mkdir(output, { recursive: true });
const report = {};

const settle = (page) => page.waitForFunction(() => { const s = document.querySelector('.stage'); return s?.dataset.status === 'ready' && s.dataset.set && !s.hasAttribute('data-moving') && !s.hasAttribute('data-turning'); }, null, { timeout: 30_000 }).then(() => page.waitForTimeout(250));
// The set's outline in page px, with a margin for its shadows.
async function setBox(page, pad = [40, 60, 90, 40]) {
  return page.evaluate(([t, r, b, l]) => {
    const f = document.querySelector('.turntable').getBoundingClientRect(), [x0, y0, x1, y1] = document.querySelector('.stage').dataset.set.split(' ').map(Number);
    const x = Math.max(0, f.left + x0 - l), y = Math.max(0, f.top + y0 - t);
    return { x, y, width: Math.min(innerWidth - x, x1 - x0 + l + r), height: Math.min(innerHeight - y, y1 - y0 + t + b) };
  }, pad);
}
async function turn(page, steps) { await page.locator('.turntable').focus(); for (let i = 0; i < steps; i++) await page.keyboard.press('ArrowRight'); await settle(page); }

async function scene(name, { width, height, dpr, touch = false }) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, hasTouch: touch, isMobile: touch, reducedMotion: 'reduce' });
  const page = await context.newPage(), stem = (s) => join(output, `${name}-${s}.png`);
  await page.goto(origin + query); await page.evaluate(() => document.fonts.ready); await settle(page);
  report[`${name}:renderer`] = await page.evaluate(() => { const gl = document.createElement('canvas').getContext('webgl2'), x = gl?.getExtension('WEBGL_debug_renderer_info'); return x ? gl.getParameter(x.UNMASKED_RENDERER_WEBGL) : 'unknown'; });
  report[`${name}:buffer`] = await page.evaluate(() => { const c = document.querySelector('.room canvas'); return `${c.width}×${c.height} for ${Math.round(c.clientWidth)}×${Math.round(c.clientHeight)}`; });
  await page.screenshot({ path: stem('view') });
  const box = await setBox(page);
  await page.screenshot({ path: stem('home'), clip: box });
  for (const [label, steps] of [['090', 6], ['180', 6], ['270', 6]]) { await turn(page, steps); await page.screenshot({ path: stem(label), clip: box }); }
  await turn(page, 6); // home again
  // Close-ups at the pot's foot and handle shadow (lower left), and the cup's rim and tea (right).
  const pot = await page.evaluate(() => { const f = document.querySelector('.turntable').getBoundingClientRect(), [x0, y0, x1, y1] = document.querySelector('.stage').dataset.set.split(' ').map(Number); return { left: f.left + x0, top: f.top + y0, right: f.left + x1, bottom: f.top + y1 }; });
  const w = pot.right - pot.left, h = pot.bottom - pot.top;
  await page.screenshot({ path: stem('foot'), clip: { x: pot.left - 10, y: pot.top + h * 0.45, width: w * 0.5, height: h * 0.55 + 70 } });
  await page.screenshot({ path: stem('cup'), clip: { x: pot.left + w * 0.66, y: pot.top + h * 0.2, width: w * 0.36, height: h * 0.8 + 40 } });
  await page.screenshot({ path: stem('lid'), clip: { x: pot.left + w * 0.18, y: pot.top - 10, width: w * 0.42, height: h * 0.45 } });
  await page.getByRole('button', { name: /^join the line/i }).click(); await settle(page);
  await page.screenshot({ path: stem('lid-open'), clip: await setBox(page) });
  await context.close();
}

// Startup and input timings without reduced motion: the scene's own performance marks, then the time from a key
// press to the frame that shows it (the stage's data-yaw is written after each drawn frame), median of 21.
async function timing(name, { width, height, dpr, touch = false }) {
  const runs = [];
  for (let r = 0; r < 3; r++) {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, hasTouch: touch, isMobile: touch });
    const page = await context.newPage();
    await page.goto(origin); await settle(page);
    const marks = await page.evaluate(() => Object.fromEntries(performance.getEntriesByType('mark').filter((m) => m.name.startsWith('tea:')).map((m) => [m.name, Math.round(m.startTime)])));
    const latency = await page.evaluate(async () => {
      const stage = document.querySelector('.stage'), table = document.querySelector('.turntable'), out = [];
      table.focus();
      for (let i = 0; i < 21; i++) {
        await new Promise((done) => setTimeout(done, 60));
        const before = stage.getAttribute('data-yaw'), t0 = performance.now();
        await new Promise((done) => { const o = new MutationObserver(() => { if (stage.getAttribute('data-yaw') !== before) { o.disconnect(); done(); } }); o.observe(stage, { attributes: true }); table.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); });
        out.push(performance.now() - t0);
      }
      return out.sort((a, b) => a - b)[10];
    });
    runs.push({ ...marks, latency: Number(latency.toFixed(1)) });
    await context.close();
  }
  const med = (k) => runs.map((r) => r[k]).sort((a, b) => a - b)[1];
  report[`${name}:timing`] = { 'tea:first-render': med('tea:first-render'), 'tea:ready': med('tea:ready'), 'tea:environment': med('tea:environment'), inputToFrame: med('latency') };
}

const desktop = { width: 1440, height: 900, dpr: 1 }, retina = { width: 1440, height: 900, dpr: 2 };
const phone = { width: 390, height: 844, dpr: 3, touch: true }, landscape = { width: 667, height: 375, dpr: 3, touch: true };
// TEA_QUICK=1: the retina set only, for iterating on the look.
for (const [name, profile] of Object.entries(quick ? { retina } : { desktop, retina, phone, landscape })) await scene(name, profile);
if (!quick) for (const [name, profile] of Object.entries({ desktop, retina, phone })) await timing(name, profile);
await writeFile(join(output, 'report.json'), `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify(report, null, 2));
await browser.close();
