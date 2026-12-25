// The still and the live set at the same frame, per layout: the model's request is held so the page stays on its
// still, then the same region is taken live. Prints the blue glaze's extent in each and how far it moves.
//   node design/tea-editorial/tea-room/qa/ceramic-render/handoff.mjs http://localhost:3210 <out dir>
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [origin = 'http://localhost:3210', output = 'design/tea-editorial/tea-room/qa/ceramic-render/handoff'] = process.argv.slice(2);
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const glaze = async (file) => {
  const page = await browser.newPage(), src = `data:image/png;base64,${(await readFile(file)).toString('base64')}`;
  const box = await page.evaluate(async (src) => {
    const img = new Image(); img.src = src; await img.decode();
    const c = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height }), x = c.getContext('2d'); x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data; let l = Infinity, t = Infinity, r = -1, b = -1;
    for (let i = 0; i < d.length; i += 4) if (d[i + 2] > d[i] + 50 && d[i + 2] > 80) { const p = i / 4, px = p % c.width, py = Math.floor(p / c.width); l = Math.min(l, px); r = Math.max(r, px); t = Math.min(t, py); b = Math.max(b, py); }
    return { l, t, r, b };
  }, src);
  await page.close();
  return box;
};
for (const [name, width, height] of [['wide', 1440, 900], ['short', 667, 375], ['stacked', 390, 844]]) {
  const boxes = {};
  for (const mode of ['still', 'live']) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 });
    if (mode === 'still') await page.route('**/models/teapot.glb', () => {}); // never answered: the page stays on its still
    await page.goto(origin); await page.evaluate(() => document.fonts.ready);
    if (mode === 'still') { await page.waitForSelector('.still'); await page.locator('.still').evaluate((img) => img.decode()); }
    else await page.waitForSelector('.stage[data-status="ready"]');
    await page.waitForTimeout(700);
    const box = await page.locator('.turntable').boundingBox(), x = Math.max(0, box.x - 30);
    const file = join(output, `${name}-${mode}.png`);
    await page.screenshot({ path: file, clip: { x, y: Math.max(0, box.y - 40), width: Math.min(width - x, box.width + 60), height: box.height + 60 } });
    boxes[mode] = await glaze(file);
    await page.close();
  }
  const { still: s, live: v } = boxes, dpr = 2;
  console.log(name, JSON.stringify({ still: s, live: v, shiftCssPx: [(v.l - s.l) / dpr, (v.t - s.t) / dpr, (v.r - s.r) / dpr, (v.b - s.b) / dpr] }));
}
await browser.close();
