// The torn page: where the quiet dictionary page has been torn away to show the tea room. Pure and seeded, so the first
// HTML and the page draw the same edge. Coordinates are CSS px.
// Upright (wide and short-landscape spreads), x is measured from the set's frame's left edge (negative toward the
// entry) and the edge comes in three segments that meet: `top`, the 1000 px over the frame (y −1000 → 0); `middle`,
// beside the frame and its actions (y 0 → 1000, stretched to their height, so only y scales); `bottom`, the 1000 px under
// the actions (y 0 → 1000). Nothing is in its way above the frame or under the actions, so it bends broadly there; beside
// the frame it keeps to the gutter between the entry's text and the frame (BESIDE), clear of the text, the frame's
// focus ring, Add stickers and the turning set (which never enters the frame's padding).
// Across (stacked layouts): a shallow tear between the definition and the room, left to right, paper above.
export type Point = [number, number];
export type Kind = 'top' | 'middle' | 'bottom' | 'across';
export const REACH = 150; // how far left of the frame the room layer starts: the edge never goes further
export const BESIDE = [-42, -9] as const; // the band beside the frame and its actions, fibres included
export const ACROSS = [2, 30] as const; // the stacked tear's depth, fibres included
export const ACROSS_WIDTH = 1160; // wider than any stacked layout; the SVG shows its left part at 1:1
const X0 = -27; // where the edge meets the frame's top corner
const STEP = 5;

// mulberry32: a small seeded generator, so every build tears the same way.
function random(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// Smooth 1D value noise in −1..1 with the given period, summed over octaves that halve in size and strength.
function noise(seed: number) {
  const r = random(seed), values = Array.from({ length: 512 }, () => r() * 2 - 1);
  const at = (t: number) => { const i = Math.floor(t), f = t - i, s = f * f * (3 - 2 * f), v = (k: number) => values[((k % 512) + 512) % 512]; return v(i) + (v(i + 1) - v(i)) * s; };
  return (t: number, period: number, octaves = 3) => { let sum = 0, weight = 0, amp = 1, p = period; for (let o = 0; o < octaves; o++) { sum += at(t / p + o * 37.1) * amp; weight += amp; amp *= 0.5; p /= 2.3; } return sum / weight; };
}
const ease = (t: number) => { const c = Math.min(1, Math.max(0, t)); return c * c * (3 - 2 * c); };
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const round = (v: number) => Math.round(v * 10) / 10;

// The torn line itself, and the fibres: the paper's lighter, broken core showing just beyond it (toward the room).
function contour(kind: Kind): { line: Point[]; fibres: Point[] } {
  const seed = { top: 11, middle: 23, bottom: 37, across: 53 }[kind];
  const broad = noise(seed), fine = random(seed * 7 + 1), fibre = random(seed * 13 + 5), fibreWave = noise(seed + 101);
  const line: Point[] = [], fibres: Point[] = [];
  const jag = () => (fine() - 0.5) * 3.2; // the small broken steps of torn fibre
  const fibreDepth = (t: number) => { const f = fibre(); return 1.2 + 1.6 * (fibreWave(t, 40) + 1) / 2 + (f > 0.9 ? 1.8 * fibre() : 0); };
  if (kind === 'across') {
    for (let x = 0; x <= ACROSS_WIDTH; x += STEP) {
      const y = clamp(15 + 7 * broad(x, 260) + 2.5 * broad(x + 500, 45) + jag() * 0.7, 6, 24);
      line.push([x, round(y)]); fibres.push([x, round(Math.min(ACROSS[1], y + fibreDepth(x)))]);
    }
    return { line, fibres };
  }
  // Upright: [y from, y to] and x at each y.
  const toward = (y: number) => {
    if (kind === 'top') {
      // Up from the frame's corner: a long bend away from the set, toward the empty top of the entry column, wandering.
      const up = -y, away = 108 * ease((up - 30) / 300) + 16 * ease(up / 500) * broad(up, 320);
      return clamp(X0 - away + 6 * broad(up, 70) * ease(up / 40), -REACH + 10, X0 + 6);
    }
    if (kind === 'middle') return clamp(X0 + 9 * broad(y, 210) + 3.5 * broad(y + 900, 48), BESIDE[0] + 3, BESIDE[1] - 5.5);
    const end = contourEnd(); // bottom: from where the middle ends, a broad bend under the actions toward the set
    return end + 92 * ease((y - 20) / 240) + 22 * ease(y / 400) * broad(y, 280) + 5 * broad(y, 60) * ease(y / 30);
  };
  for (let y = kind === 'top' ? -1000 : 0, last = kind === 'top' ? 0 : 1000; y <= last; y += STEP) {
    const ends = y === 0 || y === last;
    let x = toward(y) + (ends ? 0 : jag());
    if (kind === 'middle') x = clamp(x, BESIDE[0] + 1, BESIDE[1] - 4.5);
    if (kind === 'top' && y === 0) x = X0;
    if (kind === 'middle' && y === 0) x = X0;
    if (kind === 'bottom' && y === 0) x = contourEnd();
    line.push([round(x), y]);
    fibres.push([round(Math.min(kind === 'middle' ? BESIDE[1] : Infinity, x + fibreDepth(y))), y]);
  }
  return { line, fibres };
}
// Where the middle segment ends, so the bottom one starts there.
let middleEnd: number | null = null;
const contourEnd = () => (middleEnd ??= contour('middle').line.at(-1)![0]);

export function edge(kind: Kind) { return contour(kind); }

const path = (points: Point[]) => points.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join('');
// SVG for one segment: the paper (from the far side to the torn line) and the fibres (the band from the line out to
// the fibres' edge). viewBox in the segment's own px.
export function tear(kind: Kind) {
  const { line, fibres } = contour(kind);
  const band = path([...line, ...fibres.slice().reverse()]) + 'Z';
  if (kind === 'across') {
    return { viewBox: `0 0 ${ACROSS_WIDTH} ${ACROSS[1] + 4}`, paper: `M0 -400${path(line).replace(/^M/, 'L')}L${ACROSS_WIDTH} -400Z`, fibres: band };
  }
  const [y0, y1] = kind === 'top' ? [-1000, 0] : [0, 1000], left = -REACH - 4, right = 130, far = left - 400; // the paper runs on past the box, so its shadow is cast only at the tear
  return { viewBox: `${left} ${y0} ${right - left} ${y1 - y0}`, paper: `M${far} ${y0}${path(line).replace(/^M/, 'L')}L${far} ${y1}Z`, fibres: band };
}
