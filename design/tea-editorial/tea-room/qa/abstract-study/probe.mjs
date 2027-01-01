// While tuning the field: injects a stylesheet into the live page (or not) and prints, per size, what e2e/room.spec.ts
// checks: the sky, the arc's row at the sides and middle, and the field behind each foot, the handle, the spout and the knob.
//   node design/tea-editorial/tea-room/qa/abstract-study/probe.mjs http://localhost:3300 <css file|-> <out dir> [flat] [1440x900 …]
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium, webkit } from 'playwright';
const [origin, cssFile, out, ...rest] = process.argv.slice(2), flat = rest[0] === 'flat', sizes = flat ? rest.slice(1) : rest;
const css = cssFile === '-' ? '' : await readFile(cssFile, 'utf8');
await mkdir(out, { recursive: true });
const browser = process.env.TEA_ENGINE === 'webkit' ? await webkit.launch() : await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const Y = -0.2, rot = ([x, y, z]) => [x * Math.cos(Y) + z * Math.sin(Y), y, -x * Math.sin(Y) + z * Math.cos(Y)];
const P = { pot: rot([0, 0, 0]), cup: [3.33, 0, -0.78], handle: rot([-1.92, 1.74, 0]), spout: rot([2.42, 1.98, 0]), knob: rot([0, 2.28, 0]) };
for (const size of sizes.length ? sizes : ['1440x900', '1100x700', '820x1180', '390x844', '320x568', '667x375', '1440x500']) {
  const [width, height] = size.split('x').map(Number), context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 }), page = await context.newPage();
  if (flat) await page.addInitScript(() => { const real = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...r) { return k.startsWith('webgl') ? null : real.call(this, k, ...r); }; });
  await page.goto(origin); await page.waitForSelector(flat ? '.stage[data-status="failed"]' : '.stage[data-status="ready"][data-camera]'); await page.evaluate(() => document.fonts.ready);
  if (css) await page.addStyleTag({ content: css });
  await page.waitForTimeout(500);
  if (!flat) await page.screenshot({ path: join(out, `${size}.png`) }); else await page.screenshot({ path: join(out, `${size}-flat.png`) });
  const camera = flat ? null : await page.locator('.stage').getAttribute('data-camera');
  const hide = await page.addStyleTag({ content: '.tea * { visibility: hidden !important } .room { visibility: visible !important } .room > * { visibility: hidden !important }' });
  const r = await page.locator('.room').evaluate((n) => { const b = n.getBoundingClientRect(); return { x: b.left + scrollX, y: b.top + scrollY, width: b.width, height: b.height }; });
  const png = await page.screenshot({ fullPage: true, clip: r, scale: 'css' }); if (process.env.TEA_FIELD) await (await import('node:fs/promises')).writeFile(join(out, `${size}-field.png`), png); await hide.evaluate((n) => n.remove());
  const res = await page.evaluate(async ({ src, camera, P }) => {
    const img = new Image(); img.src = src; await img.decode();
    const c = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height }), x = c.getContext('2d'); x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data, lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    const at = (px, py) => { const i = (Math.min(c.height - 1, Math.max(0, Math.round(py))) * c.width + Math.min(c.width - 1, Math.max(0, Math.round(px)))) * 4; return 0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]); };
    const ridge = (px) => { let b = 0; for (let py = 0; py < c.height; py++) if (at(px, py) > at(px, b)) b = py; return b; };
    const o = { room: [c.width, c.height], sky: +at(c.width / 2, 2).toFixed(3), ridge: [ridge(2), ridge(c.width / 2), ridge(c.width - 3)] };
    if (camera) {
      const [px, py, pz, fl, ft, fw, fh] = camera.split(' ').map(Number), n = (v) => { const l = Math.hypot(...v); return v.map((q) => q / l); };
      const view = n([0.12, 0.4, 1]), right = n([view[2], 0, -view[0]]), up = [view[1] * right[2] - view[2] * right[1], view[2] * right[0] - view[0] * right[2], view[0] * right[1] - view[1] * right[0]];
      const t = Math.tan((26 * Math.PI) / 360), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      const proj = (p) => { const q = [p[0] - px, p[1] - py, p[2] - pz], z = -dot(q, view); return [fl + ((dot(q, right) / (z * t * (fw / fh)) + 1) / 2) * fw, ft + ((1 - dot(q, up) / (z * t)) / 2) * fh]; };
      for (const [k, p] of Object.entries(P)) { const [X, Yy] = proj(p); o[k] = `${Math.round(X)},${Math.round(Yy)} L${at(X, Yy).toFixed(2)} ridge ${ridge(X)}`; }
    }
    return o;
  }, { src: `data:image/png;base64,${png.toString('base64')}`, camera, P });
  console.log(size, JSON.stringify(res));
  await context.close();
}
await browser.close();
