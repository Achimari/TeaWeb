// The graffiti book's shared rules: what a drawing is, the twenty originals, and the places art can go on the pot.
// Used by the browser, the API and the tests; nothing here touches the DOM, three.js or the database.
import { z } from 'zod';

// ---- A drawing: strokes of ink on a fixed 4:3 artboard -------------------------------------------------
export const ART_ASPECT = 4 / 3;
// The pot's own three paints (DESIGN.md). Stored as an index, so a drawing can never carry a colour of its own.
export const INKS = [{ name: 'Cream', hex: '#f6edd7' }, { name: 'Vermilion', hex: '#df6448' }, { name: 'Midnight', hex: '#172f78' }] as const;
export const NIBS = [{ name: 'Fine', width: 0.012 }, { name: 'Marker', width: 0.032 }, { name: 'Fat cap', width: 0.07 }] as const; // widths as a share of the artboard's width
export const MIDNIGHT = 2; // the ink that all but disappears on the glaze
// bodyBytes holds the fullest allowed drawing at the stored precision (tests/graffiti.test.ts measures it).
export const LIMITS = { strokes: 200, points: 4_000, title: 40, bodyBytes: 96 * 1024 };
export const ORDINARY_PRESSURE = 0.5;
// How pressure changes a nib: 1 at the ordinary 0.5 every device without a pressure sensor gets.
export const inkWeight = (pressure: number) => 0.4 + 1.2 * pressure;

// points is x, y, pressure, x, y, pressure … each from 0 to 1. JSON can spell infinity (1e999); max(1) refuses it.
const round = (value: number) => Math.round(value * 1e4) / 1e4;
const strokeSchema = z.object({
  ink: z.number().int().min(0).max(INKS.length - 1),
  nib: z.number().int().min(0).max(NIBS.length - 1),
  points: z.array(z.number().min(0).max(1).transform(round)).min(3).max(LIMITS.points * 3).refine((p) => p.length % 3 === 0),
}).strict();
export const artSchema = z.object({ v: z.literal(1), strokes: z.array(strokeSchema).min(1).max(LIMITS.strokes) }).strict()
  .refine((art) => art.strokes.reduce((sum, s) => sum + s.points.length, 0) <= LIMITS.points * 3);
export type Art = z.infer<typeof artSchema>;
export type Stroke = Art['strokes'][number];

export const titleSchema = z.string()
  .refine((value) => !/[\p{Cc}\p{Cf}<>]/u.test(value), 'Use letters, numbers and simple punctuation.')
  .transform((value) => value.trim().replace(/\s+/g, ' '))
  .pipe(z.string().min(1, 'Give it a title.').max(LIMITS.title, `Use ${LIMITS.title} characters or fewer.`));
export const publishSchema = z.object({ key: z.uuid(), title: titleSchema, art: artSchema }).strict();
export const hiddenSchema = z.object({ hidden: z.boolean() }).strict();
export const artworkIdSchema = z.string().regex(/^(original-[a-z]{1,20}|[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12})$/);

