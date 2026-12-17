// GET /api/graffiti/ink?ids=a,b: the strokes of up to 24 drawings. A hidden or unknown one is left out.
import { artworkIdSchema } from '@/lib/graffiti';
import { allowRead, configured, currentMember, json, tooMany, unavailableBook } from '@/lib/server/api';
import { graffiti } from '@/lib/server/db';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  if (!configured()) return unavailableBook();
  if (!(await allowRead())) return tooMany();
  const ids = (new URL(request.url).searchParams.get('ids') ?? '').slice(0, 1_000).split(',').filter((id) => artworkIdSchema.safeParse(id).success).slice(0, 24);
  try { return json(await graffiti().ink((await currentMember(request.headers))?.id ?? null, ids)); }
  catch (error) { console.error('ink', error); return unavailableBook(); }
}
