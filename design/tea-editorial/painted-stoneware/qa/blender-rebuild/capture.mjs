// The handoff screenshots, per engine and size: first view, the first turn, the open book, the line panel signed out
// and signed in, and no WebGL; plus a full turn (eight steps) and the open lid at 1440×900. Read-only apart from the
// throwaway accounts it registers: run it only against a local server on a throwaway database (e2e/server.ts).
//   node design/tea-editorial/painted-stoneware/qa/blender-rebuild/capture.mjs http://localhost:3210 <out> [chromium|webkit]
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium, webkit } from 'playwright';

const [origin, out, engine = 'chromium'] = process.argv.slice(2);
const launch = engine === 'webkit' ? () => webkit.launch() : () => chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const SIZES = [[1440, 900, 1], [1100, 700, 1], [820, 1180, 2, true], [390, 844, 3, true], [320, 568, 2, true], [667, 375, 3, true]];
const NO_WEBGL = () => { const real = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return kind.startsWith('webgl') ? null : real.call(this, kind, ...rest); }; };
const browser = await launch();
const tls = { ignoreHTTPSErrors: origin.startsWith('https:') }; // WebKit keeps a Secure cookie only over HTTPS: use e2e/https-proxy.ts
const dir = join(out, engine); await mkdir(dir, { recursive: true });
let n = 0;
const settle = (page) => page.waitForFunction(() => !document.querySelector('.stage')?.hasAttribute('data-turning'), null, { timeout: 5000 }).catch(() => {}).then(() => page.waitForTimeout(500));
const closePanel = async (page) => { await page.keyboard.press('Escape'); await page.waitForTimeout(400); };

for (const [width, height, dpr, touch] of SIZES) {
  const name = `${width}x${height}`, shot = (page, what) => page.screenshot({ path: join(dir, `${name}-${what}.png`) });
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: engine === 'webkit' ? Math.min(dpr, 2) : dpr, hasTouch: !!touch, isMobile: !!touch && engine === 'chromium', ...tls });
  const page = await context.newPage();
  await page.goto(origin); await page.waitForSelector('.stage[data-status="ready"]', { timeout: 60000 }); await page.waitForTimeout(800);
  await shot(page, '1-first-view');
  // First turn: a drag across a fifth of the set (input-neutral, so every engine and size turns the same way).
  const box = await page.locator('.stage canvas.scene').boundingBox();
  await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.3); await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.3, { steps: 8 }); await page.mouse.up();
  await settle(page); await shot(page, '2-first-turn');
  await page.getByRole('button', { name: 'Add stickers' }).click(); await page.waitForTimeout(900); await shot(page, '3-book');
  await page.getByRole('button', { name: 'Add stickers' }).click().catch(() => closePanel(page)); await page.waitForTimeout(500);
  await page.getByRole('button', { name: /^Join the line/ }).click(); await page.waitForSelector('.panel-body [data-autofocus]'); await page.waitForTimeout(900);
  await shot(page, '4-line-signed-out');
  await closePanel(page);
  const username = `s${engine[0]}${width}_${++n}${Math.floor(Math.random() * 1e4)}`; // at most 20 characters
  const status = await page.evaluate(async (username) => (await fetch('/api/account/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, name: 'Mia', password: 'steep it for five' }) })).status, username);
  if (status !== 200) throw new Error(`register answered ${status}`);
  await page.reload(); await page.waitForSelector('.stage[data-status="ready"]', { timeout: 60000 });
  await page.getByRole('button', { name: /^Join the line/ }).click(); await page.getByRole('button', { name: 'Join as Mia' }).waitFor(); await page.waitForTimeout(900);
  await shot(page, '5-line-signed-in');
  await context.close();
  const flat = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: engine === 'webkit' ? Math.min(dpr, 2) : dpr, hasTouch: !!touch, ...tls });
  await flat.addInitScript(NO_WEBGL);
  const plain = await flat.newPage(); await plain.goto(origin); await plain.waitForSelector('.stage[data-status="failed"]', { timeout: 30000 });
  await plain.waitForTimeout(500); await plain.screenshot({ path: join(dir, `${name}-6-no-webgl.png`) });
  await flat.close();
  console.log(engine, name, 'done');
}

// A full turn in eight steps (the arrow keys turn 15°, so three presses a step) and the open lid, at 1440×900.
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...tls });
const page = await context.newPage();
await page.goto(origin); await page.waitForSelector('.stage[data-status="ready"]', { timeout: 60000 });
const stage = page.locator('.stage canvas.scene');
await page.locator('.turntable').focus();
for (let step = 0; step < 8; step++) {
  await stage.screenshot({ path: join(dir, `turn-${String(step * 45).padStart(3, '0')}.png`) });
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
  await settle(page);
}
await page.keyboard.press('Home'); await settle(page);
await page.getByRole('button', { name: /^Join the line/ }).click(); await page.waitForTimeout(1600);
await stage.screenshot({ path: join(dir, 'lid-open.png') });
await context.close();
await browser.close();
console.log(engine, 'turn and lid done');
