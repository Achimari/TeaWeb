// Same-pose captures of the room and the live set at the seven checked sizes, for before/after comparisons of the
// room image, its crop and the light. Rest, two quarter turns, the lid open and (wide, phone) close crops of the foot
// and handle shadow; plus the camera, the belly and where the shadow receiver's front edge projects. Run against a
// local server (npm run dev, or e2e/server.ts):
//   node design/tea-editorial/tea-room/qa/room-study/compare.mjs http://localhost:3000 design/tea-editorial/tea-room/qa/room-study/after
// TEA_GPU=1 draws with the machine's GPU; the default is SwiftShader, as CI. TEA_ENGINE=webkit for Safari's engine.
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium, webkit } from 'playwright';

const [origin = 'http://localhost:3000', output = 'design/tea-editorial/tea-room/qa/room-study/out'] = process.argv.slice(2);
const engine = process.env.TEA_ENGINE === 'webkit' ? webkit : chromium, gpu = process.env.TEA_GPU === '1';
const only = process.env.TEA_SIZES?.split(',');
const browser = await engine.launch(engine === webkit ? {} : { args: gpu ? ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
await mkdir(output, { recursive: true });
const report = {};
const SIZES = { '1440x900': [1440, 900, false], '1100x700': [1100, 700, false], '820x1180': [820, 1180, true], '390x844': [390, 844, true], '320x568': [320, 568, true], '667x375': [667, 375, true], '1440x500': [1440, 500, false] };
const settle = (page) => page.waitForFunction(() => { const s = document.querySelector('.stage'); return s?.dataset.status === 'ready' && s.dataset.set && !s.hasAttribute('data-moving') && !s.hasAttribute('data-turning'); }, null, { timeout: 60_000 }).then(() => page.waitForTimeout(300));
async function turn(page, steps) { await page.locator('.turntable').focus(); for (let i = 0; i < steps; i++) await page.keyboard.press('ArrowRight'); await settle(page); }

// The camera from data-camera (position, frame in the canvas, canvas size), and the stage's fixed basis
// (teapot-scene.ts: view (0.12, 0.4, 1), 26° vertical field, setViewOffset): a world point in the room's CSS px.
function projector(camera) {
  const [px, py, pz, fl, ft, fw, fh] = camera.split(' ').map(Number);
  const n = (v) => { const l = Math.hypot(...v); return v.map((c) => c / l); };
  const view = n([0.12, 0.4, 1]), right = n([view[2], 0, -view[0]]), up = [view[1] * right[2] - view[2] * right[1], view[2] * right[0] - view[0] * right[2], view[0] * right[1] - view[1] * right[0]];
  const t = Math.tan((26 * Math.PI) / 360), aspect = fw / fh;
  return (p) => {
    const d = [p[0] - px, p[1] - py, p[2] - pz], x = d[0] * right[0] + d[1] * right[1] + d[2] * right[2], y = d[0] * up[0] + d[1] * up[1] + d[2] * up[2], z = -(d[0] * view[0] + d[1] * view[1] + d[2] * view[2]);
    const sx = x / (z * t * aspect), sy = y / (z * t); // −1..1 across the frame
    return [Math.round(fl + ((sx + 1) / 2) * fw), Math.round(ft + ((1 - sy) / 2) * fh)];
  };
}

// Where the photograph lies in the room, in the room's CSS px: the ::before box stands on the room's foot, and the image
// covers it at its own aspect, placed by background-position (globals.css: .room::before).
const crop = (page) => page.evaluate(() => {
  const room = document.querySelector('.room'), r = room.getBoundingClientRect(), css = getComputedStyle(room, '::before');
  const boxH = parseFloat(css.height), boxTop = r.height - boxH, [px, py] = css.backgroundPosition.split(' ').map((v) => parseFloat(v) / 100);
  if (!/cover/.test(css.backgroundSize)) return { legacy: css.backgroundPosition + ' / ' + css.backgroundSize };
  const scale = Math.max(r.width / 1536, boxH / 1024), width = 1536 * scale, height = 1024 * scale;
  return { left: Math.round((r.width - width) * px), top: Math.round(boxTop + (boxH - height) * py), width: Math.round(width), height: Math.round(height) };
});
for (const [name, [width, height, touch]] of Object.entries(SIZES)) {
  if (only && !only.includes(name)) continue;
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch && engine !== webkit, reducedMotion: 'reduce' });
  const page = await context.newPage(), stem = (s) => join(output, `${name}-${s}.png`);
  const rooms = []; page.on('request', (r) => { if (/\/room\//.test(new URL(r.url()).pathname)) rooms.push(new URL(r.url()).pathname); });
  await page.goto(origin); await page.addStyleTag({ content: 'nextjs-portal{display:none!important}' }); await page.evaluate(() => document.fonts.ready); await settle(page);
  const info = await page.evaluate(() => { const s = document.querySelector('.stage'), r = document.querySelector('.room').getBoundingClientRect(); return { camera: s.dataset.camera, belly: Number(s.dataset.belly), set: s.dataset.set, room: [Math.round(r.width), Math.round(r.height)], background: getComputedStyle(document.querySelector('.room'), '::before').backgroundPosition + ' / ' + getComputedStyle(document.querySelector('.room'), '::before').backgroundSize }; });
  const at = projector(info.camera), photo = await crop(page);
  // The photograph's landmarks (tea-room-study.webp, as fractions of the image): the panes end at 0.283 of its height,
  // the sill's front at 0.376 and the table's rear edge runs from 0.363 at the left to 0.45 at the right.
  const edge = ([x]) => Math.round(photo.top + photo.height * (0.363 + 0.087 * ((x - photo.left) / photo.width)));
  const potFoot = at([0, 0, 0]), cupFoot = at([3.33, 0, -0.78]), knob = at([0, 2.26, 0]);
  report[name] = { ...info, photo, potFoot, cupFoot, knob, rearEdge: { atKnob: edge(knob), atPot: edge(potFoot), atCup: edge(cupFoot) }, paneBottom: Math.round(photo.top + 0.283 * photo.height),
    blank: photo.left > 0.5 || photo.top > 0.5 || photo.left + photo.width < info.room[0] - 0.5 || photo.top + photo.height < info.room[1] - 0.5, receiverFront: [at([0, 0, 3.1]), at([3.33, 0, 3.1])], rooms };
  await page.screenshot({ path: stem('rest') });
  await turn(page, 6); await page.screenshot({ path: stem('090') });
  await turn(page, 6); await page.screenshot({ path: stem('180') });
  await turn(page, 12);
  if (['1440x900', '390x844'].includes(name)) {
    await page.evaluate(() => document.activeElement?.blur()); await page.waitForTimeout(100);
    const [x0, y0, x1, y1] = info.set.split(' ').map(Number), f = await page.locator('.turntable').boundingBox(), w = x1 - x0, h = y1 - y0;
    await page.screenshot({ path: stem('foot'), clip: { x: Math.max(0, f.x + x0 - 20), y: f.y + y0 + h * 0.4, width: Math.min(width - f.x - x0 + 20, w * 0.62), height: Math.min(height - f.y - y0 - h * 0.4, h * 0.6 + 140) } });
  }
  await page.getByRole('button', { name: /^join the line/i }).click(); await settle(page);
  await page.screenshot({ path: stem('lid-open') });
  await context.close();
}
await writeFile(join(output, 'report.json'), `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify(report, null, 1));
await browser.close();
