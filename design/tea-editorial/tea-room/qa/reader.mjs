// The reader pass's captures: at each size the closed page, the open reader, drawing, a turn held mid-way, a
// placement confirmed beside its mark, See it there on the pot and the return to the mark; then, at a laptop and a
// phone, the no-WebGL fallback, a long display name and title, a failed ink request, 200% text and reduced motion.
// Writes <out>/<size>-<state>.jpg and <out>/geometry.json (the book's size and centre, its pages and place, whether
// the first mark's action is in view, and the pot's belly). Run it against a disposable database:
//   node design/tea-editorial/tea-room/qa/reader.mjs http://localhost:3300 <out dir> [1440x900 390x844 …]
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { chromium } from 'playwright';

const [origin, out, ...asked] = process.argv.slice(2);
const SIZES = asked.length ? asked : ['1440x900', '1100x700', '820x1180', '390x844', '320x568', '667x375', '1440x500'];
const EXTRAS = ['1440x900', '390x844'];
await mkdir(out, { recursive: true });
const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const byte = () => Math.floor(Math.random() * 254) + 1, geometry = {};
// Points are x, y, pressure triples.
const ART = { v: 1, strokes: [{ ink: 0, nib: 2, points: [0.2, 0.3, 0.5, 0.5, 0.2, 0.5, 0.8, 0.5, 0.5, 0.6, 0.8, 0.5] }, { ink: 1, nib: 1, points: [0.25, 0.7, 0.5, 0.5, 0.55, 0.5, 0.75, 0.75, 0.5] }] };

async function visit(size, { flat = false, reduced = false, text = 100 } = {}) {
  const [width, height] = size.split('x').map(Number), touch = width < 900;
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1, hasTouch: touch, isMobile: touch && width < height,
    reducedMotion: reduced ? 'reduce' : 'no-preference', extraHTTPHeaders: { 'X-Forwarded-For': `10.${byte()}.${byte()}.${byte()}` } });
  const page = await context.newPage();
  if (flat) await page.addInitScript(() => { const real = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (kind, ...rest) { return kind.startsWith('webgl') ? null : real.call(this, kind, ...rest); }; });
  await page.goto(origin); await page.waitForSelector(`.stage[data-status="${flat ? 'failed' : 'ready'}"]`, { timeout: 60000 });
  if (text !== 100) await page.addStyleTag({ content: `html { font-size: ${text}% !important; }` });
  await page.waitForTimeout(900);
  return { context, page };
}
const api = (page, method, path, body) => page.evaluate(async ({ method, path, body }) => {
  const r = await fetch(path, { method, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }); return { status: r.status, body: await r.json() };
}, { method, path, body });
const shoot = (page, size, state) => page.screenshot({ path: join(out, `${size}-${state}.jpg`), quality: 82 });
const open = async (page) => { await page.getByRole('button', { name: 'Add stickers' }).click(); await page.waitForTimeout(1100); };
const measure = (page) => page.evaluate(() => {
  const r = document.querySelector('.volume').getBoundingClientRect(), act = document.querySelector('.spread .page .piece-act')?.getBoundingClientRect();
  return { book: [Math.round(r.width), Math.round(r.height)], centre: [Math.round(r.left + r.width / 2), Math.round(r.top + r.height / 2)], viewport: [innerWidth, innerHeight],
    pages: document.querySelectorAll('.spread > .page').length, place: document.querySelector('.book-place')?.textContent,
    titles: [...document.querySelectorAll('.spread .piece-title')].map((n) => n.textContent),
    firstAction: act ? act.top >= 0 && act.bottom <= innerHeight && act.bottom <= r.bottom : null, belly: Number(document.querySelector('.stage').dataset.belly) || null };
});

