'use client';
import { useEffect, useImperativeHandle, useRef, useState, useSyncExternalStore, type ReactNode, type Ref } from 'react';
import { approach, coast, dragTurn, HOME_YAW, keyTurn, releaseVelocity, scrollTurn, wheelTurn } from '@/lib/rotation';
import { FLIGHT_SLICES, flyMark } from '@/lib/transfer';
import type { Insets, Part, Rect, TeapotScene } from '@/lib/teapot-scene';
import Tear from './Tear';
import type { Mark } from '@/lib/teapot-art';

const reducedQuery = '(prefers-reduced-motion: reduce)';
const subscribeTo = (query: string) => (onChange: () => void) => {
  const media = window.matchMedia(query);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
};
const subscribeReduced = subscribeTo(reducedQuery);
// The set has a bounded frame of its own in the page's grid (globals.css: the scene region's tracks, its height from
// their width and the screen's), with the strip of its three teas right under it. On wide screens a tea panel takes
// the reading region to its left, so the camera's frame changes only with the frame's size and the lid; stacked, an
// open tea panel's sheet claims the bottom of the screen and the set glides above it. The book is a reader over the
// whole screen (Book.tsx): while it is open (`held`) the page behind is inert and nothing here turns the pot or
// follows a scroll, and on closing the scroll baseline starts again from where the page is. Insets are measured on
// the scene itself, so large text or zoom never lets anything overlap.
const sheetHeight = (height: number) => Math.min(25 * 16, 0.55 * height) + 12; // matches .panel when stacked
// Below this much page travel a page counts as fitted: rounding and incidental overflow are not a scroll to follow.
const MIN_TRAVEL = 32;
const range = () => document.documentElement.scrollHeight - window.innerHeight;
const scrolls = () => range() >= MIN_TRAVEL;
// Where the wheel stays the browser's on a fitted page: anything that scrolls or is operated by itself.
const OWN_WHEEL = '.book, .panel, .actions, .masthead, dialog, a, button, input, textarea, select, [contenteditable]';
export const WIDE = '(min-width: 1055px) and (min-height: 560px)'; // the 12-track spread: matches globals.css
export const SHORT = '(orientation: landscape) and (max-height: 559.98px) and (min-width: 633px)'; // a phone on its side
// public/still/room-*.webp, rendered from the running scene by scripts/build-still.mjs (it prints these).
const STILLS = { wide: { width: 1381, height: 1260 }, short: { width: 615, height: 495 }, stacked: { width: 510, height: 706 } };
export type Layout = { sheet: boolean };
// The frame inside the room's canvas, in CSS px.
function frameIn(canvas: HTMLElement, frame: HTMLElement): Rect {
  const c = canvas.getBoundingClientRect(), f = frame.getBoundingClientRect();
  return { left: f.left - c.left, top: f.top - c.top, width: f.width, height: f.height };
}
function insetsFor(scene: HTMLElement, { sheet }: Layout): Insets {
  const box = scene.getBoundingClientRect(), pad = Math.min(24, Math.max(12, 0.032 * box.width)); // LAYOUT-AND-FORM.md: P
  // The frame no longer clips: the room goes on round it. Where only the room is there (the wall above, the margins to
  // the sides) the set may reach past the frame by what globals.css allows (--lift, --reach-left, --reach-right).
  const css = getComputedStyle(scene), px = (name: string) => parseFloat(css.getPropertyValue(name)) || 0;
  const reach = { top: pad - px('--lift'), right: pad - px('--reach-right'), left: pad - px('--reach-left') };
  // Stacked, a sheet covers the bottom of the screen and the stage is scrolled to the top of it: the set keeps to the
  // part of the scene that stays above the sheet. (Measured for where the stage will be, not where it is mid-scroll.)
  if (sheet && !window.matchMedia(WIDE).matches) return { ...reach, bottom: Math.max(pad, box.height - (window.innerHeight - sheetHeight(window.innerHeight))) + pad };
  return { ...reach, bottom: pad };
}
const PARTS: { part: Part; label: string }[] = [
  { part: 'spout', label: 'Tea timer' },
  { part: 'body', label: 'Join the line' },
  { part: 'cup', label: 'Last five' },
];
export const MODEL = '/models/teapot.glb';
// A throwaway context says whether this browser can draw the scene, before anything is downloaded for it. three.js
// renders with WebGL 2 only, so WebGL 1 alone counts as no (layout.tsx's early probe asks the same).
function canRender(): boolean {
  try {
    const probe = document.createElement('canvas'), gl = probe.getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return Boolean(gl);
  } catch { return false; }
}
// The same request GLTFLoader makes (same-origin fetch), so the browser hands it the preloaded response.
function preloadModel() {
  if (document.querySelector(`link[rel="preload"][href="${MODEL}"]`)) return;
  document.head.append(Object.assign(document.createElement('link'), { rel: 'preload', as: 'fetch', href: MODEL, crossOrigin: 'anonymous' }));
}

