#!/usr/bin/env node
// Read-only post-deploy check (OPS-02). Fails unless the canonical origin serves the expected release with the shared
// line and timer, the book and member tables, and accounts all healthy. It never writes, signs in or uses a key.
//   node scripts/check-release.mjs [origin] [expected-commit] [--bootstrap]
//   node scripts/check-release.mjs https://tea.achimari.top "$GITHUB_SHA"
// --bootstrap also requires an admin key to be configured and still unclaimed (only while setting up an admin).
const args = process.argv.slice(2), bootstrap = args.includes('--bootstrap');
const [origin = 'https://tea.achimari.top', expected] = args.filter((a) => a !== '--bootstrap');
const get = async (path) => {
  const response = await fetch(new URL(path, origin), { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(10_000) });
  return { status: response.status, body: await response.json().catch(() => null) };
};

async function check() {
  const problems = [];
  const ready = await get(`/api/ready${bootstrap ? '?bootstrap=1' : ''}`), r = ready.body ?? {};
  if (expected && r.release !== expected) problems.push(`release is ${r.release ?? 'unknown'}, expected ${expected}`);
  if (r.line !== true) problems.push('the shared line and timer tables are not readable');
  if (r.book !== true) problems.push('the book or member tables are not readable (pending migration, or a different database?)');
  if (r.accounts === 'config') problems.push('accounts are switched off by configuration (BETTER_AUTH_SECRET absent or under 32 characters in the app container)');
  else if (r.accounts !== 'open') problems.push(`accounts are not open (${r.accounts ?? `HTTP ${ready.status}`})`);
  if (bootstrap && r.bootstrap !== 'claimable') problems.push('no unclaimed admin key is configured (ADMIN_BOOTSTRAP_KEY absent, under 32 characters or already used)');
  // The routes visitors actually use, independently of the readiness endpoint.
  const [state, account] = await Promise.all([get('/api/state'), get('/api/account')]);
  if (state.status !== 200 || !state.body?.line) problems.push(`/api/state answered ${state.status}`);
  if (account.status !== 200 || account.body?.accounts !== true) problems.push(`/api/account answered ${account.status} with accounts:${account.body?.accounts}`);
  return { problems, release: r.release };
}

let last;
for (let attempt = 1; attempt <= 6; attempt++) {
  try { last = await check(); } catch (error) { last = { problems: [`${origin} unreachable: ${error.name}`] }; }
  if (!last.problems.length) { console.log(`ready: ${origin} serves ${last.release} with the line, the book and accounts healthy`); process.exit(0); }
  if (attempt < 6) await new Promise((resolve) => setTimeout(resolve, 10_000));
}
for (const problem of last.problems) console.error(`not ready: ${problem}`);
process.exit(1);
