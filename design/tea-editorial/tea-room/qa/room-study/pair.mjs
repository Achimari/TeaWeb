// Two captures side by side at the same region, scaled up, with labels: before | after.
//   node design/tea-editorial/tea-room/qa/room-study/pair.mjs before.png after.png out.png [x y w h] [scale]
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const [a, b, out, ...rest] = process.argv.slice(2), [x = 0, y = 0, w = 0, h = 0, scale = 1] = rest.map(Number);
const browser = await chromium.launch(), page = await browser.newPage();
const url = async (f) => `data:image/png;base64,${(await readFile(f)).toString('base64')}`;
const png = await page.evaluate(async ({ a, b, x, y, w, h, scale }) => {
  const load = async (src) => { const i = new Image(); i.src = src; await i.decode(); return i; };
  const [A, B] = await Promise.all([load(a), load(b)]), cw = (w || A.width) * scale, ch = (h || A.height) * scale, gap = 12, head = 28;
  const c = Object.assign(document.createElement('canvas'), { width: cw * 2 + gap, height: ch + head }), g = c.getContext('2d');
  g.fillStyle = '#fbfaf7'; g.fillRect(0, 0, c.width, c.height); g.imageSmoothingQuality = 'high';
  [A, B].forEach((img, i) => { g.drawImage(img, x, y, w || img.width, h || img.height, i * (cw + gap), head, cw, ch); g.fillStyle = '#1d1b19'; g.font = '600 15px system-ui'; g.fillText(i ? 'After' : 'Before', i * (cw + gap) + 4, 19); });
  return c.toDataURL('image/png');
}, { a: await url(a), b: await url(b), x, y, w, h, scale });
await writeFile(out, Buffer.from(png.split(',')[1], 'base64'));
await browser.close();
