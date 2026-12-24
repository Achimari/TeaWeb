// The graffiti book end to end: reading it, drawing, signing in with the drawing intact, publishing, the mark's
// trip to the pot (See it there, from beside the mark), and looking after the book. Every check starts from a clean site (e2e/fixtures.ts).
import { expect } from '@playwright/test';
import { ADMIN_KEY, ART, PASSWORD, add, api, focusIsInside, lookAfter, marks, newName, openBook, opener, piece, placed, publish, ready, register, seeIt, stroke, strokes, test, visitor } from './fixtures';

test('the book is in the first HTML, closed, with its first page; without scripts it is simply open', async ({ browser, request }) => {
  const html = await (await request.get('/')).text();
  expect(html).toMatch(/<section[^>]*id="book"[^>]*data-closed/); expect(html).toContain('Add stickers'); expect(html).toContain('class="book-place"'); expect(html).not.toMatch(/<section[^>]*id="book"[^>]*inert/);
  const context = await browser.newContext({ javaScriptEnabled: false }), page = await context.newPage();
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'The graffiti book' })).toBeVisible();
  expect(await page.locator('.piece').count()).toBe(1); // in the page's flow, one to a page
  await expect(page.getByText(/^Page 1 of \d+$/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Add stickers' })).toBeHidden();
  await context.close();
});

test('a guest draws, creates an account with the drawing intact, publishes and places it; another browser sees it', async ({ browser }) => {
  const me = await visitor(browser), { page } = me, title = `Kettle`;
  await openBook(page); await page.getByRole('button', { name: 'Draw' }).click();
  await stroke(page, [[0.2, 0.2], [0.2, 0.8]]); await stroke(page, [[0.2, 0.2], [0.7, 0.2]]); await stroke(page, [[0.8, 0.8]]); // the last is a tap: a dot
  await strokes(page, 3);
  await page.getByRole('button', { name: 'Undo' }).click(); await strokes(page, 2);
  await page.getByRole('button', { name: 'Clear' }).click(); await strokes(page, 0);
  await page.getByRole('button', { name: 'Undo' }).click(); await strokes(page, 2);
  await page.getByLabel('Title').fill(title);

  // The book and back, and a reload, keep the draft.
  await page.getByRole('button', { name: 'Back to the book' }).click(); await page.getByRole('button', { name: 'Draw' }).click(); await strokes(page, 2);
  await ready(page); await openBook(page); await page.getByRole('button', { name: 'Draw' }).click(); await strokes(page, 2);

  await page.getByRole('button', { name: 'Publish to the book' }).click();
  const card = page.getByRole('dialog', { name: 'Your account' });
  await expect(card).toContainText(title);
  await card.getByRole('button', { name: 'Create an account' }).click();
  await card.getByLabel('Username').fill(newName()); await card.getByLabel('Display name').fill('Mia'); await card.getByLabel('Password').fill(PASSWORD);
  await card.getByRole('button', { name: 'Create account' }).click();
  await expect(card).toHaveCount(0);
  // Signed in, the publish they asked for goes ahead with the same drawing and title.
  const piece = page.locator('.piece', { hasText: title });
  await expect(piece).toContainText('by Mia');
  const id = (await piece.getAttribute('data-id'))!;
  expect(await page.evaluate(() => localStorage.getItem('tea-graffiti-draft'))).toBeNull();

  const other = await visitor(browser), before = await marks(other.page); await openBook(other.page);
  await add(page, id).click();
  await expect(placed(page, id)).toHaveText('On the teapot'); // confirmed beside the mark, the reader still open
  await expect(page.getByRole('status').filter({ hasText: 'is on the teapot' })).toHaveCount(1);
  await seeIt(page, id).click(); // the reader closes and the mark flies from the page to its place
  await expect(page.locator('.stage')).toHaveAttribute('data-landed', id);
  await expect(page.locator('.flight')).toHaveCount(0);
  // Live in the other browser, without playing the flight there, and still there after both reload.
  await expect(placed(other.page, id)).toBeVisible();
  await expect.poll(() => marks(other.page)).toBe(before + 1);
  expect(await other.page.locator('.stage').getAttribute('data-landed')).toBeNull();
  for (const p of [page, other.page]) { await ready(p); await openBook(p); await expect(placed(p, id)).toBeVisible(); await expect.poll(() => marks(p)).toBe(before + 1); }
  expect(me.errors).toEqual([]); expect(other.errors).toEqual([]);
  await me.context.close(); await other.context.close();
});

