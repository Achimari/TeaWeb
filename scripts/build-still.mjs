// Renders public/still/room-{wide,short,stacked}.webp: the pot, cup and shadows on transparency at the home
// view, with some room to spare round the edges, so the still can stand in for the canvas at
// sizes near the reference one. Run against a local server (e2e/server.ts or npm start), with cwebp on the PATH:
//   node scripts/build-still.mjs http://localhost:3210
// It prints, per layout, the still's size and where the frame sits in it: copy them into STILLS (TeapotStage.tsx) and
// the .still rules (globals.css: --sw --sh --sx --sy, and --sp's reference frame height).
import { chromium } from 'playwright';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const [base = 'http://localhost:3210'] = process.argv.slice(2);
const work = mkdtempSync(join(tmpdir(), 'tea-still-'));
// The reference size of each layout, and how far past its room layer the still reaches (px: top, right, bottom, left).
const LAYOUTS = {
  wide: { viewport: [1440, 900], spare: [100, 300, 260, 0] },
  short: { viewport: [667, 375], spare: [40, 120, 80, 0] },
  stacked: { viewport: [390, 844], spare: [0, 60, 200, 60] },
};
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const [name, { viewport: [width, height], spare: [t, r, b, l] }] of Object.entries(LAYOUTS)) {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
  await page.goto(base); await page.waitForSelector('.stage[data-status="ready"][data-camera]');
  // Everything but the room's canvas goes; the room layer grows by the spare margins (the camera keeps the frame's
  // projection, so the set stays exactly where it is), and nothing clips it.
  await page.addStyleTag({ content: `.tea{overflow:visible!important}.masthead,.entry,.actions,.turn-cue,.hotspot-pin,.tear,.tear-upright,.stage-note,nextjs-portal{visibility:hidden!important}
    html,body,.tea,.room{background:transparent!important}.room::before{display:none!important}
    .room{margin:-${t}px -${r}px -${b}px -${l}px!important;overflow:visible!important}` });
  await page.waitForFunction(() => document.querySelector('.stage')?.getAttribute('data-camera')?.split(' ')[7] !== undefined);
  await page.waitForTimeout(1200);
  const camera = (await page.locator('.stage').getAttribute('data-camera')).split(' ').map(Number);
  const png = join(work, `${name}.png`), webp = `public/still/room-${name}.webp`;
  // Grab the canvas where it is, past the viewport's edges, without scrolling: scrolling turns the pot and moves the
  // sticky stage under the crop. Shifted right by the left spare so its whole box lies at x >= 0.
  await page.addStyleTag({ content: `.tea{translate:${l}px 0}` }); await page.waitForTimeout(300);
  const box = await page.locator('.room canvas').evaluate((c) => { const r = c.getBoundingClientRect(); return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: r.height }; });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  // CDP truncates fractional sizes. Match the rounded dimensions used by the picture and its CSS.
  const clip = { x: Math.round(box.x), y: Math.round(box.y), width: Math.round(box.width), height: Math.round(box.height), scale: 1 };
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true, clip });
  writeFileSync(png, Buffer.from(data, 'base64'));
  execFileSync('cwebp', ['-q', '64', '-m', '6', '-sharp_yuv', png, '-o', webp], { stdio: 'ignore' });
  const [, , , fx, fy, fw, fh, cw, ch] = camera;
  console.log(`${name}: still ${Math.round(cw)}×${Math.round(ch)}, ${statSync(webp).size} bytes; frame at ${fx.toFixed(1)}, ${fy.toFixed(1)}, ${fw.toFixed(1)}×${fh.toFixed(1)}`);
  await page.close();
}
await browser.close();
