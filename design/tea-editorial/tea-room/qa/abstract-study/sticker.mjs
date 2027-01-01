// A real sticker on the pot under the new light: places the first original from the book and captures it at several yaws.
//   node design/tea-editorial/tea-room/qa/abstract-study/sticker.mjs http://localhost:3300 <out dir>
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright';
const [origin = 'http://localhost:3300', out = 'design/tea-editorial/tea-room/qa/abstract-study/after'] = process.argv.slice(2);
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, reducedMotion: 'reduce' });
await page.goto(origin); await page.waitForSelector('.stage[data-status="ready"]');
await page.getByRole('button', { name: 'Add stickers' }).click(); await page.waitForTimeout(1000);
await page.getByRole('button', { name: /add to the teapot/i }).first().click(); await page.waitForTimeout(800);
// Placing needs an account: a throwaway one, on the server's throwaway database.
await page.getByLabel('Username').fill(`qa_${Date.now() % 1e6}`); await page.getByLabel('Display name').fill('QA'); await page.getByLabel('Password').fill('steep it for five');
await page.getByRole('button', { name: 'Create account' }).click(); await page.waitForTimeout(5000);
for (let i = 0; i < 3 && await page.getByRole('dialog').count(); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(800); }
await page.waitForSelector('.stage[data-status="ready"]'); await page.waitForTimeout(1500);
console.log('note', await page.locator('.pot-note').textContent().catch(() => null));
for (const [i, steps] of [[0, 0], [1, 4], [2, 8], [3, 12]]) {
  if (steps) { await page.locator('.turntable').focus(); for (let k = 0; k < 4; k++) await page.keyboard.press('ArrowRight'); await page.waitForTimeout(500); }
  await page.mouse.move(5, 5); await page.screenshot({ path: join(out, `chromium-1440x900-sticker-${i}.png`) });
}
await browser.close();