test('the book turns from the keyboard, and turning again mid-way lands on the right page', async ({ browser }) => {
  const { context, page, errors } = await visitor(browser); await openBook(page);
  const place = page.locator('.book-place'), first = await page.locator('.piece-title').first().textContent();
  await page.getByRole('button', { name: 'Next' }).focus();
  await page.keyboard.press('Enter');
  await expect(place).toContainText('Pages 3–4 of');
  await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight'); // interrupts the leaf each time
  await expect(place).toContainText('Pages 7–8 of');
  expect(await page.locator('.leaf-layer').count()).toBeLessThanOrEqual(1);
  await expect(page.locator('.leaf-layer')).toHaveCount(0);
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowLeft');
  await expect(place).toContainText('Pages 1–2 of');
  await expect(page.locator('.page:not(.leaf-layer *) .piece-title').first()).toHaveText(first!);
  expect(errors).toEqual([]);
  await context.close();
});

test('every original is in the book', async ({ browser }) => {
  const { context, page } = await visitor(browser, { reducedMotion: 'reduce' }), seen = new Set<string>(); await openBook(page);
  for (let i = 0; i < 200; i++) {
    for (const id of await page.locator('.piece').evaluateAll((all) => all.map((n) => n.getAttribute('data-id')!))) if (id.startsWith('original-')) seen.add(id);
    const next = page.getByRole('button', { name: 'Next' });
    if (await next.getAttribute('aria-disabled') === 'true') break;
    await next.click();
  }
  expect(seen.size).toBe(20);
  await context.close();
});

test('a failed publish keeps the drawing, and the retry makes one entry', async ({ browser }) => {
  const { context, page } = await visitor(browser), title = `Retry`;
  await register(page); await openBook(page);
  await page.getByRole('button', { name: 'Draw' }).click();
  await stroke(page, [[0.3, 0.3], [0.6, 0.6]]); await page.getByLabel('Title').fill(title);
  // The server saves it, but the answer never arrives.
  await page.route('**/api/graffiti', async (route) => { if (route.request().method() !== 'POST') return route.continue(); await route.fetch(); await route.abort(); });
  await page.getByRole('button', { name: 'Publish to the book' }).click();
  await expect(page.locator('#pad-problem')).toContainText('publishing again won’t make a copy');
  await strokes(page, 1);
  await page.unroute('**/api/graffiti');
  await page.getByRole('button', { name: 'Publish to the book' }).click();
  await expect(page.locator('.piece', { hasText: title })).toHaveCount(1);
  const book = await api(page, 'GET', '/api/graffiti?limit=100');
  expect(book.body.entries.filter((e: { title: string }) => e.title === title)).toHaveLength(1);
  await context.close();
});

test('after a flight the page stops drawing', async ({ browser }) => {
  const { context, page } = await visitor(browser);
  await register(page);
  const id = await publish(page, `Idle`);
  await page.evaluate(() => { const raf = window.requestAnimationFrame.bind(window); const w = window as unknown as { frames: number }; w.frames = 0; window.requestAnimationFrame = (f) => { w.frames++; return raf(f); }; });
  const frames = () => page.evaluate(() => (window as unknown as { frames: number }).frames);
  await add(page, id).click(); await seeIt(page, id).click();
  await expect(page.locator('.stage')).toHaveAttribute('data-landed', id);
  expect(await frames()).toBeGreaterThan(10);
  await page.waitForTimeout(1500);
  const rest = await frames(); await page.waitForTimeout(700);
  expect(await frames()).toBe(rest);
  await context.close();
});

