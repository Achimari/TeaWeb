// The release gate for accounts (OPS-02): the standalone build behind a TLS-terminating proxy, on a throwaway migrated
// database. It goes through the same requests the page makes, so it holds whatever the page looks like. Cookie values,
// passwords and keys are never printed: only their attributes.
//   npx playwright test e2e/smoke-https.spec.ts
import { expect, type Page } from '@playwright/test';
import { ADMIN_KEY, PASSWORD, api, newName, test } from './fixtures';

test.use({ baseURL: 'https://localhost:3443', ignoreHTTPSErrors: true });
const viewer = async (page: Page) => (await api(page, 'GET', '/api/account')).body as { accounts: boolean; viewer: null | { username: string; admin: boolean; canClaim: boolean } };
const memberCookie = async (page: Page) => (await page.context().cookies()).find((c) => c.name.includes('tea_member') && c.name.includes('session_token'));

test('register, reload, sign out, sign in and claim admin over HTTPS', async ({ page }) => {
  await page.goto('/');
  const ready = await api(page, 'GET', '/api/ready?bootstrap=1');
  expect(ready.status).toBe(200);
  expect(ready.body).toMatchObject({ ready: true, line: true, book: true, accounts: 'open', bootstrap: 'claimable' });

  const username = newName();
  const registered = await api(page, 'POST', '/api/account/register', { username, name: 'Smoke', password: PASSWORD });
  expect(registered).toEqual({ status: 200, body: { ok: true } });
  const cookie = await memberCookie(page);
  expect(cookie, 'the browser kept the member cookie').toBeTruthy();
  const attributes = { name: cookie!.name, secure: cookie!.secure, httpOnly: cookie!.httpOnly, sameSite: cookie!.sameSite, path: cookie!.path, value: '[redacted]' };
  expect(attributes).toMatchObject({ secure: true, httpOnly: true, sameSite: 'Lax', path: '/' });
  test.info().annotations.push({ type: 'member cookie', description: JSON.stringify(attributes) });

  await page.reload();
  expect((await viewer(page)).viewer).toMatchObject({ username, admin: false, canClaim: true });

  expect((await api(page, 'POST', '/api/account/sign-out')).status).toBe(200);
  expect((await viewer(page)).viewer).toBeNull();
  expect((await api(page, 'POST', '/api/account/sign-in', { username, password: 'not the password' })).body.code).toBe('credentials');
  expect((await api(page, 'POST', '/api/account/sign-in', { username, password: PASSWORD })).status).toBe(200);
  await page.reload();
  expect((await viewer(page)).viewer?.username).toBe(username);

  const before = (await memberCookie(page))!.value;
  expect((await api(page, 'POST', '/api/account/claim-admin', { key: ADMIN_KEY })).status).toBe(200);
  expect((await memberCookie(page))!.value, 'the claim rotated the session').not.toBe(before);
  expect((await viewer(page)).viewer).toMatchObject({ username, admin: true, canClaim: false });
  const again = await api(page, 'POST', '/api/account/claim-admin', { key: ADMIN_KEY });
  expect(again).toMatchObject({ status: 403, body: { code: 'key-refused' } });
  expect((await api(page, 'GET', '/api/ready?bootstrap=1')).body.bootstrap).toBe('off');
});

test('a write from another origin is refused through the proxy', async ({ page, request }) => {
  await page.goto('/');
  const answer = await request.post('/api/account/register', { headers: { origin: 'https://evil.example', 'sec-fetch-site': 'cross-site' }, data: { username: newName(), name: 'X', password: PASSWORD } });
  expect(answer.status()).toBe(403);
  expect((await answer.json()).code).toBe('origin');
});