// ---- Places on the pot --------------------------------------------------------------------------------
// A slot is a patch of the body: its middle angle (0 faces front, π/2 is the spout, −π/2 the handle), its width
// in radians, and its bottom and top heights, in model units.
export type Slot = { angle: number; width: number; bottom: number; top: number };
type Original = { id: string; title: string } & Slot;
// The twenty pieces the pot was first painted with, in book order. Each keeps the place it was composed for.
// The ids are permanent: they name the rows the graffiti migration delivered, and the painters in graffiti-paint.ts.
export const ORIGINALS: readonly Original[] = [
  { id: 'original-front', title: 'Tea, no rush', angle: 0.05, width: 1.118, bottom: 0.607, top: 1.178 },
  { id: 'original-back', title: 'Чай, sip slow', angle: Math.PI + 0.1, width: 0.944, bottom: 0.599, top: 1.147 },
  { id: 'original-side', title: 'Zigzag', angle: 1.08, width: 0.351, bottom: 0.715, top: 1.24 },
  { id: 'original-stamp', title: 'Double slash', angle: -1.18, width: 0.351, bottom: 0.715, top: 1.24 },
  { id: 'original-burst', title: 'Burst', angle: -0.59, width: 0.219, bottom: 1.047, top: 1.24 },
  { id: 'original-checker', title: 'Checkers', angle: 0.51, width: 0.239, bottom: 0.406, top: 0.615 },
  { id: 'original-orbit', title: 'Orbit', angle: 3.39, width: 0.269, bottom: 1.032, top: 1.232 },
  { id: 'original-arrows', title: 'Two arrows', angle: 3.79, width: 0.269, bottom: 0.399, top: 0.599 },
  { id: 'original-tag', title: 'T.P.', angle: 2.32, width: 0.301, bottom: 0.522, top: 0.754 },
  { id: 'original-cup', title: 'Hot cup', angle: 4.66, width: 0.279, bottom: 0.862, top: 1.116 },
  { id: 'original-drips', title: 'Red drips', angle: 5.39, width: 0.264, bottom: 0.453, top: 0.692 },
  { id: 'original-slashes', title: 'Three slashes', angle: 1.94, width: 0.286, bottom: 0.908, top: 1.163 },
  { id: 'original-eye', title: 'The eye', angle: -0.31, width: 0.226, bottom: 0.993, top: 1.217 },
  { id: 'original-number', title: 'Number five', angle: 0.40, width: 0.215, bottom: 1.008, top: 1.201 },
  { id: 'original-wave', title: 'Wave', angle: -0.45, width: 0.288, bottom: 0.453, top: 0.669 },
  { id: 'original-more', title: 'Ещё (more)', angle: 0.57, width: 0.266, bottom: 0.499, top: 0.684 },
  { id: 'original-bolt', title: 'Bolt', angle: 2.91, width: 0.254, bottom: 1.008, top: 1.232 },
  { id: 'original-crossed', title: 'Crossed out', angle: 3.50, width: 0.243, bottom: 0.453, top: 0.646 },
  { id: 'original-scrawl', title: 'Scrawl', angle: 4.12, width: 0.273, bottom: 0.592, top: 0.823 },
  { id: 'original-watch', title: 'On watch', angle: 5.80, width: 0.257, bottom: 0.831, top: 1.039 },
];
// Widths were refitted (December 2026) to the rounder painted-stoneware body, so every mark keeps the size it had
// on the clay: only the angle each spans changed. Ids, places and heights are as they were.
// Eight more spots for everyone's drawings. They are the 4:3 patches of bare glaze left once the originals' visible
// paint, the spout's root and the handle are taken out of the body, found by packing the largest first. Every slot
// lies in the squat body's wide belly band (0.36 to 1.24 high), where the glaze faces the viewer. Anything
// smaller than these reads as a speck, so eight is the limit. They fill in this order: the big ones on the pot's
// shoulders, where the light falls, then the smaller and lower ones. The pot turns to show whichever is used.
const COMMUNITY: Record<string, Slot> = {
  c1: { angle: -2.20, width: 0.307, bottom: 0.823, top: 1.163 },
  c2: { angle: 2.38, width: 0.305, bottom: 0.754, top: 1.093 },
  c3: { angle: -0.80, width: 0.195, bottom: 0.684, top: 0.9 },
  c4: { angle: 1.02, width: 0.308, bottom: 0.375, top: 0.707 },
  c5: { angle: 0, width: 0.264, bottom: 0.36, top: 0.638 },
  c6: { angle: 2.74, width: 0.255, bottom: 0.36, top: 0.63 },
  c7: { angle: -2.10, width: 0.221, bottom: 0.36, top: 0.592 },
  c8: { angle: -3.12, width: 0.203, bottom: 0.406, top: 0.622 },
};
export const COMMUNITY_SLOTS = Object.keys(COMMUNITY);
export const SLOTS: Readonly<Record<string, Slot>> = { ...Object.fromEntries(ORIGINALS.map(({ id, angle, width, bottom, top }) => [id, { angle, width, bottom, top }])), ...COMMUNITY };

// ---- What the API says about the book -------------------------------------------------------------------
export type Entry = { id: string; seq: number; title: string; author: string | null; original: boolean; slot: string | null; hidden: boolean };
export type Placement = { id: string; slot: string };
export type Viewer = { username: string; name: string; admin: boolean; canClaim: boolean };
// entries: one stretch of the book, newest first. next: the cursor for the stretch after it, or null at the end.
export type Book = { entries: Entry[]; total: number; next: number | null; placements: Placement[] };
export type Session = { viewer: Viewer | null; accounts: boolean };
// unavailable: the first HTML couldn't read the book, so the page shows that rather than a catalogue it can't vouch for.
export type BookState = Book & Session & { unavailable?: boolean };