test('with reduced motion the mark is simply there', async ({ browser }) => {
  const { context, page } = await visitor(browser, { reducedMotion: 'reduce' });
  await register(page);
  const id = await publish(page, `Still`), before = await marks(page);
  await page.evaluate(() => { new MutationObserver((all) => { for (const m of all) for (const n of m.addedNodes) if ((n as Element).classList?.contains('flight')) document.body.dataset.flew = 'yes'; }).observe(document.body, { childList: true }); });
  await add(page, id).click();
  await expect(placed(page, id)).toBeVisible();
  expect(await marks(page)).toBe(before + 1);
  expect(await page.locator('body').getAttribute('data-flew')).toBeNull();
  await page.getByRole('button', { name: 'Next' }).click();
  expect(await page.locator('.leaf-layer').count()).toBe(0);
  await context.close();
});

test('on a phone: the reader shows one page at a time, touch drawing, and a way to the mark on the pot', async ({ browser }) => {
  const { context, page, errors } = await visitor(browser, { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  await register(page);
  await opener(page).tap();
  await expect(page.locator('.spread .page')).toHaveCount(1);
  await expect(page.locator('.book-place')).toContainText('Page 1 of');
  await page.getByRole('button', { name: 'Draw' }).tap();
  await page.locator('.pad canvas').tap(); await strokes(page, 1); // a tap is a dot
  const cdp = await context.newCDPSession(page), box = (await page.locator('.pad canvas').boundingBox())!, scroll = await page.locator('.book').evaluate((n) => n.scrollTop);
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 0) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: box.x + x * box.width, y: box.y + y * box.height }] });
  await touch('touchStart', 0.3, 0.2); for (let i = 1; i <= 8; i++) await touch('touchMove', 0.3, 0.2 + i * 0.07); await touch('touchEnd');
  await strokes(page, 2);
  expect(await page.locator('.book').evaluate((n) => n.scrollTop)).toBe(scroll); // drawing down the pad draws; it doesn't scroll the reader
  const title = `Phone`;
  await page.getByLabel('Title').fill(title); await page.getByRole('button', { name: 'Publish to the book' }).tap();
  const id = (await page.locator('.piece', { hasText: title }).getAttribute('data-id'))!;
  await add(page, id).tap();
  await expect(placed(page, id)).toBeVisible();
  await seeIt(page, id).tap();
  await expect(page.locator('.book')).toBeHidden(); await expect(page.locator('.turntable')).toBeInViewport({ ratio: 0.8 });
  // From the pot straight back to the same mark, and from the book back to the pot.
  await page.getByRole('button', { name: `Back to “${title}”` }).tap();
  await expect(piece(page, id)).toBeInViewport(); expect(await focusIsInside(page, `.spread [data-id="${id}"]`)).toBe(true);
  await page.getByRole('button', { name: 'Close graffiti book' }).tap();
  await expect(page.getByRole('button', { name: /^tea timer/i })).toBeInViewport();
  expect(errors).toEqual([]);
  await context.close();
});

test('the first admin claims the key once, takes marks off, hides and restores them; members cannot', async ({ browser }) => {
  const boss = await visitor(browser), member = await visitor(browser);
  await register(member.page); await register(boss.page);
  const id = await publish(member.page, `Rude`);
  await add(member.page, id).click(); await expect(placed(member.page, id)).toBeVisible();
  await expect(member.page.getByRole('button', { name: /hide from everyone/i })).toHaveCount(0);
  expect((await api(member.page, 'PATCH', `/api/graffiti/${id}`, { hidden: true })).status).toBe(403);
  expect((await api(member.page, 'DELETE', `/api/graffiti/${id}/placement`)).status).toBe(403);

  await boss.page.getByRole('button', { name: 'Mia', exact: true }).click();
  const card = boss.page.getByRole('dialog', { name: 'Your account' });
  await card.getByLabel('Admin key').fill('not the key'); await card.getByRole('button', { name: 'Claim admin' }).click();
  await expect(card.getByRole('alert')).toHaveText('That key didn’t work. It may be wrong, already used, or switched off.');
  await card.getByLabel('Admin key').fill(ADMIN_KEY); await card.getByRole('button', { name: 'Claim admin' }).click();
  await expect(card).toContainText(/you look after the book/i);
  await boss.page.keyboard.press('Escape');
  expect((await api(member.page, 'POST', '/api/account/claim-admin', { key: ADMIN_KEY })).status).toBe(403);

  await expect(member.page.locator('details.moderate')).toHaveCount(0); // members never see the control
  await openBook(boss.page); const piece = await lookAfter(boss.page, id);
  await piece.getByRole('button', { name: /take off the teapot/i }).click();
  await expect(add(member.page, id)).toBeVisible();
  await add(member.page, id).click(); await expect(placed(member.page, id)).toBeVisible();
  await expect(placed(boss.page, id)).toBeVisible();

  const before = await marks(member.page);
  await piece.getByRole('button', { name: /hide from everyone/i }).click();
  await expect(member.page.locator(`[data-id="${id}"]`)).toHaveCount(0);
  await expect.poll(() => marks(member.page)).toBe(before - 1);
  expect((await api(member.page, 'GET', `/api/graffiti/ink?ids=${id}`)).body).toEqual({});
  await piece.getByRole('button', { name: /put back in the book/i }).click();
  await expect(add(member.page, id)).toBeVisible();
  await boss.context.close(); await member.context.close();
});

