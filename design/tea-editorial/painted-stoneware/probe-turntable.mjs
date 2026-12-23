// Read-only browser measurements. Run from the repo root with Playwright's browsers installed.
// node design/tea-editorial/painted-stoneware/probe-turntable.mjs http://localhost:3000 /tmp/teaweb-turntable
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium, webkit } from 'playwright';

const [origin, output, engine = 'chromium'] = process.argv.slice(2);
if (!origin || !output || !['chromium', 'webkit'].includes(engine)) {
  throw new Error('Provide origin, output directory and optionally chromium or webkit.');
}
const browser = engine === 'webkit'
  ? await webkit.launch()
  : await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
await mkdir(output, { recursive: true });

async function state(page) {
  return page.evaluate(() => {
    const stage = document.querySelector('.stage');
    const canvas = stage.querySelector('canvas');
    const still = stage.querySelector('img.still');
    const bounds = canvas.getBoundingClientRect();
    const definition = document.querySelector('.definition').getBoundingClientRect();
    const yaw = stage.getAttribute('data-yaw');
    return {
      status: stage.dataset.status,
      yaw: yaw === null ? null : Number(yaw),
      turning: stage.hasAttribute('data-turning') || stage.hasAttribute('data-moving'),
      scrollY: window.scrollY,
      scrollRange: document.documentElement.scrollHeight - window.innerHeight,
      visualHeight: window.visualViewport?.height,
      documentWidth: document.documentElement.scrollWidth,
      canvas: { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height },
      definition: { x: definition.x, y: definition.y, width: definition.width, height: definition.height },
      buffer: { width: canvas.width, height: canvas.height },
      effectiveDpr: bounds.width ? canvas.width / bounds.width : null,
      still: still && { width: still.naturalWidth, height: still.naturalHeight },
      systemReduced: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      sceneMarks: Object.fromEntries(performance.getEntriesByType('mark')
        .filter((entry) => entry.name.startsWith('tea:')).map((entry) => [entry.name, Math.round(entry.startTime)])),
    };
  });
}

async function settled(page) {
  let previous;
  let unchanged = 0;
  for (let attempt = 0; attempt < 35; attempt++) {
    await page.waitForTimeout(140);
    const next = await state(page);
    unchanged = !next.turning && previous?.yaw === next.yaw && previous?.scrollY === next.scrollY ? unchanged + 1 : 0;
    if (unchanged === 2) return next;
    previous = next;
  }
  return previous;
}

const profiles = [
  { name: 'desktop', width: 1440, height: 900, dpr: 1 },
  { name: 'desktop-retina', width: 1440, height: 900, dpr: 2 },
  { name: 'near-fit', width: 1440, height: 900, dpr: 1, overflow: 3 },
  { name: 'threshold', width: 1055, height: 560, dpr: 1 },
  { name: 'short-wide', width: 1440, height: 530, dpr: 1 },
  { name: 'landscape', width: 667, height: 375, dpr: 3, touch: true },
  { name: 'phone', width: 390, height: 844, dpr: 3, touch: true },
  { name: 'small-phone', width: 320, height: 568, dpr: 2, touch: true },
  { name: 'tablet', width: 820, height: 1180, dpr: 2, touch: true },
  { name: 'desktop-reduced', width: 1440, height: 900, dpr: 1, reducedMotion: 'reduce' },
  { name: 'phone-fallback', width: 390, height: 844, dpr: 3, touch: true, flat: true },
];

