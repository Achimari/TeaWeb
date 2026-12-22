// The graffiti book, the marks on the pot, moderation and the first admin, in PostgreSQL via Prisma.
// Callers pass a user id the server established from a session, never one from a request. Every moderation call
// reads the persisted role again inside its own transaction, so a role taken away stops working at once.
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { Prisma, type PrismaClient } from '../../generated/prisma/client.ts';
import { COMMUNITY_SLOTS, type Art, type Book, type Entry, type Placement } from '../graffiti.ts';
import { CHANNEL, TX } from './store.ts';

const MESSAGES = {
  forbidden: 'You can’t do that.',
  missing: 'That mark isn’t in the book any more.',
  full: 'The teapot is full right now. Your mark is safe in the book.',
  conflict: 'That drawing was already published in a different version.',
};
export class GraffitiError extends Error {
  readonly code: keyof typeof MESSAGES;
  constructor(code: keyof typeof MESSAGES) { super(MESSAGES[code]); this.code = code; }
}

const digest = (key: string) => createHash('sha256').update(key).digest();
const strong = (key: string | undefined): key is string => typeof key === 'string' && key.length >= 32;
type Tx = Prisma.TransactionClient;
const LIVE = { deletedAt: null } as const; // a deleted mark is a tombstone: never shown, placed or painted
const PUBLIC = { id: true, seq: true, kind: true, title: true, hiddenAt: true, author: { select: { name: true } }, placement: { select: { slot: true } } } as const;
type Row = Prisma.ArtworkGetPayload<{ select: typeof PUBLIC }>;
const entry = (r: Row): Entry => ({ id: r.id, seq: r.seq, title: r.title, author: r.author?.name ?? null, original: r.kind === 'original', slot: r.placement?.slot ?? null, hidden: r.hiddenAt !== null });

