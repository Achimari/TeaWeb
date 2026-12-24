// What every browser check shares. Each one starts from the same clean site (the originals in the book, a bare pot,
// an empty line, an idle timer) and comes from an address of its own, so no check can use up another's rate limits,
// places on the pot or admin key, in any order and any number of times.
import { expect, test as base, type Browser, type BrowserContextOptions, type Page } from '@playwright/test';
import pg from 'pg';
import { throwawayUrl } from '../tests/helpers/database';

export async function sql(text: string, values?: unknown[]) {
  const client = new pg.Client({ connectionString: throwawayUrl(process.env.TEA_E2E_DB) });
  await client.connect();
  try { return (await client.query(text, values)).rows; } finally { await client.end(); }
}
const RESET = `DELETE FROM placements; DELETE FROM artworks WHERE kind = 'community'; UPDATE artworks SET hidden_at = NULL, deleted_at = NULL;
  DELETE FROM timer_run_joins; DELETE FROM timer_runs;
  DELETE FROM admin_claims; DELETE FROM users; DELETE FROM queue_entries; DELETE FROM daily_archive; DELETE FROM rate_limits;
  UPDATE shared_timer SET version = version + 1, label = NULL, duration_ms = NULL, started_at = NULL, deadline = NULL;`;
const byte = () => Math.floor(Math.random() * 254) + 1;

export const test = base.extend<{ cleanSite: void }>({
  cleanSite: [async ({}, run) => { await sql(RESET); await run(); }, { auto: true }],
  extraHTTPHeaders: async ({}, give) => { await give({ 'X-Forwarded-For': `10.${byte()}.${byte()}.${byte()}` }); },
});

// ---- People, drawings and the pot ----------------------------------------------------------------------
export const PASSWORD = 'steep it for five', ADMIN_KEY = 'browser-checks-admin-key-'.repeat(2);
let people = 0;
export const newName = () => `e2e_${++people}_${byte()}`;
export const ready = async (page: Page, status = 'ready') => { await page.goto('/'); await page.waitForSelector(`.stage[data-status="${status}"]`); };
export async function visitor(browser: Browser, options: BrowserContextOptions = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options }), page = await context.newPage();
  const errors: string[] = []; page.on('pageerror', (e) => errors.push(e.message));
  await ready(page);
  return { context, page, errors };
}
// A browser without WebGL: the stage says so and the rest of the page has to carry on.
export async function flatVisitor(browser: Browser, options: BrowserContextOptions = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options }), page = await context.newPage();
  await page.addInitScript(() => { const real = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string, ...rest: unknown[]) { return kind.startsWith('webgl') ? null : (real as (...a: unknown[]) => unknown).call(this, kind, ...rest); } as typeof real; });
  await ready(page, 'failed');
  return { context, page };
}
export const api = (page: Page, method: string, path: string, body?: unknown) => page.evaluate(async ({ method, path, body }) => {
  const r = await fetch(path, { method, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body) });
  return { status: r.status, body: await r.json() };
}, { method, path, body });
export async function register(page: Page, username = newName(), name = 'Mia') {
  const status = (await page.locator('.stage').getAttribute('data-status'))!;
  expect((await api(page, 'POST', '/api/account/register', { username, name, password: PASSWORD })).status).toBe(200);
  await ready(page, status);
  return username;
}
export const makeAdmin = (username: string) => sql(`UPDATE users SET role = 'admin' WHERE username = $1`, [username]);
// A new member made admin, with the page read again so it shows an admin's controls.
export async function becomeAdmin(page: Page) {
  const status = (await page.locator('.stage').getAttribute('data-status'))!, username = await register(page);
  await makeAdmin(username); await ready(page, status);
  return username;
}
export const ART = { v: 1, strokes: [{ ink: 0, nib: 2, points: [0.2, 0.2, 0.5, 0.2, 0.8, 0.5] }, { ink: 1, nib: 1, points: [0.2, 0.2, 0.5, 0.7, 0.2, 0.5] }] };
// The book starts closed; this opens it (if it isn't already) from its one opener, Add stickers.
export const opener = (page: Page) => page.getByRole('button', { name: 'Add stickers' });
export async function openBook(page: Page) {
  if (await opener(page).getAttribute('aria-expanded') !== 'true') await opener(page).click(); // its state, not its looks: it fades
  await expect(page.locator('.book')).toBeVisible();
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))); // as painted: sized for this screen
}
export async function publish(page: Page, title: string) {
  await openBook(page);
  const answer = await api(page, 'POST', '/api/graffiti', { key: crypto.randomUUID(), title, art: ART });
  expect(answer.status).toBe(200);
  await expect(page.locator(`[data-id="${answer.body.entry.id}"]`)).toBeVisible();
  return answer.body.entry.id as string;
}
// Fills the book straight in the database: entries "Seed 1" (oldest) to "Seed <count>", by one member.
export async function seed(count: number, from = 1) {
  await sql(`INSERT INTO users (id, name, username, email) VALUES ('seeder', 'Seeder', 'seeder', 'seeder@members.invalid') ON CONFLICT DO NOTHING`);
  const rows = await sql(`INSERT INTO artworks (id, kind, title, author_id, submission_key, art)
    SELECT gen_random_uuid()::text, 'community', 'Seed ' || n, 'seeder', gen_random_uuid()::text, $1::jsonb FROM generate_series($2::int, $3::int) n ORDER BY n RETURNING id`, [JSON.stringify(ART), from, from + count - 1]);
  return rows.map((r) => r.id as string);
}
export async function stroke(page: Page, points: [number, number][]) {
  const box = (await page.locator('.pad canvas').boundingBox())!, at = ([x, y]: [number, number]) => [box.x + x * box.width, box.y + y * box.height] as const;
  await page.mouse.move(...at(points[0])); await page.mouse.down();
  for (const p of points.slice(1)) await page.mouse.move(...at(p), { steps: 6 });
  await page.mouse.up();
}
export const strokes = (page: Page, n: number) => expect(page.getByRole('img', { name: `Your drawing, ${n} stroke${n === 1 ? '' : 's'}` })).toBeVisible();
export const piece = (page: Page, id: string) => page.locator(`.spread [data-id="${id}"]`);
export const add = (page: Page, id: string) => piece(page, id).getByRole('button', { name: /^add to the teapot/i });
// "On the teapot": a link to it on the pot, or, just after placing, plain words with "See it there" beside them.
export const placed = (page: Page, id: string) => piece(page, id).locator('.placed');
export const seeIt = (page: Page, id: string) => piece(page, id).locator('button[data-see]');
// The reader's book, its place and its close.
export const reader = (page: Page) => page.getByRole('dialog', { name: /graffiti book|your mark/i });
export const place = (page: Page) => page.locator('.book-place');
export async function closeBook(page: Page) {
  await page.getByRole('button', { name: 'Close graffiti book' }).click();
  await expect(page.locator('.book')).toBeHidden();
}
// An admin's controls for one mark live in its "Look after this mark" disclosure: opened here, then the mark.
export async function lookAfter(page: Page, id: string) {
  const mark = page.locator(`.spread [data-id="${id}"]`), details = mark.locator('details.moderate');
  if (!(await details.evaluate((d: HTMLDetailsElement) => d.open))) await details.locator('summary').click();
  return mark;
}
export const marks = (page: Page) => page.locator('.stage').getAttribute('data-marks').then(Number);
export const account = (page: Page) => page.getByRole('dialog', { name: 'Your account' });
export const focusIsInside = (page: Page, selector: string) => page.evaluate((s) => Boolean(document.activeElement?.closest(s)), selector);
