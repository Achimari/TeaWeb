// The book reader's geometry and paging (DESIGN.md, The book reader). One sticker to a physical page, numbered the same
// at every size. Where the free area holds two readable pages they face each other as a 1.5:1 spread (pages 1–2,
// 3–4…); otherwise the reader shows one bound page of 0.72:1, its spine on the left.
const SPREAD = 1.5, LEAF = 0.72;
const WIDEST = 70, WIDEST_LEAF = 37.5, NARROWEST_PAGE = 15.5; // rem: so larger text asks for larger pages

export function bookSize(width: number, height: number, rem: number) {
  const spread = Math.floor(Math.min(width, SPREAD * height, WIDEST * rem));
  if (spread / 2 >= NARROWEST_PAGE * rem) return { two: true, width: spread, height: Math.floor(spread / SPREAD) };
  const leaf = Math.floor(Math.min(width, LEAF * height, WIDEST_LEAF * rem));
  return { two: false, width: leaf, height: Math.floor(Math.min(height, leaf / LEAF)) };
}
// The first page in view (an index) for the mark at `index`: a spread always opens on an odd page.
export const spreadStart = (index: number, perView: number) => (perView === 2 ? index - (index % 2) : index);
export const turnFrom = (start: number, perView: number, forward: boolean) => (forward ? spreadStart(start, perView) + perView : Math.max(0, spreadStart(start, perView) - perView));
export function pageLabel(start: number, perView: number, total: number) {
  const first = start + 1, last = Math.min(total, start + perView);
  return last > first ? `Pages ${first}–${last} of ${total}` : `Page ${first} of ${total}`;
}
