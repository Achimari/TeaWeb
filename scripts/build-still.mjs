// Renders public/still/teapot.webp: the live scene's pot and cup at the wide home view, on a transparent floor,
// cropped to the drawn pixels. Run against a local server (e2e/server.ts or npm start), then encode:
//   node scripts/build-still.mjs http://localhost:3210 /tmp/still.png
//   cwebp -q 80 -alpha_q 90 -m 6 /tmp/still.png -o public/still/teapot.webp
// Update STILL in TeapotStage.tsx to the size this prints.
import { chromium } from 'playwright';
import { writeFileSync } from 'node:fs';
const [base = 'http://localhost:3210', out = 'still.png'] = process.argv.slice(2);
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1500, height: 1000 }, deviceScaleFactor: 1 });
await page.goto(base); await page.waitForSelector('.stage[data-status="ready"]'); await page.waitForTimeout(1500);
await page.addStyleTag({ content: `html,body,.tea{background:transparent!important}.book,.entry,.stickers,.hotspots,.masthead,.pencil,.panel,nextjs-portal{visibility:hidden!important}.tea::before{display:none!important}` });
await page.waitForTimeout(300);
const png = await page.locator('.turntable').screenshot({ omitBackground: true }); // the scene runs past the stage on wide screens
// Crop to the drawn pixels (alpha > 8), with a little air, in the page's own canvas.
const box = await page.evaluate(async (b64) => {
  const img = new Image(); img.src = `data:image/png;base64,${b64}`; await img.decode();
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d'); x.drawImage(img, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height).data; let l = c.width, t = c.height, r = 0, bo = 0;
  for (let y = 0; y < c.height; y++) for (let i = 0; i < c.width; i++) if (d[(y * c.width + i) * 4 + 3] > 8) { l = Math.min(l, i); r = Math.max(r, i); t = Math.min(t, y); bo = Math.max(bo, y); }
  const pad = 12; l = Math.max(0, l - pad); t = Math.max(0, t - pad); r = Math.min(c.width - 1, r + pad); bo = Math.min(c.height - 1, bo + pad);
  const o = document.createElement('canvas'); o.width = r - l + 1; o.height = bo - t + 1; o.getContext('2d').drawImage(c, l, t, o.width, o.height, 0, 0, o.width, o.height);
  return { url: o.toDataURL('image/png'), w: o.width, h: o.height };
}, png.toString('base64'));
writeFileSync(out, Buffer.from(box.url.split(',')[1], 'base64'));
console.log(box.w, box.h);
await browser.close();
