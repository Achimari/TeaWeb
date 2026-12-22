'use client';
import { useEffect, useImperativeHandle, useRef, useState, useSyncExternalStore, type ReactNode, type Ref } from 'react';
import { approach, coast, dragTurn, keyTurn, releaseVelocity, scrollTurn, wheelTurn } from '@/lib/rotation';
import { placeCallout, type Rect } from '@/lib/callouts';
import { FLIGHT_SLICES, flyMark } from '@/lib/transfer';
import type { Insets, Part, TeapotScene } from '@/lib/teapot-scene';
import type { Mark } from '@/lib/teapot-art';

const reducedQuery = '(prefers-reduced-motion: reduce)';
const subscribeTo = (query: string) => (onChange: () => void) => {
  const media = window.matchMedia(query);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
};
const subscribeReduced = subscribeTo(reducedQuery);
// The set has a field of its own in the page's grid: the wide screens' right-hand tracks, or its own block between
// the dictionary entry and the sticker action on narrower ones. Nothing opens over it on wide screens (the book and
// the tea panels take the reading column to its left), so the camera's frame changes only with the field's size and
// the lid; stacked, an open tea panel's sheet claims the bottom of the screen and the set glides above it.
// Insets are measured on the scene itself, from what is rendered, so large text or zoom never lets anything overlap.
const CAPTION_ROOM = 44; // above the lid, for its caption
const sheetHeight = (height: number) => Math.min(25 * 16, 0.55 * height) + 12; // matches .panel when stacked
export const WIDE = '(min-width: 1100px)'; // matches the same query in globals.css
export const PHONE = '(max-width: 699px)'; // the tea actions sit in a row under the set instead of beside its parts
const subscribePhone = subscribeTo(PHONE);
export type Layout = { sheet: boolean };
function insetsFor(scene: HTMLElement, { sheet }: Layout): Insets | Insets[] {
  const box = scene.getBoundingClientRect(), wide = window.matchMedia(WIDE).matches, floating = !window.matchMedia(PHONE).matches;
  // Stacked, a sheet covers the bottom of the screen and the stage is scrolled to the top of it: the set keeps to the
  // part of the scene that stays above the sheet. (Measured for where the stage will be, not where it is mid-scroll.)
  if (sheet && !wide) return { top: floating ? CAPTION_ROOM : 12, right: 16, bottom: Math.max(16, box.height - (window.innerHeight - sheetHeight(window.innerHeight))) + 16, left: 16 };
  // Wide, the scene runs on past the stage to the screen's right and bottom edges, so the floor and its shadows are
  // never cut; the set itself keeps to the stage.
  const field = scene.closest('.stage')!.getBoundingClientRect(), over = (by: number) => Math.max(0, Math.round(by));
  const base = { top: floating ? CAPTION_ROOM : 12, right: over(box.right - field.right) + (wide ? 24 : 16), bottom: over(box.bottom - field.bottom) + 12, left: wide ? 24 : 16 };
  // Wide, Add stickers stands at the field's lower left, beside the pot: the set keeps clear of it either by standing
  // above it or beside it, whichever frames the set larger.
  const sticker = wide ? scene.closest('.stage')!.querySelector('.stickers')?.getBoundingClientRect() : undefined;
  if (!sticker?.width || sticker.top >= box.bottom || sticker.right <= box.left) return base;
  return [{ ...base, bottom: Math.max(base.bottom, box.bottom - sticker.top + 16) }, { ...base, left: Math.max(base.left, sticker.right - box.left + 16) }];
}
const PARTS: { part: Part; label: string }[] = [
  { part: 'spout', label: 'Tea timer' },
  { part: 'body', label: 'Join the line' },
  { part: 'cup', label: 'Last five' },
];
// The resting view: on wide screens a near-profile with the spout to the right; on phones the spout turns toward
// the viewer, which makes the pot narrower and so larger in a narrow frame.
const homeYaw = () => (window.innerWidth < 700 ? -0.45 : 0.3);
export const MODEL = '/models/teapot.glb';
// A throwaway context says whether this browser can draw WebGL at all, before anything is downloaded for it.
function canRender(): boolean {
  try {
    const probe = document.createElement('canvas'), gl = probe.getContext('webgl2') ?? probe.getContext('webgl');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(gl);
  } catch { return false; }
}
// The same request GLTFLoader makes (same-origin fetch), so the browser hands it the preloaded response.
function preloadModel() {
  if (document.querySelector(`link[rel="preload"][href="${MODEL}"]`)) return;
  document.head.append(Object.assign(document.createElement('link'), { rel: 'preload', as: 'fetch', href: MODEL, crossOrigin: 'anonymous' }));
}
// public/still/teapot.webp, rendered from the same model by scripts/build-still.mjs.
const STILL = { width: 810, height: 463 };

