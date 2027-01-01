// The still against the live set, pixel by pixel, for the crops ceramic-render/handoff.mjs writes (that script's blue
// test now finds the blue field too, so its boxes span the room). Prints the mean difference (0–255) and the share of
// pixels that differ by more than 48 in any channel, and writes a difference image per layout.
//   node design/tea-editorial/tea-room/qa/abstract-study/handoff-diff.mjs <dir of *-still.png and *-live.png>
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
const [dir = 'design/tea-editorial/tea-room/qa/abstract-study/handoff'] = process.argv.slice(2);
const browser = await chromium.launch(), page = await browser.newPage();
for (const name of ['wide', 'short', 'stacked']) {
  const [a, b] = await Promise.all(['still', 'live'].map(async (m) => `data:image/png;base64,${(await readFile(join(dir, `${name}-${m}.png`))).toString('base64')}`));
  const r = await page.evaluate(async ([a, b]) => {
    const load = async (src) => { const i = new Image(); i.src = src; await i.decode(); const c = Object.assign(document.createElement('canvas'), { width: i.width, height: i.height }), x = c.getContext('2d'); x.drawImage(i, 0, 0); return { c, d: x.getImageData(0, 0, c.width, c.height) }; };
    const A = await load(a), B = await load(b), out = new ImageData(A.c.width, A.c.height); let sum = 0, big = 0;
    for (let i = 0; i < A.d.data.length; i += 4) { const m = Math.max(...[0, 1, 2].map((k) => Math.abs(A.d.data[i + k] - B.d.data[i + k]))); sum += m; if (m > 48) big++; out.data.set([m * 3, m * 3, m * 3, 255], i); }
    const c = Object.assign(document.createElement('canvas'), { width: A.c.width, height: A.c.height }); c.getContext('2d').putImageData(out, 0, 0);
    return { mean: sum / (A.d.data.length / 4), big: big / (A.d.data.length / 4), png: c.toDataURL('image/png') };
  }, [a, b]);
  await writeFile(join(dir, `${name}-diff.png`), Buffer.from(r.png.split(',')[1], 'base64'));
  console.log(name, `mean ${r.mean.toFixed(2)}, ${(100 * r.big).toFixed(2)}% of pixels differ by more than 48`);
}
await browser.close();