export function createGraffitiStore(db: PrismaClient) {
  const announce = (tx: Tx) => tx.$executeRaw`SELECT pg_notify(${CHANNEL}, 'art')`;
  // Placing, hiding and unplacing take turns, so a capacity check can't interleave with another placement and a
  // mark can't be placed while it is being hidden.
  const onThePot = <T>(run: (tx: Tx) => Promise<T>) => db.$transaction(async (tx) => { await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('tea-graffiti-pot'))`; return run(tx); }, TX);
  const isAdmin = async (tx: Tx, userId: string | null) => userId !== null && (await tx.user.findUnique({ where: { id: userId }, select: { role: true } }))?.role === 'admin';
  const requireAdmin = async (tx: Tx, userId: string) => { if (!(await isAdmin(tx, userId))) throw new GraffitiError('forbidden'); };

  // One stretch of the book, newest first, with everything on the pot: all from one moment in the database.
  async function book(viewerId: string | null, { before, limit }: { before?: number; limit: number }): Promise<Book> {
    return db.$transaction(async (tx) => {
      const visible = (await isAdmin(tx, viewerId)) ? LIVE : { ...LIVE, hiddenAt: null };
      const rows = await tx.artwork.findMany({ where: { ...visible, ...(before === undefined ? {} : { seq: { lt: before } }) }, orderBy: { seq: 'desc' }, take: limit + 1, select: PUBLIC });
      const total = await tx.artwork.count({ where: visible });
      const placements = await tx.placement.findMany({ orderBy: { slot: 'asc' }, select: { artworkId: true, slot: true } });
      const entries = rows.slice(0, limit).map(entry);
      return { entries, total, next: rows.length > limit ? entries.at(-1)!.seq : null, placements: placements.map((p) => ({ id: p.artworkId, slot: p.slot })) };
    }, { ...TX, isolationLevel: 'RepeatableRead' });
  }

  // The strokes of the named drawings. Hidden ones are simply absent, unless an admin asks.
  async function ink(viewerId: string | null, ids: string[]): Promise<Record<string, Art>> {
    const rows = await db.artwork.findMany({ where: { id: { in: ids }, kind: 'community', ...LIVE, ...((await isAdmin(db, viewerId)) ? {} : { hiddenAt: null }) }, select: { id: true, art: true } });
    return Object.fromEntries(rows.map((r) => [r.id, r.art as unknown as Art]));
  }

  // The (author, key) pair is unique, so a retry after a lost answer finds the entry the first try made. The same
  // key with a different drawing is refused rather than silently answered with the old one.
  async function publish(authorId: string, { key, title, art }: { key: string; title: string; art: Art }): Promise<Entry> {
    const unique = { authorId, submissionKey: key };
    return db.$transaction(async (tx) => {
      const { count } = await tx.artwork.createMany({ data: { id: randomUUID(), kind: 'community', title, ...unique, art }, skipDuplicates: true });
      if (count) await announce(tx);
      const row = await tx.artwork.findUniqueOrThrow({ where: { authorId_submissionKey: unique }, select: { ...PUBLIC, art: true, deletedAt: true } });
      if (row.deletedAt) throw new GraffitiError('missing'); // a late retry can't bring back what an admin deleted
      if (!count && (row.title !== title || !isDeepStrictEqual(row.art, art))) throw new GraffitiError('conflict');
      return entry(row);
    }, TX);
  }

  // Any visible mark, by any member. A mark already on the pot keeps the place it has.
  async function place(userId: string, id: string): Promise<Placement> {
    return onThePot(async (tx) => {
      const artwork = await tx.artwork.findFirst({ where: { id, hiddenAt: null, ...LIVE }, select: { kind: true, placement: { select: { slot: true } } } });
      if (!artwork) throw new GraffitiError('missing');
      if (artwork.placement) return { id, slot: artwork.placement.slot };
      const choices = artwork.kind === 'original' ? [id] : COMMUNITY_SLOTS;
      const taken = new Set((await tx.placement.findMany({ where: { slot: { in: choices } }, select: { slot: true } })).map((p) => p.slot));
      const slot = choices.find((s) => !taken.has(s));
      if (!slot) throw new GraffitiError('full');
      await tx.placement.create({ data: { artworkId: id, slot, placedById: userId } });
      await announce(tx);
      return { id, slot };
    });
  }

  async function unplace(adminId: string, id: string): Promise<void> {
    await onThePot(async (tx) => {
      await requireAdmin(tx, adminId);
      if ((await tx.placement.deleteMany({ where: { artworkId: id } })).count) await announce(tx);
    });
  }

  async function setHidden(adminId: string, id: string, hidden: boolean): Promise<void> {
    await onThePot(async (tx) => {
      await requireAdmin(tx, adminId);
      const { count } = await tx.artwork.updateMany({ where: { id, ...LIVE, hiddenAt: hidden ? null : { not: null } }, data: { hiddenAt: hidden ? new Date() : null } });
      if (hidden) await tx.placement.deleteMany({ where: { artworkId: id } });
      if (count) await announce(tx);
      else if (!(await tx.artwork.findFirst({ where: { id, ...LIVE }, select: { id: true } }))) throw new GraffitiError('missing');
    });
  }

  // Permanent: off the pot, out of the book, strokes erased, in one transaction with the pot's other changes. The row
  // stays as a tombstone so a retried publish or delivering the originals again can't bring it back. Deleting again
  // is a no-op, so a retry after a lost answer is safe.
  async function remove(adminId: string, id: string): Promise<void> {
    await onThePot(async (tx) => {
      await requireAdmin(tx, adminId);
      const found = await tx.artwork.findUnique({ where: { id }, select: { deletedAt: true } });
      if (!found) throw new GraffitiError('missing');
      if (found.deletedAt) return;
      await tx.placement.deleteMany({ where: { artworkId: id } });
      await tx.artwork.update({ where: { id }, data: { deletedAt: new Date(), art: Prisma.DbNull } });
      await announce(tx);
    });
  }

  // The admin key comes from the server's environment. Each key works once, for whoever inserts its digest first;
  // an operator who needs another admin deploys a new key.
  async function claimable(configured: string | undefined): Promise<boolean> {
    return strong(configured) && !(await db.adminClaim.findUnique({ where: { keyDigest: digest(configured).toString('hex') }, select: { keyDigest: true } }));
  }
  // With `session`, the claim also replaces every session the account had by that one, in the same transaction: the
  // key, the role and the sessions change together or not at all (AUTH-01).
  type NewSession = { id: string; token: string; expiresAt: Date };
  async function claimAdmin(userId: string, submitted: string, configured: string | undefined, session?: NewSession): Promise<boolean> {
    if (!strong(configured) || !timingSafeEqual(digest(submitted), digest(configured))) return false;
    return db.$transaction(async (tx) => {
      const { count } = await tx.adminClaim.createMany({ data: { keyDigest: digest(configured).toString('hex'), userId }, skipDuplicates: true });
      if (!count) return false;
      await tx.user.update({ where: { id: userId }, data: { role: 'admin' } });
      if (session) {
        await tx.session.deleteMany({ where: { userId } });
        await tx.session.create({ data: { ...session, userId } });
      }
      return true;
    }, TX);
  }

  return { book, ink, publish, place, unplace, setHidden, remove, claimable, claimAdmin, isAdmin: (userId: string) => isAdmin(db, userId) };
}
export type GraffitiStore = ReturnType<typeof createGraffitiStore>;
