// GET /api/ready: the read-only release check (OPS-02). It names the release this server runs and checks each layer
// on its own: the shared line and timer, every table the book and accounts use, and whether accounts are open.
// 200 only when all of them are. `?bootstrap=1` adds whether an admin key is configured and still unclaimed, for an
// operator setting up the first admin. Nothing here writes, and nothing names a setting's value.
import { allowRead, json, tooMany } from '@/lib/server/api';
import { accountsOpen, adminKey, graffiti, prismaOrNull } from '@/lib/server/db';
import { readiness } from '@/lib/server/diagnose';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  if (!(await allowRead())) return tooMany();
  const wantsBootstrap = new URL(request.url).searchParams.get('bootstrap') === '1';
  const db = prismaOrNull();
  const result = await readiness(db, { release: process.env.TEA_RELEASE ?? 'unknown', accountsOpen, bootstrap: wantsBootstrap && db ? () => graffiti().claimable(adminKey) : undefined });
  const ready = result.line && result.book && result.accounts === 'open';
  return json({ ready, ...result }, ready ? 200 : 503);
}
