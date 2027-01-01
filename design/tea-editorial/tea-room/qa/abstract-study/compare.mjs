// Same-state captures of the first view for the room's before/after: at rest, half a turn, the lid open, the tea panel,
// the book, 200% text and without WebGL, at every checked size, in Chromium (the machine's GPU) and WebKit. Prints each
// size's belly, camera and the room's box.
//   node design/tea-editorial/tea-room/qa/abstract-study/compare.mjs http://localhost:3300 <out dir> [chromium|webkit] [1440x900 …]
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium, webkit } from 'playwright';

const [origin = 'http://localhost:3300', out = 'design/tea-editorial/tea-room/qa/abstract-study/out', engine = 'chromium', ...picked] = process.argv.slice(2);
const SIZES = picked.length ? picked : ['1440x900', '1100x700', '820x1180', '390x844', '320x568', '667x375', '1440x500'];
const STATES = (process.env.TEA_STATES ?? 'rest,turn,lid,panel,book,text,flat').split(',');
await mkdir(out, { recursive: true });
const browser = engine === 'webkit' ? await webkit.launch() : await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const settle = (page) => page.waitForFunction(() => { const s = document.querySelector('.stage'); return s?.dataset.status === 'ready' && s.dataset.set && !s.hasAttribute('data-moving') && !s.hasAttribute('data-turning'); }, null, { timeout: 60_000 }).then(() => page.waitForTimeout(400));
const noGl = () => { const real = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return kind.startsWith('webgl') ? null : real.call(this, kind, ...rest); }; };

for (const size of SIZES) {
  const [width, height] = size.split('x').map(Number), touch = width < 900;
  const open = async (flat = false) => {
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: touch, reducedMotion: 'reduce' });
    const page = await context.newPage(); if (flat) await page.addInitScript(noGl);
    await page.goto(origin); await page.evaluate(() => document.fonts.ready);
    if (flat) { await page.waitForSelector('.stage[data-status="failed"]'); await page.locator('.still').evaluate((img) => img.decode()); await page.waitForTimeout(300); } else await settle(page);
    return { context, page };
  };
  const shot = (page, state) => page.screenshot({ path: join(out, `${engine}-${size}-${state}.png`) });
  const { context, page } = await open();
  const info = await page.evaluate(() => { const s = document.querySelector('.stage'), r = document.querySelector('.room').getBoundingClientRect(); return { belly: s.dataset.belly, camera: s.dataset.camera, room: [r.left, r.top, r.width, r.height].map(Math.round) }; });
  console.log(engine, size, JSON.stringify(info));
  if (STATES.includes('rest')) await shot(page, 'rest');
  if (STATES.includes('turn')) { await page.locator('.turntable').focus(); for (let i = 0; i < 12; i++) await page.keyboard.press('ArrowRight'); await settle(page); await shot(page, 'turn'); await page.keyboard.press('Home'); await settle(page); }
  if (STATES.includes('lid')) { await page.getByRole('button', { name: /^join the line/i }).click(); await page.waitForTimeout(900); await settle(page); await shot(page, 'lid'); await page.keyboard.press('Escape'); await page.waitForTimeout(700); }
  if (STATES.includes('panel')) { await page.getByRole('button', { name: /^tea timer/i }).click(); await page.waitForTimeout(900); await shot(page, 'panel'); await page.keyboard.press('Escape'); await page.waitForTimeout(700); }
  if (STATES.includes('book')) { await page.getByRole('button', { name: 'Add stickers' }).click(); await page.waitForTimeout(1400); await shot(page, 'book'); await page.keyboard.press('Escape'); await page.waitForTimeout(700); }
  if (STATES.includes('text')) { await page.addStyleTag({ content: 'html { font-size: 200% }' }); await page.waitForTimeout(900); await settle(page); await shot(page, 'text'); }
  await context.close();
  if (STATES.includes('flat')) { const flat = await open(true); await shot(flat.page, 'flat'); await flat.context.close(); }
}
await browser.close();