test('a mark hidden while it is in the air does not land', async ({ browser }) => {
  const { context, page, errors } = await visitor(browser);
  await register(page);
  const id = await publish(page, `Gone`), before = await marks(page);
  // The next look at the book, arriving during the flight, no longer has it.
  await page.route('**/api/graffiti?**', async (route) => { const r = await route.fetch(), book = await r.json(); book.entries = book.entries.filter((e: { id: string }) => e.id !== id); book.placements = book.placements.filter((p: { id: string }) => p.id !== id); await route.fulfill({ response: r, json: book }); });
  await add(page, id).click();
  await expect(page.locator(`[data-id="${id}"]`)).toHaveCount(0);
  await expect(page.locator('.flight')).toHaveCount(0);
  expect(await marks(page)).toBe(before);
  expect(errors).toEqual([]);
  await context.close();
});

test('writes need this site, a session and a sane body; answers never carry credentials', async ({ browser, request, baseURL }) => {
  const { context, page } = await visitor(browser);
  const drawing = { key: crypto.randomUUID(), title: 'Nope', art: ART };
  expect((await api(page, 'POST', '/api/graffiti', drawing)).status).toBe(401);
  expect((await api(page, 'PUT', '/api/graffiti/original-front/placement')).status).toBe(401);
  for (const [method, path] of [['POST', '/api/graffiti'], ['PUT', '/api/graffiti/original-front/placement'], ['PATCH', '/api/graffiti/original-front'], ['POST', '/api/account/sign-in'], ['POST', '/api/account/claim-admin']])
    expect((await request.fetch(`${baseURL}${path}`, { method, headers: { Origin: 'https://elsewhere.example' }, data: {} })).status(), path).toBe(403);
  const username = await register(page);
  expect((await api(page, 'POST', '/api/graffiti', { ...drawing, art: { v: 1, strokes: [] } })).status).toBe(400);
  expect((await api(page, 'POST', '/api/graffiti', JSON.stringify({ ...drawing, pad: 'x'.repeat(100_000) }))).status).toBe(400);
  expect((await api(page, 'PUT', '/api/graffiti/..%2Fstate/placement')).status).toBe(400);
  expect((await api(page, 'PUT', `/api/graffiti/${crypto.randomUUID()}/placement`)).status).toBe(404);
  const taken = await api(page, 'POST', '/api/account/register', { username: username.toUpperCase(), name: 'Other', password: PASSWORD });
  expect(taken.status).toBe(409);
  const signIn = await api(page, 'POST', '/api/account/sign-in', { username, password: PASSWORD });
  expect(signIn.body).toEqual({ ok: true });
  const cookies = await context.cookies(), session = cookies.find((c) => c.name.includes('tea_member'))!;
  expect(session).toMatchObject({ httpOnly: true, secure: true, sameSite: 'Lax' });
  expect(JSON.stringify((await api(page, 'GET', '/api/graffiti')).body)).not.toContain(session.value.slice(0, 20));
  expect((await api(page, 'POST', '/api/account/sign-out')).status).toBe(200);
  expect((await api(page, 'POST', '/api/graffiti', drawing)).status).toBe(401);
  await context.close();
});