async function probe(profile) {
  const { name, width, height, dpr, touch, flat, overflow, reducedMotion } = profile;
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: dpr, hasTouch: !!touch, isMobile: !!touch, reducedMotion });
  const page = await context.newPage();
  const messages = [];
  const assets = [];
  page.on('console', (message) => {
    if (/three|shader|webgl/i.test(message.text()) && message.type() !== 'log') messages.push(message.text().split('\n').slice(0, 3).join('\n'));
  });
  page.on('pageerror', (error) => messages.push(error.message));
  page.on('response', (response) => {
    const path = new URL(response.url()).pathname;
    if (path.endsWith('.glb') || path.endsWith('.webp')) assets.push({ path, status: response.status() });
  });
  if (flat) await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
      return /^webgl/.test(kind) ? null : original.call(this, kind, ...args);
    };
  });

  try {
    await page.goto(origin, { waitUntil: 'domcontentloaded' });
    await page.locator('.stage:is([data-status=ready], [data-status=failed])').waitFor({ timeout: 20_000 }).catch(() => {});
    await page.evaluate(() => document.fonts.ready);
    if (overflow) await page.addStyleTag({ content: `html { min-height: calc(100vh + ${overflow}px); }` });
    const home = await settled(page);
    const stem = join(output, name);
    if (['desktop', 'desktop-retina', 'phone', 'phone-fallback', 'landscape'].includes(name)) {
      await page.screenshot({ path: `${stem}.png` });
    }
    const wheel = async (x, y, amount) => {
      await page.mouse.move(x, y);
      await page.mouse.wheel(0, amount);
      return settled(page);
    };
    const canvas = home.canvas;
    const centreX = canvas.x + canvas.width / 2;
    const centreY = Math.max(12, Math.min(height - 12, canvas.y + canvas.height / 2));
    let outsideDown, beforeScene, sceneDown, sceneUp;
    // Playwright's mobile WebKit profile cannot dispatch a mouse wheel or a Chromium CDP touch gesture.
    if (engine !== 'webkit' || !touch) {
      const defX = Math.max(8, Math.min(width - 8, home.definition.x + home.definition.width / 2));
      const defY = Math.max(8, Math.min(height - 8, home.definition.y + home.definition.height / 2));
      outsideDown = await wheel(defX, defY, 200);
      await wheel(defX, defY, -200);
      beforeScene = await settled(page);
      sceneDown = await wheel(centreX, centreY, 200);
      sceneUp = await wheel(centreX, centreY, -200);
    }
    let swipe;
    if (touch && !flat && engine === 'chromium') {
      const session = await context.newCDPSession(page);
      const before = await settled(page);
      await session.send('Input.synthesizeScrollGesture', {
        x: Math.round(centreX), y: Math.round(centreY), yDistance: -200, gestureSourceType: 'touch', speed: 750,
      });
      const down = await settled(page);
      await session.send('Input.synthesizeScrollGesture', {
        x: Math.round(centreX), y: Math.round(centreY - 30), yDistance: 200, gestureSourceType: 'touch', speed: 750,
      });
      swipe = { before, down, up: await settled(page) };
    }
    return { profile, home, outsideDown, beforeScene, sceneDown, sceneUp, swipe, assets, messages };
  } finally {
    await context.close();
  }
}

try {
  const recording = [];
  const selected = process.env.TEA_PROBE_PROFILES?.split(',') ?? profiles.map(({ name }) => name);
  for (const profile of profiles.filter(({ name }) => selected.includes(name))) {
    const record = await probe(profile);
    recording.push(record);
    const degrees = (from, to) => from?.yaw == null || to?.yaw == null
      ? 'unavailable'
      : Number(((to.yaw - from.yaw) * 180 / Math.PI).toFixed(1));
    console.log(JSON.stringify({
      profile: profile.name, status: record.home.status, scrollRange: record.home.scrollRange,
      outsideDegrees: degrees(record.home, record.outsideDown),
      sceneDegrees: degrees(record.beforeScene, record.sceneDown),
      touchDegrees: record.swipe && degrees(record.swipe.before, record.swipe.down),
      effectiveDpr: Number(record.home.effectiveDpr?.toFixed(2)),
    }));
  }
  await writeFile(join(output, 'turntable.json'), `${JSON.stringify(recording, null, 2)}\n`);
} finally {
  await browser.close();
}
