// PUT /api/graffiti/:id/placement puts a visible mark on the pot (any member); asking again gives the same place.
// DELETE takes it off again (admins). The mark stays in the book either way.
import { artworkIdSchema } from '@/lib/graffiti';
import { json, memberWrite } from '@/lib/server/api';
import { graffiti } from '@/lib/server/db';

type Context = RouteContext<'/api/graffiti/[id]/placement'>;
const change = (request: Request, { params }: Context, name: string, run: (memberId: string, id: string) => Promise<unknown>) =>
  memberWrite(request, name, async (memberId) => {
    const id = artworkIdSchema.safeParse((await params).id);
    return id.success ? json(await run(memberId, id.data)) : json({ error: 'That mark could not be found.' }, 400);
  });

export const PUT = (request: Request, context: Context) => change(request, context, 'place', (memberId, id) => graffiti().place(memberId, id));
export const DELETE = (request: Request, context: Context) => change(request, context, 'unplace', async (memberId, id) => { await graffiti().unplace(memberId, id); return { id }; });
