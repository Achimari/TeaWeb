// Shader compile per engine, reduced motion and context loss, against a running app.
//   node design/tea-editorial/tea-room/qa/ceramic-render/engines.mjs http://localhost:3210
// Prints one JSON line per check: time to ready, every console error or shader warning, and what the page does.
import { chromium, webkit } from 'playwright';

const origin = process.argv[2] ?? 'http://localhost:3210';
const engines = [
  ['chromium (ANGLE Metal)', chromium, ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist']],
  ['chromium (SwiftShader)', chromium, ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']],
  ['webkit', webkit, []],
];
const watch = (page) => {
  const problems = [];
  page.on('console', (m) => { if (m.type() === 'error' || /shader|program|WebGL/i.test(m.text())) problems.push(`${m.type()}: ${m.text().slice(0, 300)}`); });
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message.slice(0, 300)}`));
  return problems;
};
const ready = (page) => page.waitForSelector('.stage[data-status="ready"], .stage[data-status="failed"]', { timeout: 60_000 }).then(() => page.locator('.stage').getAttribute('data-status'));

for (const [name, type, args] of engines) {
  const browser = await type.launch({ args });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } }), problems = watch(page);
  const start = Date.now(); await page.goto(origin); const status = await ready(page), ms = Date.now() - start;
  const renderer = await page.evaluate(() => { const g = document.createElement('canvas').getContext('webgl2'), x = g?.getExtension('WEBGL_debug_renderer_info'); return x ? g.getParameter(x.UNMASKED_RENDERER_WEBGL) : g ? 'webgl2' : 'none'; });
  // Every shader the set uses is compiled by now; turning and opening the lid draws them all.
  await page.keyboard.press('Tab'); await page.locator('.turntable').focus(); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(400);
  console.log(JSON.stringify({ check: 'compile', engine: name, renderer, status, msToReady: ms, problems }));
  await browser.close();
}

{ // Reduced motion: the keys line shows, the turntable's name says how, and a key still turns the pot.
  const browser = await chromium.launch({ args: engines[0][2] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }), problems = watch(page);
  await page.goto(origin); await ready(page); await page.waitForTimeout(400);
  const cue = await page.evaluate(() => [...document.querySelectorAll('.turn-cue > span')].filter((s) => getComputedStyle(s).display !== 'none').map((s) => s.textContent));
  const label = await page.locator('.turntable').getAttribute('aria-label');
  const before = Number(await page.locator('.stage').getAttribute('data-yaw'));
  await page.locator('.turntable').focus(); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(500);
  const after = Number(await page.locator('.stage').getAttribute('data-yaw'));
  const transitions = await page.evaluate(() => getComputedStyle(document.querySelector('.hotspot')).transitionDuration);
  console.log(JSON.stringify({ check: 'reduced motion', cue, label, turned: after !== before, hotspotTransition: transitions, problems }));
  await browser.close();
}

{ // Context loss: the still comes back in the same frame, the buttons stay and still work, nothing throws.
  const browser = await chromium.launch({ args: engines[0][2] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } }), problems = watch(page);
  await page.goto(origin); await ready(page);
  await page.evaluate(() => document.querySelector('.room canvas').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext());
  await page.waitForTimeout(800);
  const status = await page.locator('.stage').getAttribute('data-status');
  const still = await page.locator('.still').isVisible().catch(() => false);
  await page.getByRole('button', { name: 'Last five' }).click(); await page.waitForTimeout(400);
  const panel = await page.getByRole('heading', { name: /Last five/i }).first().isVisible().catch(() => false);
  console.log(JSON.stringify({ check: 'context loss', status, stillVisible: still, lastFiveOpens: panel, problems }));
  await browser.close();
}
