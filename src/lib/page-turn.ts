// The book's page turn: a paper leaf in six hinged pieces, so it bends as it goes over the spine. It is only a
// picture laid over the book. The real pages change underneath at once and stay usable, and starting another turn
// (or anything else that removes the picture) leaves the book exactly where it already is.
const PIECES = 6, TURN_MS = 560;

// How a page looks at this moment: what to draw and where, measured once. Each piece of the leaf then draws only its
// own strip, so a turn never copies the page's elements or its full pictures.
type Sketch = { left: number; top: number; width: number; height: number; image: string; paint: (ctx: CanvasRenderingContext2D) => void };
function sketch(page: HTMLElement): Sketch {
  const at = page.getBoundingClientRect(), steps: ((ctx: CanvasRenderingContext2D) => void)[] = [], range = document.createRange();
  for (const node of page.querySelectorAll<HTMLElement>('*')) {
    const box = node.getBoundingClientRect(), x = box.left - at.left, y = box.top - at.top, { width, height } = box;
    if (width < 2 || height < 2) continue; // not shown, or only for screen readers
    if (node instanceof HTMLCanvasElement) {
      // A print is fitted inside its box (object-fit: contain): drawn where it shows, at its own proportions.
      const fit = getComputedStyle(node).objectFit === 'contain' && node.width && node.height ? Math.min(width / node.width, height / node.height) : 0;
      const w = fit ? node.width * fit : width, h = fit ? node.height * fit : height;
      steps.push((ctx) => { if (node.width && node.height) ctx.drawImage(node, x + (width - w) / 2, y + (height - h) / 2, w, h); });
      continue;
    }
    const style = getComputedStyle(node), fill = style.backgroundColor, rim = parseFloat(style.borderTopWidth), line = style.borderTopColor, round = parseFloat(style.borderTopLeftRadius) || 0;
    if (!fill.endsWith(', 0)') || rim) steps.push((ctx) => {
      ctx.beginPath(); ctx.roundRect(x + rim / 2, y + rim / 2, width - rim, height - rim, round);
      ctx.fillStyle = fill; ctx.fill(); if (rim) { ctx.strokeStyle = line; ctx.lineWidth = rim; ctx.stroke(); }
    });
    const font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`, colour = style.color;
    for (const text of node.childNodes) if (text instanceof Text) for (const { 0: word, index } of text.data.matchAll(/\S+/g)) {
      range.setStart(text, index); range.setEnd(text, index + word.length);
      const { left, top } = range.getClientRects()[0] ?? at; // a word broken over two lines is drawn on its first
      steps.push((ctx) => { ctx.font = font; ctx.fillStyle = colour; ctx.fillText(word, left - at.left, top - at.top + ctx.measureText(word).fontBoundingBoxAscent); });
    }
  }
  return { left: page.offsetLeft, top: page.offsetTop, width: page.offsetWidth, height: page.offsetHeight, image: getComputedStyle(page).backgroundImage, paint: (ctx) => { for (const step of steps) step(ctx); } };
}
// The part of a page from x to x + width, on paper of its own.
function strip({ width: whole, height, image, paint }: Sketch, className: string, x: number, width: number) {
  const canvas = document.createElement('canvas'), scale = Math.min(window.devicePixelRatio || 1, 1.5), ctx = canvas.getContext('2d')!;
  canvas.className = className; canvas.width = Math.ceil(width * scale); canvas.height = Math.ceil(height * scale);
  Object.assign(canvas.style, { backgroundImage: image, backgroundSize: `${whole}px 100%`, backgroundPosition: `${-x}px 0` });
  ctx.setTransform(scale, 0, 0, scale, -x * scale, 0); paint(ctx);
  return canvas;
}
const box = (className: string, style: Partial<CSSStyleDeclaration>, ...children: HTMLElement[]) => {
  const node = document.createElement('div'); node.className = className; Object.assign(node.style, style); node.append(...children); return node;
};

let stop = () => {};
// Takes the leaf away at once, if one is turning. The book is already on its new page.
export const stopTurn = () => stop();

export function turnPage(spread: HTMLElement, forward: boolean, change: () => void) {
  stopTurn();
  const still = window.matchMedia('(prefers-reduced-motion: reduce)');
  const shown = () => [...spread.querySelectorAll<HTMLElement>('.page')].filter((p) => p.offsetWidth > 0);
  if (still.matches || !shown().length) { change(); return; }
  const before = shown().map(sketch);
  change();
  const after = shown().map(sketch), two = after.length > 1 && before.length > 1;
  const right = after.at(-1)!, { width, height } = right, each = width / PIECES;
  // The leaf's face is the right-hand page and its back the next left-hand one, whichever way it is going.
  const front = forward ? before.at(-1)! : right, back = two ? (forward ? after[0] : before[0]) : null;
  const covered = two ? before[forward ? 0 : 1] : forward ? null : before[0]; // keeps its old picture until the leaf lands on it
  const layer = box('leaf-layer', {});
  layer.setAttribute('aria-hidden', 'true'); layer.inert = true;
  if (covered) { const cover = strip(covered, 'leaf-cover', 0, covered.width); Object.assign(cover.style, { left: `${covered.left}px`, top: `${covered.top}px`, width: `${covered.width}px`, height: `${covered.height}px` }); layer.append(cover); }

  let parent = box('leaf', { left: `${right.left}px`, top: `${right.top}px`, height: `${height}px` });
  layer.append(parent);
  const timing = { duration: TURN_MS, easing: 'cubic-bezier(0.4, 0.05, 0.2, 1)', fill: 'both' as const, direction: forward ? 'normal' as const : 'reverse' as const };
  const turns: [HTMLElement, Keyframe[]][] = [];
  for (let i = 0; i < PIECES; i++) {
    const piece = box('leaf-piece', { width: `${each + 0.5}px`, left: i ? `${each}px` : '0' }, strip(front, 'leaf-face', i * each, each + 0.5),
      back ? strip(back, 'leaf-face leaf-back', width - (i + 1) * each, each + 0.5) : box('leaf-face leaf-back', {}), box('leaf-shade', {}));
    // The hand pulls the free edge, so the outer pieces lead and the spine follows.
    const bend = i ? -13 : -48;
    turns.push([piece, [{ transform: 'rotateY(0deg)' }, { transform: `rotateY(${bend}deg)`, offset: 0.42 }, { transform: `rotateY(${i ? 5 : -172}deg)`, offset: 0.85 }, { transform: `rotateY(${i ? 0 : -180}deg)` }]]);
    parent.append(piece); parent = piece;
  }
  spread.append(layer);
  const animations = turns.map(([piece, frames]) => piece.animate(frames, timing));
  for (const shade of layer.querySelectorAll<HTMLElement>('.leaf-shade')) animations.push(shade.animate([{ opacity: 0 }, { opacity: 0.2, offset: 0.45 }, { opacity: 0 }], timing));
  // It goes when it lands, or the moment the visitor asks for less motion or the page changes size under it.
  const done = new AbortController();
  const end = () => { done.abort(); layer.remove(); for (const motion of animations) motion.cancel(); if (stop === end) stop = () => {}; };
  stop = end;
  still.addEventListener('change', end, { signal: done.signal }); window.addEventListener('resize', end, { signal: done.signal });
  animations[0].finished.then(end, () => {});
}
