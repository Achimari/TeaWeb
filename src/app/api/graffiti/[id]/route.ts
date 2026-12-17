// PATCH /api/graffiti/:id { hidden }: an admin hides a mark (which also takes it off the pot) or puts it back in the book.
import { artworkIdSchema, hiddenSchema } from '@/lib/graffiti';
import { json, memberWrite, readJson } from '@/lib/server/api';
import { graffiti } from '@/lib/server/db';

export async function PATCH(request: Request, { params }: RouteContext<'/api/graffiti/[id]'>) {
  return memberWrite(request, 'hide', async (memberId) => {
    const id = artworkIdSchema.safeParse((await params).id), change = hiddenSchema.safeParse(await readJson(request));
    if (!id.success || !change.success) return json({ error: 'That mark could not be found.' }, 400);
    await graffiti().setHidden(memberId, id.data, change.data.hidden);
    return json({ hidden: change.data.hidden });
  });
}