// What the book asks of the pot. transfer() flies a just-saved mark from its preview to its place and says whether
// there was anything to see: false means the pot is off screen (a phone), and the decal simply appears there.
export type PotHandle = { transfer(id: string, slot: string, preview: HTMLCanvasElement | null): boolean; show(id: string, slot: string): void };
// active: the tea panel that is open (its part lit, the pot's lid up for the line). children: what stands beside the
// set and opens from it (Add stickers, the book, the tea panels), in reading order between the set and its parts.
// inert rests the set and its parts only; whatever is passed in looks after its own.
type Props = { ref: Ref<PotHandle>; onOpen: (part: Part, trigger: HTMLElement) => void; active: Part | null; badges: Partial<Record<Part, string>>; marks: Mark[]; inert: boolean; onFlat: (flat: boolean) => void; children?: ReactNode };

export default function TeapotStage({ ref, onOpen, active, badges, marks, inert, onFlat, children }: Props) {
  const reduced = useSyncExternalStore(subscribeReduced, () => window.matchMedia(reducedQuery).matches, () => false);
  const phone = useSyncExternalStore(subscribePhone, () => window.matchMedia(PHONE).matches, () => false);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  useEffect(() => { onFlat(status === 'failed'); }, [status, onFlat]);
  const [hover, setHover] = useState<Part | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const labels = useRef<Partial<Record<Part, HTMLButtonElement | null>>>({});
  const pins = useRef<Partial<Record<Part, HTMLSpanElement | null>>>({});
  const badgeOf = useRef(badges);
  useEffect(() => { badgeOf.current = badges; });
  const scene = useRef<TeapotScene | null>(null);
  const yaw = useRef(0), target = useRef(0), easing = useRef(0), last = useRef(0);
  const press = useRef<{ x: number; y: number; from: number; dragging: boolean; touch: boolean; samples: { t: number; x: number }[] } | null>(null);
  const coasting = useRef(0);
  const turnTicket = useRef(0);
  const focused = useRef<Part | null>(null);
  const layout = useRef<Layout>({ sheet: false });

  // Callouts are placed once the scene is still: after a turn ends, and after the lid and the framing finish
  // gliding when a panel opens or closes. Each sits within a short hairline of its part (src/lib/callouts.ts), on
  // screen and as clear as it can be of the pot, the cup, the spout, the artwork's type, an open panel and the
  // other callouts, the open book and any panel beside the set. The layout is a pure function of what is on screen, with no memory of earlier placements,
  // so the same pot, angle and viewport always give the same callouts. A callout whose part is behind the pot dims.
  const placeLabels = useRef(() => {
    // On phones the three are a row of plain buttons under the set: nothing to place.
    if (window.matchMedia(PHONE).matches) { for (const { part } of PARTS) { const label = labels.current[part]; if (label) label.style.transform = ''; } return; }
    const found = scene.current?.anchors(); if (!found) return;
    const { parts, pot, cup } = found, placed: Rect[] = [], origin = stage.current!.getBoundingClientRect();
    const grow = (b: Rect, by: number): Rect => ({ left: b.left - by, top: b.top - by, right: b.right + by, bottom: b.bottom + by });
    const around = [...document.querySelectorAll('.entry > *, .stickers > *, .masthead, .book:not([data-closed]):not([aria-modal="true"]), .panel:not([aria-modal="true"])')].map((node) => node.getBoundingClientRect()).filter((r) => r.width > 0).map((r) => {
      // the callouts are placed in the stage's own coordinates, wherever the page is scrolled
      return grow({ left: r.left - origin.left, top: r.top - origin.top, right: r.right - origin.left, bottom: r.bottom - origin.top }, 8);
    });
    const solids = [grow(pot, -3), grow(cup, -3), grow(parts.spout.box, -2)];
    const bounds = { left: 8, top: 8, right: origin.width - 8, bottom: origin.height - 8 };
    for (const { part } of PARTS) {
      const label = labels.current[part], pin = pins.current[part]; if (!label || !pin) continue;
      const { spots, hidden } = parts[part];
      // Try each of the part's anchor spots; the first (its usual one) is preferred whenever it is about as clear.
      const pinsOfOthers = PARTS.filter((p) => p.part !== part).map((p) => grow({ left: parts[p.part].x, right: parts[p.part].x, top: parts[p.part].y, bottom: parts[p.part].y }, 14));
      const avoid = [...around, ...pinsOfOthers, ...placed.map((r) => grow(r, 8))];
      const attempt = (compact: boolean) => {
        label.dataset.compact = String(compact);
        const size = { width: label.offsetWidth, height: label.offsetHeight };
        return spots.map((anchor, index) => ({ anchor, index, compact, spot: placeCallout({ anchor, size, bounds, solids, avoid }) }));
      };
      // Where it's tight, a callout carrying a badge (the timer, your place) can stack into a narrower block instead.
      const tries = [...attempt(false), ...(badgeOf.current[part] ? attempt(true) : [])];
      const score = (t: (typeof tries)[number]) => t.spot.cost + (t.index === 0 ? 0 : 900) + (t.compact ? 300 : 0);
      const { anchor: { x, y }, spot, compact } = tries.reduce((a, b) => (score(b) < score(a) ? b : a));
      label.dataset.compact = String(compact);
      placed.push(spot);
      label.style.transform = `translate(${Math.round(spot.left)}px, ${Math.round(spot.top)}px)`;
      // The hairline runs from the part to the nearest point of the callout.
      const ex = Math.min(Math.max(x, spot.left), spot.right), ey = Math.min(Math.max(y, spot.top), spot.bottom);
      pin.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
      pin.style.setProperty('--leader', `${Math.max(0, Math.hypot(ex - x, ey - y) - 4).toFixed(1)}px`);
      pin.style.setProperty('--angle', `${Math.atan2(ey - y, ex - x).toFixed(3)}rad`);
      label.dataset.hidden = pin.dataset.hidden = String(hidden);
    }
  });

  useEffect(() => {
    let cancelled = false, observer: ResizeObserver | undefined, words: ResizeObserver | undefined;
    const node = canvas.current!;
    const lost = (event: Event) => { event.preventDefault(); settleFlight(); setStatus('failed'); };
    node.addEventListener('webglcontextlost', lost);
    // While the lid or the framing glides, the callouts step aside (like during a turn) and come back placed for
    // the settled scene, so a transition can't leave them anywhere but where the still scene puts them.
    // Only a browser that can draw WebGL pays for three.js and the model: the rest keep the still and the buttons
    // and fetch neither. The model's request starts with the scene's code, not after it.
    if (!canRender()) { Promise.resolve().then(() => { if (!cancelled) setStatus('failed'); }); return () => { cancelled = true; node.removeEventListener('webglcontextlost', lost); }; }
    performance.mark('tea:capable');
    preloadModel();
    import('@/lib/teapot-scene').then(({ createTeapotScene }) => { performance.mark('tea:imported'); return createTeapotScene(node, (settled) => {
      stage.current?.setAttribute('data-yaw', yaw.current.toFixed(4)); // the turn as drawn, for the e2e checks
      if (!settled) { stage.current?.setAttribute('data-moving', 'true'); return; }
      stage.current?.removeAttribute('data-moving');
      if (scene.current) stage.current?.setAttribute('data-gpu', scene.current.resources()); // e2e/book.spec.ts watches it for leaks
      const pot = scene.current?.anchors()?.pot; if (pot) stage.current?.setAttribute('data-pot', String(Math.round(pot.right - pot.left))); // the set's size on screen, for the e2e checks
      if (!stage.current?.hasAttribute('data-turning')) placeLabels.current();
    }); }).then((created) => {
      if (cancelled) { created.dispose(); return; }
      scene.current = created; yaw.current = target.current = homeYaw(); created.setYaw(yaw.current);
      created.setReducedMotion(window.matchMedia(reducedQuery).matches);
      observer = new ResizeObserver(() => { settleFlight(); created.resize(insetsFor(canvas.current!, layout.current)); }); observer.observe(node);
      words = new ResizeObserver(() => placeLabels.current()); for (const { part } of PARTS) words.observe(labels.current[part]!); // the visitor's text size, or a font, changed the callouts
      document.fonts?.ready.then(() => { if (!cancelled) created.resize(insetsFor(canvas.current!, layout.current)); }); // the corner type's size settles once its fonts load
      setStatus('ready');
      performance.mark('tea:ready'); performance.measure('tea:startup', 'tea:capable', 'tea:ready');
    }).catch((error) => { console.error('The 3D teapot could not load.', error); if (!cancelled) setStatus('failed'); });
    return () => { cancelled = true; settleFlight(); observer?.disconnect(); words?.disconnect(); node.removeEventListener('webglcontextlost', lost); cancelAnimationFrame(easing.current); cancelAnimationFrame(coasting.current); scene.current?.dispose(); scene.current = null; };
  }, []);

  // A mark in the air, and whether the page has seen it saved. Anything that moves the pot or the page settles it:
  // the overlay goes and the decal is there. If it is taken off the pot mid-flight, there is nothing left to land.
  const flight = useRef<{ id: string; seen: boolean; stop: () => void } | null>(null);
  function settleFlight() { const current = flight.current; flight.current = null; current?.stop(); }
  useEffect(() => {
    const found = scene.current; if (!found) return;
    found.setArt(marks);
    stage.current?.setAttribute('data-marks', String(marks.length));
    const flying = flight.current; if (!flying) return;
    if (marks.some((m) => m.id === flying.id)) flying.seen = true; else if (flying.seen) settleFlight();
  }, [marks, status]);
  const turnToFace = (slot: string) => {
    const turn = scene.current!.facing(slot) - target.current;
    turnTo(target.current + Math.atan2(Math.sin(turn), Math.cos(turn)));
  };
  useImperativeHandle(ref, () => ({
    transfer(id, slot, preview) {
      settleFlight();
      const found = scene.current; if (!found || status !== 'ready') return false;
      turnToFace(slot); // the mark flies to where its place will be once the pot has turned to it
      const to = found.slotOnScreen(slot, target.current, FLIGHT_SLICES), middle = to[FLIGHT_SLICES / 2], from = preview?.getBoundingClientRect();
      const onScreen = (y: number) => y > 0 && y < window.innerHeight;
      const visible = onScreen(middle.top) && onScreen(middle.bottom);
      if (reduced) return visible;
      if (!visible || !preview || !from?.width || !onScreen(from.top + from.height / 2)) { found.holdArt(id); found.revealArt(id, true); return visible; }
      found.holdArt(id);
      flight.current = { id, seen: false, stop: flyMark(preview, from, to, (complete) => {
        scene.current?.revealArt(id, complete);
        stage.current?.setAttribute('data-settled', `${id} ${complete ? 'landed' : 'interrupted'}`); // once per flight, however it ends
        if (complete) stage.current?.setAttribute('data-landed', id);
      }) };
      return true;
    },
    show(id, slot) {
      settleFlight();
      jumpTo(reduced);
      if (!scene.current) return;
      turnToFace(slot);
      if (!reduced) { scene.current.holdArt(id); scene.current.revealArt(id, true); }
    },
  }));

  const highlighted = hover ?? active;
  // Opening the pot lifts its lid as the panel appears; closing sets it back along the same path. A sheet rising over
  // the set moves it up: a mark in the air lands at once rather than fly to where its place was.
  useEffect(() => {
    layout.current = { sheet: active !== null };
    settleFlight();
    scene.current?.setLidOpen(active === 'body'); // first, so the framing is chosen for where the lid is going
    if (canvas.current) scene.current?.resize(insetsFor(canvas.current, layout.current));
    // Stacked, a tea panel is a sheet over the bottom of the screen: bring the set into view above it.
    if (active && !window.matchMedia(WIDE).matches) jumpTo(window.matchMedia(reducedQuery).matches);
  }, [active, status]);
  // Asking for less motion also ends whatever is moving now: the ink is on the pot, and the pot where it was going.
  useEffect(() => {
    scene.current?.setReducedMotion(reduced);
    if (!reduced) return;
    settleFlight(); cancelAnimationFrame(coasting.current); cancelAnimationFrame(easing.current); coasting.current = easing.current = 0;
    yaw.current = target.current; scene.current?.setYaw(yaw.current);
    if (stage.current?.hasAttribute('data-turning')) endTurn();
  }, [reduced, status]);
  useEffect(() => { scene.current?.setHighlight(highlighted); }, [highlighted, status]);

  // Turning: input moves a target; the view eases onto it and stops exactly there (instantly with reduced motion).
  // Let the artwork turn without the moving captions hopping across it. They return at their settled anchors.
  const beginTurn = () => { if (!reduced) { turnTicket.current++; stage.current?.setAttribute('data-turning', 'true'); } };
  const endTurn = () => {
    const ticket = turnTicket.current;
    requestAnimationFrame(() => {
      if (ticket !== turnTicket.current) return;
      placeLabels.current();
      stage.current?.removeAttribute('data-turning');
    });
  };
  function turnTo(next: number, direct = false) {
    cancelAnimationFrame(coasting.current); coasting.current = 0; // any new input takes over from a coasting turn
    target.current = next;
    if (direct || reduced) {
      cancelAnimationFrame(easing.current); easing.current = 0;
      yaw.current = next; scene.current?.setYaw(next); return;
    }
    beginTurn();
    if (easing.current) return;
    last.current = performance.now();
    const tick = (now: number) => {
      yaw.current = approach(yaw.current, target.current, now - last.current); last.current = now;
      scene.current?.setYaw(yaw.current);
      easing.current = yaw.current === target.current ? 0 : requestAnimationFrame(tick);
      if (!easing.current) endTurn();
    };
    easing.current = requestAnimationFrame(tick);
  }

  // Scrolling turns the pot, one way down and back the other way up, by one path at a time. Where the page fits the
  // screen, the wheel or trackpad over the set turns it and the page stays put. Where the page itself scrolls (a
  // phone, a short window, large text), it scrolls natively and the distance it actually moves turns the pot while
  // the pot is on screen: so touch, keys and the scrollbar turn it too. Only scrolling the visitor does counts; a
  // jump to the pot, focus finding its place, or a book or sheet scrolling inside itself never turns it. Pinch and
  // ctrl-wheel stay the browser's zoom. Reduced motion leaves scrolling as scrolling; drag and the keys still turn it.
  const scrolls = () => document.documentElement.scrollHeight > window.innerHeight + 1;
  const lastInput = useRef(-Infinity), jumping = useRef(false), lastY = useRef(0);
  const turn = useRef(turnTo); useEffect(() => { turn.current = turnTo; }); // the scroll listener stays put; the turn it calls is this render's
  function jumpTo(instant: boolean) { jumping.current = true; stage.current?.scrollIntoView({ behavior: instant ? 'auto' : 'smooth', block: 'start' }); }
  useEffect(() => {
    const node = stage.current; if (!node) return;
    // Reduced motion: no ambient turning, and a scene that can't render has nothing to turn; either way the wheel is the browser's.
    const onWheel = (event: WheelEvent) => {
      if (reduced || !scene.current || event.ctrlKey || scrolls() || (event.target as Element).closest('.book, .panel, .stickers')) return;
      event.preventDefault(); settleFlight();
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      turnTo(target.current + wheelTurn(delta, event.deltaMode, window.innerHeight));
    };
    node.addEventListener('wheel', onWheel, { passive: false });
    return () => node.removeEventListener('wheel', onWheel);
  });
  useEffect(() => {
    const KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);
    // The visitor's own scrolling input, wherever it lands; what scrolls inside the book or a panel stays there.
    const input = (event: Event) => {
      const target = event.target as Element | null;
      if (target?.closest?.('.book, .panel')) return;
      if (event instanceof KeyboardEvent && (!KEYS.has(event.key) || target?.closest?.('input, textarea, select, button, [contenteditable]'))) return;
      if (event.type === 'pointerdown' && target !== document.documentElement) return; // the page's own scrollbar
      lastInput.current = performance.now(); jumping.current = false;
    };
    const kinds = ['wheel', 'touchstart', 'touchmove', 'keydown', 'pointerdown'] as const;
    for (const kind of kinds) window.addEventListener(kind, input, { passive: true, capture: true });
    lastY.current = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY, from = lastY.current, now = performance.now(); lastY.current = y;
      if (reduced || jumping.current || now - lastInput.current > 600 || !scene.current) return;
      lastInput.current = now; // a flick's momentum carries on after the finger lifts: it is still the visitor's scroll
      const box = canvas.current!.getBoundingClientRect(); if (box.bottom <= 0 || box.top >= window.innerHeight) return;
      const by = scrollTurn(from, y, document.documentElement.scrollHeight - window.innerHeight); if (!by) return;
      settleFlight(); turn.current(target.current + by);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { for (const kind of kinds) window.removeEventListener(kind, input, { capture: true }); window.removeEventListener('scroll', onScroll); };
  }, [reduced]);

  function onPointerDown(event: React.PointerEvent<HTMLCanvasElement>) {
    if (event.button !== 0) return;
    settleFlight();
    event.currentTarget.setPointerCapture(event.pointerId);
    cancelAnimationFrame(coasting.current); coasting.current = 0; // a touch catches a coasting pot
    cancelAnimationFrame(easing.current); easing.current = 0; target.current = yaw.current; // and catches a wheel turn
    endTurn();
    press.current = { x: event.clientX, y: event.clientY, from: yaw.current, dragging: false, touch: event.pointerType === 'touch', samples: [] };
  }
  function onPointerMove(event: React.PointerEvent<HTMLCanvasElement>) {
    const start = press.current;
    if (!start) { setHover(scene.current?.pick(event.clientX, event.clientY) ?? null); return; }
    const dx = event.clientX - start.x, dy = event.clientY - start.y;
    if (!start.dragging && Math.hypot(dx, dy) < 6) return; // a press that barely moves is a click
    // A finger moving up or down is scrolling the page (touch-action: pan-y), and that scroll turns the pot already:
    // counting it as a drag too would turn it twice. On touch only the sideways part drags.
    const along = start.touch ? dx : Math.abs(dx) >= Math.abs(dy) ? dx : -dy;
    if (start.touch && !start.dragging && Math.abs(dx) < Math.abs(dy)) return;
    start.dragging = true; setHover(null);
    beginTurn();
    start.samples.push({ t: event.timeStamp, x: along }); if (start.samples.length > 12) start.samples.shift();
    turnTo(start.from + dragTurn(along, event.currentTarget.clientWidth), true);
  }
  function onPointerUp(event: React.PointerEvent<HTMLCanvasElement>) {
    const start = press.current; press.current = null;
    if (start?.dragging) {
      // Let go while moving and the pot keeps turning, slowing to a stop (not under reduced motion).
      // The release itself is the last sample, so a finger held still before lifting throws nothing.
      const dx = event.clientX - start.x, dy = event.clientY - start.y, release = { t: event.timeStamp, x: start.touch ? dx : Math.abs(dx) >= Math.abs(dy) ? dx : -dy };
      let velocity = reduced ? 0 : releaseVelocity([...start.samples, release], event.currentTarget.clientWidth), last = performance.now();
      const glide = (now: number) => {
        const step = coast(velocity, now - last); last = now; velocity = step.velocity;
        yaw.current = target.current = yaw.current + step.turn; scene.current?.setYaw(yaw.current);
        coasting.current = velocity ? requestAnimationFrame(glide) : 0;
        if (!velocity) endTurn();
      };
      if (velocity) coasting.current = requestAnimationFrame(glide);
      else endTurn();
      return;
    }
    if (!start) return;
    const part = scene.current?.pick(event.clientX, event.clientY);
    if (part) onOpen(part, labels.current[part] ?? event.currentTarget);
  }
  function onKeyDown(event: React.KeyboardEvent) {
    const step = keyTurn(event.key); if (step === null) return;
    event.preventDefault(); settleFlight();
    turnTo(step === 'reset' ? Math.round((target.current - homeYaw()) / (Math.PI * 2)) * Math.PI * 2 + homeYaw() : target.current + step);
  }

  const floating = status === 'ready' && !phone;
  return <div ref={stage} id="pot" className="stage" data-status={status}>
    <div className="turntable" onKeyDown={onKeyDown} inert={inert}
      {...(status !== 'failed' && { 'tabIndex': 0, 'role': 'group', 'aria-roledescription': '3D object', 'aria-label': 'Teapot and cup. Left and right arrow keys turn the teapot; Home faces it forward.' })}>
      <canvas ref={canvas} className="scene" aria-hidden onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={() => { press.current = null; endTurn(); }} onPointerLeave={() => { if (!press.current) setHover(null); }}
        data-hover={hover !== null}/>
      {/* A still of the same pot and cup, while the scene loads and wherever it can't run. Decoration: the buttons
          below carry the meaning. */}
      {/* eslint-disable-next-line @next/next/no-img-element -- a small pre-encoded WebP; the optimiser would only add a request hop */}
      {status !== 'ready' && <img className="still" src="/still/teapot.webp" alt="" width={STILL.width} height={STILL.height} decoding="async" fetchPriority="high"/>}
      {status === 'failed' && <p className="stage-note">This device can’t turn the teapot, so its three parts are buttons here.</p>}
    </div>
    {children}
    <ul className="hotspots" data-floating={floating} aria-label="Parts of the teapot" inert={inert}>
      {PARTS.map(({ part, label }) => <li key={part}>
        <span ref={(node) => { pins.current[part] = node; }} className="hotspot-pin" data-active={highlighted === part} aria-hidden/>
        <button ref={(node) => { labels.current[part] = node; }} type="button" className={`hotspot hotspot-${part}`} data-active={highlighted === part}
          onClick={(event) => onOpen(part, event.currentTarget)}
          onPointerEnter={() => setHover(part)} onPointerLeave={() => { if (focused.current !== part) setHover(null); }}
          onFocus={() => { focused.current = part; setHover(part); }} onBlur={() => { focused.current = null; setHover(null); }}>
          {label}{badges[part] && <span className="hotspot-badge">{badges[part]}</span>}
        </button>
      </li>)}
    </ul>
  </div>;
}
