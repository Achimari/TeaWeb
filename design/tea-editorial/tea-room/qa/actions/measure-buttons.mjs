// Measures the four buttons under the set and screenshots the first view, per size (WxH[xDPR[x1 for touch]]):
//   node design/tea-editorial/tea-room/qa/actions/measure-buttons.mjs <out dir> 1440x900x1 390x844x3x1 667x375x3x1
import { chromium } from 'playwright';
const [out, ...sizes] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
for (const size of sizes) {
  const [w, h, dpr = 2, touch] = size.split('x').map(Number);
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: !!touch, isMobile: !!touch });
  await page.goto('http://localhost:3210'); await page.waitForSelector('.stage[data-status="ready"]'); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(700);
  const m = await page.evaluate(() => { const b = [...document.querySelectorAll('.hotspots button')].map((n) => n.getBoundingClientRect()); const a = document.querySelector('.stage > .actions').getBoundingClientRect(), f = document.querySelector('.turntable').getBoundingClientRect(), c = document.querySelector('.turn-cue').getBoundingClientRect();
    return { group: Math.round(b[3].right - b[0].left), groupCentre: Math.round((b[0].left + b[3].right) / 2), frameCentre: Math.round((f.left + f.right) / 2), actions: Math.round(a.width), cells: b.map((r) => `${Math.round(r.width)}×${Math.round(r.height)}@${Math.round(r.left)},${Math.round(r.top)}`), cue: `${Math.round(c.left)},${Math.round(c.top)} ${Math.round(c.width)}×${Math.round(c.height)}`, lastBottom: Math.round(b[3].bottom), scroll: document.documentElement.scrollHeight - innerHeight }; });
  console.log(size, JSON.stringify(m));
  await page.screenshot({ path: `${out}/${w}x${h}.png` });
  await page.close();
}
await browser.close();
