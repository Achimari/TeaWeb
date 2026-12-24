// Quick looks while working: the closed page and the open book at the given sizes, plus the open book's geometry.
//   node design/tea-editorial/tea-room/qa/quick.mjs http://localhost:3300 <out dir> [1440x900 390x844 …]
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';

const [origin, out, ...sizes] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const size of sizes.length ? sizes : ['1440x900', '390x844']) {
  const [width, height] = size.split('x').map(Number), touch = width < 900;
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch && width < height });
  const page = await context.newPage();
  await page.goto(origin); await page.waitForSelector('.stage[data-status="ready"]', { timeout: 60000 }); await page.waitForTimeout(900);
  await page.screenshot({ path: join(out, `${size}-closed.png`) });
  await page.getByRole('button', { name: 'Add stickers' }).click(); await page.waitForTimeout(1200);
  await page.screenshot({ path: join(out, `${size}-book.png`) });
  console.log(size, JSON.stringify(await page.evaluate(() => {
    const r = document.querySelector('.volume').getBoundingClientRect(), act = document.querySelector('.page .piece-act')?.getBoundingClientRect();
    return { book: [Math.round(r.width), Math.round(r.height)], centre: [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)], pages: document.querySelectorAll('.spread > .page').length, place: document.querySelector('.book-place')?.textContent, action: act ? act.bottom <= innerHeight && act.bottom <= r.bottom : null, belly: document.querySelector('.stage').dataset.belly };
  })));
  await context.close();
}
await browser.close();
