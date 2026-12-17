// GET /api/graffiti?before=<cursor>&limit=<n>: a stretch of the book, newest first, with every mark on the pot.
// Titles, names and places only; the strokes come from /api/graffiti/ink for the pages being shown.
// POST /api/graffiti { key, title, art } publishes a member's drawing. The key makes a retry safe.
import { LIMITS, publishSchema } from '@/lib/graffiti';
import { BOOK_PAGE, allowRead, bookState, configured, json, memberWrite, readJson, tooMany, unavailableBook } from '@/lib/server/api';
import { graffiti, store } from '@/lib/server/db';

export const dynamic = 'force-dynamic';
const whole = (value: string | null) => (value !== null && /^\d{1,9}$/.test(value) ? Number(value) : undefined);

export async function GET(request: Request) {
  if (!configured()) return unavailableBook();
  if (!(await allowRead())) return tooMany();
  const query = new URL(request.url).searchParams;
  try { return json(await bookState(request.headers, { before: whole(query.get('before')), limit: Math.min(Math.max(whole(query.get('limit')) ?? BOOK_PAGE, 1), 100) })); }
  catch (error) { console.error('book', error); return unavailableBook(); }
}

export async function POST(request: Request) {
  return memberWrite(request, 'publish', async (memberId) => {
    const drawing = publishSchema.safeParse(await readJson(request, LIMITS.bodyBytes));
    if (!drawing.success) return json({ error: drawing.error.issues.find((i) => i.path[0] === 'title')?.message ?? 'That drawing can’t be published. Undo a few strokes and try again.' }, 400);
    if (!(await store().allow(`publish:${memberId}`, { limit: 60, windowMs: 24 * 60 * 60_000 }))) return tooMany();
    return json({ entry: await graffiti().publish(memberId, drawing.data) });
  });
}
