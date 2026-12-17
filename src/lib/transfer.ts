// A mark's trip from the book to the pot. An exact copy of its ink lifts off the page, narrows into a ribbon along a
// short arc, and opens onto the slices of glaze where its decal will appear. Drawn as upright strips of the
// mark's own canvas on one overlay, so source, flight and landing are all the same picture.
import type { Slice } from './teapot-scene';

const STRIPS = 30, FLIGHT_MS = 720, FADE_MS = 130, LAG = 0.34; // LAG: how far the trailing edge runs behind the leading one
const clamp = (t: number) => Math.min(1, Math.max(0, t));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
type Fleck = { u: number; v: number; colour: string; late: number; drift: number; size: number };

// Flecks take their colour and starting place from the drawing's own opaque pixels.
function flecksOf(mark: HTMLCanvasElement): Fleck[] {
  const small = document.createElement('canvas'); small.width = 48; small.height = 36;
  const ctx = small.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(mark, 0, 0, 48, 36);
  const { data } = ctx.getImageData(0, 0, 48, 36), inked: number[] = [];
  for (let i = 0; i < 48 * 36; i++) if (data[i * 4 + 3] > 140) inked.push(i);
  return Array.from({ length: Math.min(34, inked.length) }, () => {
    const i = inked[Math.floor(Math.random() * inked.length)];
    return { u: (i % 48) / 48, v: Math.floor(i / 48) / 36, colour: `rgb(${data[i * 4]} ${data[i * 4 + 1]} ${data[i * 4 + 2]})`, late: 0.05 + Math.random() * 0.2, drift: Math.random() * 2 - 1, size: 1 + Math.random() * 2.4 };
  });
}

// Calls onLand once, at contact or the moment anything interrupts the flight, so the saved decal always shows.
// The returned function interrupts it: the overlay goes and the mark is simply on the pot.
export function flyMark(mark: HTMLCanvasElement, from: DOMRect, to: Slice[] /* STRIPS + 1 edges */, onLand: (complete: boolean) => void): () => void {
  const overlay = document.createElement('canvas'), ratio = Math.min(window.devicePixelRatio || 1, 1.5);
  overlay.className = 'flight'; overlay.setAttribute('aria-hidden', 'true');
  overlay.width = window.innerWidth * ratio; overlay.height = window.innerHeight * ratio;
  document.body.append(overlay);
  const ctx = overlay.getContext('2d')!, flecks = flecksOf(mark);
  const start = { x: from.left + from.width / 2, y: from.top + from.height / 2 };
  const last = to[to.length >> 1], end = { x: last.x, y: (last.top + last.bottom) / 2 };
  const lift = Math.max(24, Math.min(start.y, end.y) - Math.max(90, Math.hypot(end.x - start.x, end.y - start.y) * 0.22));
  const bend = { x: (start.x + end.x) / 2, y: lift };
  // The shared arc, as an offset from the straight line between the two centres.
  const arc = (t: number) => ({ x: 2 * (1 - t) * t * (bend.x - (start.x + end.x) / 2), y: 2 * (1 - t) * t * (bend.y - (start.y + end.y) / 2) });

  // One upright edge of the mark (u from left to right) at flight time t: its middle, and its half height.
  const edge = (u: number, t: number) => {
    const p = ease(clamp(t * (1 + LAG) - LAG * (1 - u))), slice = to[Math.round(u * STRIPS)], { x, y } = arc(p);
    const narrow = 1 - 0.8 * Math.sin(Math.PI * p), middle = (slice.top + slice.bottom) / 2;
    const gather = Math.sin(Math.PI * p) * 0.35; // mid-flight the strips draw in toward the ribbon's line
    const homeX = from.left + u * from.width, x0 = homeX + (start.x - homeX) * gather, x1 = slice.x + (end.x - slice.x) * gather;
    return { p, x: x0 + (x1 - x0) * p + x, y: start.y + (middle - start.y) * p + y, half: (from.height / 2 + ((slice.bottom - slice.top) / 2 - from.height / 2) * p) * narrow };
  };

  let frame = 0, begun = 0, landed = false, over = false;
  const land = (complete: boolean) => { if (!landed) { landed = true; onLand(complete); } };
  const finish = () => {
    if (over) return; over = true;
    cancelAnimationFrame(frame); overlay.remove();
    window.removeEventListener('resize', finish); window.removeEventListener('scroll', finish); document.removeEventListener('visibilitychange', finish);
    land(false);
  };
  window.addEventListener('resize', finish); window.addEventListener('scroll', finish, { passive: true }); document.addEventListener('visibilitychange', finish);

  const draw = (now: number) => {
    begun ||= now;
    const t = clamp((now - begun) / FLIGHT_MS), after = (now - begun - FLIGHT_MS) / FADE_MS;
    if (t === 1) land(true);
    if (after >= 1) { finish(); return; }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, overlay.width, overlay.height);
    ctx.globalAlpha = after > 0 ? 1 - after : 1;
    const strip = mark.width / STRIPS, edges = Array.from({ length: STRIPS + 1 }, (_, i) => edge(i / STRIPS, t));
    for (let i = 0; i < STRIPS; i++) {
      const a = edges[i], b = edges[i + 1], dx = b.x - a.x, dy = b.y - a.y, long = Math.hypot(dx, dy) || 1, curl = Math.sin(Math.PI * a.p);
      // On the page and on the pot a strip stands upright; in the air it turns square to the ribbon's line.
      const nx = -dy / long * curl, ny = 1 - curl + dx / long * curl, size = Math.hypot(nx, ny) || 1;
      const hx = nx / size * a.half, hy = ny / size * a.half, over = 1 + 0.7 / long; // a hair of overlap hides the seams
      ctx.setTransform(dx * over * ratio, dy * over * ratio, hx * 2 * ratio, hy * 2 * ratio, (a.x - hx) * ratio, (a.y - hy) * ratio);
      ctx.drawImage(mark, i * strip, 0, strip, mark.height, 0, 0, 1, 1);
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    for (const f of flecks) {
      const at = edge(Math.round(f.u * STRIPS) / STRIPS, Math.max(0, t - f.late)), loose = Math.sin(Math.PI * at.p);
      if (loose < 0.05) continue;
      ctx.globalAlpha = loose * 0.85; ctx.fillStyle = f.colour;
      ctx.beginPath(); ctx.arc(at.x, at.y + (f.v * 2 - 1) * at.half + f.drift * 16 * loose, f.size, 0, Math.PI * 2); ctx.fill();
    }
    frame = requestAnimationFrame(draw);
  };
  frame = requestAnimationFrame(draw);
  return finish;
}
export const FLIGHT_SLICES = STRIPS;
