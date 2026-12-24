// Read-only composition measurements: the projected pot (with its spout), belly and cup, the frame, how far down the
// actions reach with and without a running timer's badge, the draw buffer and the startup marks, at the brief's six
// sizes. Saves one screenshot per size and composition.json.
//   node design/tea-editorial/painted-stoneware/measure-composition.mjs http://localhost:3210 <out dir> [chromium|webkit]
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium, webkit } from 'playwright';

const [origin, output, engine = 'chromium'] = process.argv.slice(2);
if (!origin || !output) throw new Error('Provide origin and output directory.');
const browser = engine === 'webkit' ? await webkit.launch() : await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
await mkdir(output, { recursive: true });
const SIZES = [[1440, 900, 1], [1100, 700, 1], [820, 1180, 1], [390, 844, 3], [320, 568, 2], [667, 375, 2]];
const results = [];
for (const [width, height, dpr] of SIZES) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: dpr, hasTouch: width < 900, isMobile: width < 900 && engine === 'chromium' });
  await page.goto(origin);
  await page.waitForSelector('.stage[data-status="ready"][data-belly]', { timeout: 60_000 });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(600);
  const read = () => page.evaluate(() => {
    const stage = document.querySelector('.stage'), canvas = stage.querySelector('canvas'), box = canvas.getBoundingClientRect();
    const actions = document.querySelector('.actions').getBoundingClientRect(), first = document.querySelector('.stickers-open').getBoundingClientRect();
    const buttons = [...document.querySelectorAll('.actions button')].filter((b) => b.offsetWidth).map((b) => b.getBoundingClientRect());
    const marks = Object.fromEntries(performance.getEntriesByType('mark').filter((m) => m.name.startsWith('tea:')).map((m) => [m.name, Math.round(m.startTime)]));
    const [fw, fh] = stage.dataset.full.split('x').map(Number);
    return {
      frame: [Math.round(box.width), Math.round(box.height)], buffer: [canvas.width, canvas.height],
      full: [fw, fh], belly: Number(stage.dataset.belly), cup: Number(stage.dataset.cup), cupRatio: Number(stage.dataset.cupRatio), cupGap: Number(stage.dataset.cupGap),
      stickers: { y: Math.round(first.y), height: Math.round(first.height) }, actionsBottom: Math.round(actions.bottom),
      smallestTarget: Math.round(Math.min(...buttons.map((b) => Math.min(b.width, b.height)))), viewport: [innerWidth, innerHeight],
      scrollRange: document.documentElement.scrollHeight - innerHeight, marks,
    };
  });
  const before = await read();
  await page.screenshot({ path: join(output, `${width}x${height}.png`) });
  // A running timer's badge, as wide as it gets: does it move anything?
  await page.evaluate(() => { const b = document.createElement('span'); b.className = 'hotspot-badge'; b.textContent = '59:59'; document.querySelector('.hotspot-spout')?.append(b); });
  await page.waitForTimeout(100);
  const withBadge = await read();
  results.push({ size: `${width}x${height}@${dpr}`, ...before, badge: { actionsBottom: withBadge.actionsBottom, stickersY: withBadge.stickers.y } });
  console.log(`${width}x${height}: frame ${before.frame.join('x')} buffer ${before.buffer.join('x')} full ${before.full.join('x')} belly ${before.belly} cup ${before.cup} (${before.cupRatio}) actions ${before.stickers.y}/${before.actionsBottom} badge ${withBadge.stickers.y}/${withBadge.actionsBottom} ready ${before.marks['tea:ready']}`);
  await page.close();
}
await writeFile(join(output, 'composition.json'), `${JSON.stringify(results, null, 2)}\n`);
await browser.close();
