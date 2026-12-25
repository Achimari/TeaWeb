// How many pixels of each image are clipped to white, and its brightest channel value:
//   node design/tea-editorial/tea-room/qa/ceramic-render/clip-stats.mjs a.png b.png
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
const browser = await chromium.launch(), page = await browser.newPage();
for (const file of process.argv.slice(2)) {
  const url = `data:image/png;base64,${readFileSync(file).toString('base64')}`;
  const stats = await page.evaluate(async (src) => {
    const img = new Image(); img.src = src; await img.decode();
    const c = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height }), x = c.getContext('2d'); x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data; let clipped = 0, max = 0;
    for (let i = 0; i < d.length; i += 4) { const lo = Math.min(d[i], d[i + 1], d[i + 2]); if (lo >= 250) clipped++; max = Math.max(max, d[i], d[i + 1], d[i + 2]); }
    return { clipped, of: d.length / 4, max };
  }, url);
  console.log(file.split('/').slice(-2).join('/'), JSON.stringify(stats));
}
await browser.close();