// What the book asks of the pot. transfer() flies a mark (a transparent canvas of all of it) from where its print was
// seen to its place and says whether there was anything to see: false means the pot is off screen, and the decal
// simply appears there. show() brings the pot into view and turns it, the short way, to face a mark.
export type PotHandle = { transfer(id: string, slot: string, mark: HTMLCanvasElement | null, from?: DOMRect): boolean; show(id: string, slot: string): void };
// active: the tea panel that is open (its part lit, the pot's lid up for the line). children: what opens beside the
// set (the tea panels and the account card). inert rests the set and its parts only; whatever is passed in looks
// after its own. held: a reader is over the page: nothing the visitor does in it turns the pot.
type Props = { ref: Ref<PotHandle>; onOpen: (part: Part, trigger: HTMLElement) => void; active: Part | null; badges: Partial<Record<Part, string>>; marks: Mark[]; inert: boolean; held: boolean; onFlat: (flat: boolean) => void; book?: ReactNode; children?: ReactNode };

export default function TeapotStage({ ref, onOpen, active, badges, marks, inert, held, onFlat, book, children }: Props) {
  const reduced = useSyncExternalStore(subscribeReduced, () => window.matchMedia(reducedQuery).matches, () => false);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  useEffect(() => { onFlat(status === 'failed'); }, [status, onFlat]);
  const [hover, setHover] = useState<Part | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null); // the turntable: the set's frame, and what takes the pointer
  // The scene measures in the canvas (the room layer); pins and the e2e readouts are in the frame's pixels.
  const offset = () => { const c = canvas.current?.getBoundingClientRect(), f = frame.current?.getBoundingClientRect(); return c && f ? { x: f.left - c.left, y: f.top - c.top } : { x: 0, y: 0 }; };
  const fit = useRef(() => { if (canvas.current && frame.current) scene.current?.resize(frameIn(canvas.current, frame.current), insetsFor(frame.current, layout.current)); });
  const labels = useRef<Partial<Record<Part, HTMLButtonElement | null>>>({});
  const pins = useRef<Partial<Record<Part, HTMLSpanElement | null>>>({});
  const scene = useRef<TeapotScene | null>(null);
  const yaw = useRef(0), target = useRef(0), easing = useRef(0), last = useRef(0);
  const press = useRef<{ x: number; y: number; from: number; dragging: boolean; touch: boolean; samples: { t: number; x: number }[] } | null>(null);
  const coasting = useRef(0);
  const turnTicket = useRef(0);
  const focused = useRef<Part | null>(null);
  const layout = useRef<Layout>({ sheet: false });

  // Each part's pin sits on the part itself and shows while its button is hovered, focused or open, so the button
  // and the clay are seen to be one thing. Placed once the scene is still: after a turn ends, and after the lid and
  // the framing finish gliding. A pin whose part is behind the pot dims.
  const placePins = useRef(() => {
    const found = scene.current?.anchors(); if (!found) return;
    const at = offset();
    for (const { part } of PARTS) {
      const pin = pins.current[part], { x, y, hidden } = found.parts[part]; if (!pin) continue;
      pin.style.transform = `translate(${Math.round(x - at.x)}px, ${Math.round(y - at.y)}px)`;
      pin.dataset.hidden = String(hidden);
    }
  });

  useEffect(() => {
    let cancelled = false, drawn = false, observer: ResizeObserver | undefined;
    const node = canvas.current!;
    const lost = (event: Event) => { event.preventDefault(); settleFlight(); setStatus('failed'); };
    node.addEventListener('webglcontextlost', lost);
    // Only a browser that can draw WebGL pays for three.js and the model: the rest keep the still and the buttons
    // and fetch neither. The model's request starts with the scene's code, not after it.
    if (!canRender()) { Promise.resolve().then(() => { if (!cancelled) setStatus('failed'); }); return () => { cancelled = true; node.removeEventListener('webglcontextlost', lost); }; }
    performance.mark('tea:capable');
    preloadModel();
    import('@/lib/teapot-scene').then(({ createTeapotScene }) => { performance.mark('tea:imported'); return createTeapotScene(node, (settled) => {
      // The still gives way only once the scene has drawn a frame of its own (tea:first-render, then tea:ready).
      if (scene.current && !drawn) { drawn = true; setStatus('ready'); performance.mark('tea:ready'); performance.measure('tea:startup', 'tea:capable', 'tea:ready'); }
      stage.current?.setAttribute('data-yaw', yaw.current.toFixed(4)); // the turn as drawn, for the e2e checks
      if (!settled) { stage.current?.setAttribute('data-moving', 'true'); return; }
      stage.current?.removeAttribute('data-moving');
      if (scene.current) stage.current?.setAttribute('data-gpu', scene.current.resources()); // e2e/book.spec.ts watches it for leaks
      // The set's size and outline on screen (the pot's width; the pot and cup together, in the canvas's pixels), for the e2e checks.
      const found = scene.current?.anchors(), at = offset();
      if (found) {
        const { pot, cup } = found, set = [Math.min(pot.left, cup.left) - at.x, Math.min(pot.top, cup.top) - at.y, Math.max(pot.right, cup.right) - at.x, Math.max(pot.bottom, cup.bottom) - at.y];
        stage.current?.setAttribute('data-pot', String(Math.round(pot.right - pot.left)));
        stage.current?.setAttribute('data-set', set.map(Math.round).join(' '));
        stage.current?.setAttribute('data-cup-gap', String(Math.round(found.gap))); // the floor between the pot's body and the cup
        stage.current?.setAttribute('data-cup-ratio', found.ratio.toFixed(3)); // the cup's apparent diameter over the pot's belly
        // Projected sizes in CSS px: the belly's and the cup's widest circles, and the whole pot with its spout (w×h).
        stage.current?.setAttribute('data-belly', String(Math.round(found.belly)));
        stage.current?.setAttribute('data-cup', String(Math.round(found.cupAcross)));
        stage.current?.setAttribute('data-full', `${Math.round(found.full.right - found.full.left)}x${Math.round(found.full.bottom - found.full.top)}`);
        // The camera, for matching the room's Blender previews (design/tea-editorial/tea-room/README.md).
        const cam = scene.current!.camera(), f = cam.frame;
        stage.current?.setAttribute('data-camera', [...cam.position.map((v) => v.toFixed(3)), f.left, f.top, f.width, f.height, ...cam.canvas].map(String).join(' '));
      }
      if (!stage.current?.hasAttribute('data-turning')) placePins.current();
    }); }).then((created) => {
      if (cancelled) { created.dispose(); return; }
      scene.current = created; yaw.current = target.current = HOME_YAW; created.setYaw(yaw.current);
      created.setReducedMotion(window.matchMedia(reducedQuery).matches);
      observer = new ResizeObserver(() => { settleFlight(); fit.current(); }); observer.observe(node); if (frame.current) observer.observe(frame.current);
      document.fonts?.ready.then(() => { if (!cancelled) fit.current(); }); // the corner type's size settles once its fonts load
    }).catch((error) => { console.error('The 3D teapot could not load.', error); if (!cancelled) setStatus('failed'); });
    return () => { cancelled = true; settleFlight(); observer?.disconnect(); node.removeEventListener('webglcontextlost', lost); cancelAnimationFrame(easing.current); cancelAnimationFrame(coasting.current); scene.current?.dispose(); scene.current = null; };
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
    transfer(id, slot, mark, origin) {
      settleFlight();
      const found = scene.current; if (!found || status !== 'ready') return false;
      turnToFace(slot); // the mark flies to where its place will be once the pot has turned to it
      const to = found.slotOnScreen(slot, target.current, FLIGHT_SLICES), middle = to[FLIGHT_SLICES / 2], from = origin ?? mark?.getBoundingClientRect();
      const onScreen = (y: number) => y > 0 && y < window.innerHeight;
      const visible = onScreen(middle.top) && onScreen(middle.bottom);
      if (reduced) return visible;
      if (!visible || !mark || !from?.width || !onScreen(from.top + from.height / 2)) { found.holdArt(id); found.revealArt(id, true); return visible; }
      found.holdArt(id);
      flight.current = { id, seen: false, stop: flyMark(mark, from, to, (complete) => {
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
    fit.current();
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
  // The pins step aside while it turns and come back on their parts once it stops.
  const beginTurn = () => { if (!reduced) { turnTicket.current++; stage.current?.setAttribute('data-turning', 'true'); } };
  const endTurn = () => {
    const ticket = turnTicket.current;
    requestAnimationFrame(() => {
      if (ticket !== turnTicket.current) return;
      placePins.current();
      stage.current?.removeAttribute('data-turning');
    });
  };
  // The first turn the visitor makes, timed on its own (tea:input), apart from the scene's own startup.
  // It also retires the turning cue: once the visitor has turned it, they know.
  const firstInput = () => { if (!performance.getEntriesByName('tea:input').length) { performance.mark('tea:input'); stage.current?.setAttribute('data-turned', ''); } };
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

  // Scrolling turns the pot, one way down and back the other way up, by one owner per gesture. Where the page fits the
  // screen, the wheel or trackpad anywhere over the spread's ordinary content (the definition, the set, the quiet page
  // around them) turns it and the page stays put; controls, the book, the panels and editing keep the wheel. Where the
  // page really scrolls (a phone, a short window, large text, a touch screen's short run of travel), it scrolls
  // natively and the distance it actually moves turns the pot while the pot is on screen: so touch, keys and the
  // scrollbar turn it too. A few pixels of rounding or incidental overflow are not travel: that page counts as fitted.
  // Only scrolling the visitor does counts; a jump to the pot, focus finding its place, or a book or sheet scrolling
  // inside itself never turns it. Pinch and ctrl-wheel stay the browser's zoom. Reduced motion leaves scrolling as
  // scrolling; drag and the keys still turn it.
  const lastInput = useRef(-Infinity), jumping = useRef(false), lastY = useRef(0), holding = useRef(held);
  // While a reader is open the page under it never scrolls the pot round; once it closes, scrolling counts again from
  // wherever the page is, as if the visitor had just arrived there.
  useEffect(() => {
    holding.current = held;
    if (!held) { lastY.current = window.scrollY; lastInput.current = -Infinity; jumping.current = false; }
  }, [held]);
  const turn = useRef(turnTo); useEffect(() => { turn.current = turnTo; });
  const firstInputRef = useRef(firstInput); // the scroll listener stays put; the turn it calls is this render's
  function jumpTo(instant: boolean) { jumping.current = true; stage.current?.scrollIntoView({ behavior: instant ? 'auto' : 'smooth', block: 'start' }); }
  useEffect(() => {
    const spread = stage.current?.closest('main'); if (!spread) return;
    // Reduced motion: no ambient turning, and a scene that can't render has nothing to turn; either way the wheel is the browser's.
    const onWheel = (event: WheelEvent) => {
      if (holding.current || reduced || !scene.current || !event.cancelable || event.ctrlKey || event.buttons || scrolls()) return;
      const over = event.target as Element, onScene = Boolean(over.closest?.('.turntable'));
      if (over.closest?.(OWN_WHEEL) || getSelection()?.isCollapsed === false) return;
      const sideways = Math.abs(event.deltaX) > Math.abs(event.deltaY);
      if (sideways && !onScene) return; // a sideways swipe over the page is the browser's (history, scrolling); over the set it turns it
      const box = frame.current!.getBoundingClientRect(); if (!box.width || box.bottom <= 0 || box.top >= window.innerHeight) return;
      event.preventDefault(); settleFlight(); firstInput();
      turnTo(target.current + wheelTurn(sideways ? event.deltaX : event.deltaY, event.deltaMode, window.innerHeight));
    };
    spread.addEventListener('wheel', onWheel, { passive: false });
    return () => spread.removeEventListener('wheel', onWheel);
  });
  useEffect(() => {
    const KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' ']);
    // The visitor's own scrolling input, wherever it lands; what scrolls inside the book or a panel stays there.
    const input = (event: Event) => {
      const target = event.target as Element | null;
      if (holding.current || target?.closest?.('.book, .panel')) return;
      if (event instanceof KeyboardEvent && (!KEYS.has(event.key) || target?.closest?.('input, textarea, select, button, [contenteditable]'))) return;
      if (event.type === 'pointerdown' && target !== document.documentElement) return; // the page's own scrollbar
      lastInput.current = performance.now(); jumping.current = false;
    };
    const kinds = ['wheel', 'touchstart', 'touchmove', 'keydown', 'pointerdown'] as const;
    for (const kind of kinds) window.addEventListener(kind, input, { passive: true, capture: true });
    lastY.current = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY, from = lastY.current, now = performance.now(); lastY.current = y;
      if (holding.current || reduced || jumping.current || now - lastInput.current > 600 || !scene.current || range() < MIN_TRAVEL) return;
      lastInput.current = now; // a flick's momentum carries on after the finger lifts: it is still the visitor's scroll
      const box = frame.current!.getBoundingClientRect(); if (box.bottom <= 0 || box.top >= window.innerHeight) return;
      const by = scrollTurn(from, y, document.documentElement.scrollHeight - window.innerHeight); if (!by) return;
      settleFlight(); firstInputRef.current(); turn.current(target.current + by);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { for (const kind of kinds) window.removeEventListener(kind, input, { capture: true }); window.removeEventListener('scroll', onScroll); };
  }, [reduced]);

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || status !== 'ready') return;
    settleFlight();
    event.currentTarget.setPointerCapture(event.pointerId);
    cancelAnimationFrame(coasting.current); coasting.current = 0; // a touch catches a coasting pot
    cancelAnimationFrame(easing.current); easing.current = 0; target.current = yaw.current; // and catches a wheel turn
    endTurn();
    press.current = { x: event.clientX, y: event.clientY, from: yaw.current, dragging: false, touch: event.pointerType === 'touch', samples: [] };
  }
  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const start = press.current;
    if (!start) { setHover(scene.current?.pick(event.clientX, event.clientY) ?? null); return; }
    const dx = event.clientX - start.x, dy = event.clientY - start.y;
    if (!start.dragging && Math.hypot(dx, dy) < 6) return; // a press that barely moves is a click
    // A finger moving up or down is scrolling the page (touch-action: pan-y), and that scroll turns the pot already:
    // counting it as a drag too would turn it twice. On touch only the sideways part drags.
    const along = start.touch ? dx : Math.abs(dx) >= Math.abs(dy) ? dx : -dy;
    if (start.touch && !start.dragging && Math.abs(dx) < Math.abs(dy)) return;
    if (!start.dragging) firstInput();
    start.dragging = true; setHover(null);
    beginTurn();
    start.samples.push({ t: event.timeStamp, x: along }); if (start.samples.length > 12) start.samples.shift();
    turnTo(start.from + dragTurn(along, event.currentTarget.clientWidth), true);
  }
  function onPointerUp(event: React.PointerEvent<HTMLDivElement>) {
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
    event.preventDefault(); settleFlight(); firstInput();
    turnTo(step === 'reset' ? Math.round((target.current - HOME_YAW) / (Math.PI * 2)) * Math.PI * 2 + HOME_YAW : target.current + step);
  }

  return <div ref={stage} id="pot" className="stage" data-status={status}>
    {/* A fixed room image behind the set. The transparent canvas and still share the same room and torn edge. */}
    <div className="room" aria-hidden>
      <canvas ref={canvas} className="scene"/>
      {/* The set as a still, while the scene loads and wherever it can't run, one per layout
          (scripts/build-still.mjs), set so its frame lands on the turntable's. */}
      {status !== 'ready' && <picture className="still-frame">
        <source media={WIDE} srcSet="/still/room-wide.webp" width={STILLS.wide.width} height={STILLS.wide.height}/>
        <source media={SHORT} srcSet="/still/room-short.webp" width={STILLS.short.width} height={STILLS.short.height}/>
        <img className="still" src="/still/room-stacked.webp" alt="" width={STILLS.stacked.width} height={STILLS.stacked.height} decoding="async" fetchPriority="high"/>
      </picture>}
      <Tear kind="across"/>
      {/* Stacked, the room ends a little under the actions and the page's paper takes up again: a second, shallower
          tear (the same edge turned round), so no empty field of floor runs on below the set. */}
      <div className="tear-foot"><Tear kind="across"/></div>
    </div>
    <div ref={frame} className="turntable" onKeyDown={onKeyDown} inert={inert} data-hover={hover !== null}
      onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={() => { press.current = null; endTurn(); }} onPointerLeave={() => { if (!press.current) setHover(null); }}
      {...(status !== 'failed' && { 'tabIndex': 0, 'role': 'group', 'aria-roledescription': '3D object', 'aria-label': 'Teapot and cup. Left and right arrow keys turn the teapot; Home faces it forward.' })}>
      {/* The torn edge beside the set, in three pieces that meet: over the frame, beside it and its actions, under them. */}
      <div className="tear-upright" aria-hidden><Tear kind="top"/><Tear kind="middle"/><Tear kind="bottom"/></div>
      {status === 'ready' && PARTS.map(({ part }) => <span key={part} ref={(node) => { pins.current[part] = node; }} className="hotspot-pin" data-active={highlighted === part} aria-hidden/>)}
    </div>
    {/* In flow under the still, never over it: the cup stays whole at any size or text scale. */}
    {status === 'failed' && <p className="stage-note">This device can’t turn the teapot, so its three parts are buttons here.</p>}
    {/* The strip: one line of type on a warm-white band under the set, at every size, whatever the scene is doing: the
        three teas and the way into the book, each with its live state beside it (a place kept for the longest, so nothing shifts), and, until
        the first turn, one quiet line saying how to turn the set with this device's input. The part a label names
        lights on the clay as the label is pointed at or focused; pointing at a part underlines its label. */}
    <div className="actions">
      <ul className="hotspots" aria-label="The tea table" inert={inert}>
        {PARTS.map(({ part, label }) => <li key={part}>
          <button ref={(node) => { labels.current[part] = node; }} type="button" className={`hotspot hotspot-${part}`} data-active={highlighted === part}
            onClick={(event) => onOpen(part, event.currentTarget)}
            onPointerEnter={() => setHover(part)} onPointerLeave={() => { if (focused.current !== part) setHover(null); }}
            onFocus={() => { focused.current = part; setHover(part); }} onBlur={() => { focused.current = null; setHover(null); }}>
            <span className="hotspot-label">{label}</span>{part !== 'cup' && <>{' '}<span className="hotspot-state">{badges[part] && <span className="hotspot-badge">{badges[part]}</span>}</span></>}
          </button>
        </li>)}
        {book && <li>{book}</li>}
      </ul>
      <p className="turn-cue" aria-hidden><span className="cue-fine">Scroll or drag to turn</span><span className="cue-touch">Swipe or drag to turn</span><span className="cue-keys">Drag, or use the arrow keys, to turn</span></p>
    </div>
    {children}
  </div>;
}