for (const size of SIZES) {
  const { context, page } = await visit(size);
  await shoot(page, size, '1-closed');
  await open(page); await shoot(page, size, '2-reader'); geometry[size] = await measure(page);
  await page.getByRole('button', { name: 'Draw' }).click(); await page.waitForTimeout(500); await shoot(page, size, '3-drawing');
  await page.getByRole('button', { name: 'Back to the book' }).click(); await page.waitForTimeout(400);
  // A turn held in the air: the leaf's animations are paused as they start.
  await page.evaluate(() => { const real = Element.prototype.animate; Element.prototype.animate = function (...a) { const motion = real.apply(this, a); motion.pause(); motion.currentTime = 230; return motion; }; });
  await page.getByRole('button', { name: 'Next' }).click(); await page.waitForTimeout(200); await shoot(page, size, '4-mid-turn');
  await context.close();

  // A member places a mark, sees it on the pot and comes back to it.
  const member = await visit(size), p = member.page;
  const username = `qa_${randomUUID().slice(0, 8)}`;
  await api(p, 'POST', '/api/account/register', { username, name: 'Mia', password: 'steep it for five' });
  await p.goto(origin); await p.waitForSelector('.stage[data-status="ready"]', { timeout: 60000 }); await p.waitForTimeout(600);
  await open(p);
  for (let i = 0; i < 12 && !(await p.locator('.spread .place-action').count()); i++) { await p.getByRole('button', { name: 'Next' }).click(); await p.waitForTimeout(700); }
  const add = p.locator('.spread .place-action').first();
  if (await add.count()) {
    await add.click(); await p.locator('.spread button[data-see]').first().waitFor(); await p.waitForTimeout(400); await shoot(p, size, '5-placed');
    await p.locator('.spread button[data-see]').first().click(); await p.waitForTimeout(1800); await shoot(p, size, '6-see-it-there');
    await p.getByRole('button', { name: /^Back to “/ }).click(); await p.waitForTimeout(900); await shoot(p, size, '7-back-to-the-mark');
  }
  await member.context.close();
  console.log(size, JSON.stringify(geometry[size]));
}

for (const size of EXTRAS) {
  { const { context, page } = await visit(size, { flat: true }); await shoot(page, size, 'x-fallback-closed'); await open(page); await shoot(page, size, 'x-fallback-reader'); geometry[`${size} no WebGL`] = await measure(page); await context.close(); }
  { const { context, page } = await visit(size, { reduced: true }); await open(page); await shoot(page, size, 'x-reduced-motion'); geometry[`${size} reduced motion`] = await measure(page); await context.close(); }
  { const { context, page } = await visit(size, { text: 200 }); await shoot(page, size, 'x-200-closed'); await open(page); await shoot(page, size, 'x-200-reader'); geometry[`${size} 200% text`] = await measure(page); await context.close(); }
  { // A long display name in the masthead, and a long title in the book.
    const { context, page } = await visit(size);
    await api(page, 'POST', '/api/account/register', { username: `qa_${randomUUID().slice(0, 8)}`, name: 'Wilhelmina Featherstonehaugh'.slice(0, 24), password: 'steep it for five' });
    const made = await api(page, 'POST', '/api/graffiti', { key: randomUUID(), title: 'Never hurry a pot of good strong tea', art: ART });
    if (made.status !== 200) console.warn('publish', made.status, JSON.stringify(made.body));
    await page.goto(origin); await page.waitForSelector('.stage[data-status="ready"]', { timeout: 60000 }); await page.waitForTimeout(700);
    await shoot(page, size, 'x-long-names-closed'); await open(page); await shoot(page, size, 'x-long-names-reader'); await context.close();
  }
  { // The ink can't be fetched: each page says so in place, with Try again.
    const { context, page } = await visit(size);
    await page.route('**/api/graffiti/ink?**', (route) => route.fulfill({ status: 503, json: { error: 'The book can’t be reached right now.' } }));
    await open(page); await page.waitForTimeout(600); await shoot(page, size, 'x-failed-request'); await context.close();
  }
}
await writeFile(join(out, 'geometry.json'), JSON.stringify(geometry, null, 2) + '\n');
await browser.close();
