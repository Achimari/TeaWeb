'use client';
import { useEffect, useImperativeHandle, useRef, useState, useSyncExternalStore, type Ref } from 'react';
import { approach, coast, dragTurn, keyTurn, releaseVelocity, wheelTurn } from '@/lib/rotation';
import { placeCallout, type Rect } from '@/lib/callouts';
import { FLIGHT_SLICES, flyMark } from '@/lib/transfer';
import type { Insets, Part, TeapotScene } from '@/lib/teapot-scene';
import type { Mark } from '@/lib/teapot-art';

const reducedQuery = '(prefers-reduced-motion: reduce)';
function subscribeReduced(onChange: () => void) {
  const media = window.matchMedia(reducedQuery);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}
// Room the wall label, the bar and anything open beside the set keep clear of the object, measured from what is
// rendered so large text or zoom never lets them overlap. Wide, the set has one region of one width whether or not
// the book (or a tea panel in its place) is open beside it: centred on the floor while nothing is, to the left of
// whatever is, so opening the book only slides the set and never changes its size. Narrow, the set has a screen of
// its own, and an open sheet claims the lower part, so the set glides into the space that is left.
const CAPTION_ROOM = 44; // above the lid, for its caption
const sheetHeight = (height: number) => Math.min(25 * 16, 0.55 * height) + 12; // matches .panel when stacked
export const WIDE = '(min-width: 1100px)'; // matches the same query in globals.css
// What opens beside the set, and the floor's edge beside it: --side and --edge in globals.css.
function sideRoom(width: number) {
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  return Math.min(Math.max(22.5 * rem, 0.33 * width), 30 * rem, 0.4 * width) + Math.min(Math.max(rem, 0.024 * width), 2 * rem);
}
export type Layout = { sheet: boolean; side: boolean };
function insetsFor(stage: HTMLElement, { sheet, side }: Layout): Insets {
  const box = stage.getBoundingClientRect(), wide = window.matchMedia(WIDE).matches;
  let left = 20, right = 20;
  if (wide) {
    const beside = [...document.querySelectorAll('.book:not([data-closed]), .panel:not([aria-modal="true"])')].map((n) => box.right - n.getBoundingClientRect().left).filter((w) => w > 0 && w < box.width);
    const reserve = Math.max(sideRoom(box.width), ...beside) + 24, margin = 40;
    if (side) { left = margin; right = reserve; } else left = right = (margin + reserve) / 2;
  }
  const say = (selector: string) => [...document.querySelectorAll(selector)].map((n) => n.getBoundingClientRect()).filter((r) => r.width > 0 && r.right > box.left + left && r.left < box.right - right);
  const top = Math.max(box.top, ...say('.band-top :is(.say, .book-open), .topbar').map((r) => r.bottom).filter((y) => y < box.top + box.height / 2)) - box.top; // tilts included
  // Stacked, a sheet covers the bottom of the screen and the stage is scrolled to the top of it: the set keeps to the
  // part of the stage that stays above the sheet. (Measured for where the stage will be, not where it is mid-scroll.)
  if (sheet && !wide) return { top: top + 8, right: 16, bottom: Math.max(16, box.height - (window.innerHeight - sheetHeight(window.innerHeight))) + 16, left: 16 };
  const bottom = box.bottom - Math.min(box.bottom, ...say('.band-bottom .say').map((r) => r.top));
  return { top: top + CAPTION_ROOM, right, bottom: bottom + 12, left };
}
const PARTS: { part: Part; label: string }[] = [
  { part: 'spout', label: 'Tea timer' },
  { part: 'body', label: 'Join the line' },
  { part: 'cup', label: 'The first five' },
];
// The resting view: on wide screens a near-profile with the spout to the right; on phones the spout turns toward
// the viewer, which makes the pot narrower and so larger in a narrow frame.
const homeYaw = () => (window.innerWidth < 700 ? -0.45 : 0.3);

// What the book asks of the pot. transfer() flies a just-saved mark from its preview to its place and says whether
// there was anything to see: false means the pot is off screen (a phone), and the decal simply appears there.
export type PotHandle = { transfer(id: string, slot: string, preview: HTMLCanvasElement | null): boolean; show(id: string, slot: string): void };
// active: the tea panel that is open (its part lit, the pot's lid up for the line); side: anything open beside the set.
type Props = { ref: Ref<PotHandle>; onOpen: (part: Part, trigger: HTMLElement) => void; active: Part | null; side: boolean; badges: Partial<Record<Part, string>>; marks: Mark[]; inert: boolean; onFlat: (flat: boolean) => void };

export default function TeapotStage({ ref, onOpen, active, side, badges, marks, inert, onFlat }: Props) {
  const reduced = useSyncExternalStore(subscribeReduced, () => window.matchMedia(reducedQuery).matches, () => false);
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
  const press = useRef<{ x: number; y: number; from: number; dragging: boolean; samples: { t: number; x: number }[] } | null>(null);
  const coasting = useRef(0);
  const turnTicket = useRef(0);
  const focused = useRef<Part | null>(null);
  const layout = useRef<Layout>({ sheet: false, side: false });

  // Callouts are placed once the scene is still: after a turn ends, and after the lid and the framing finish
  // gliding when a panel opens or closes. Each sits within a short hairline of its part (src/lib/callouts.ts), on
  // screen and as clear as it can be of the pot, the cup, the spout, the artwork's type, an open panel and the
  // other callouts, the open book and any panel beside the set. The layout is a pure function of what is on screen, with no memory of earlier placements,
  // so the same pot, angle and viewport always give the same callouts. A callout whose part is behind the pot dims.
  const placeLabels = useRef(() => {
    const found = scene.current?.anchors(); if (!found) return;
    const { parts, pot, cup } = found, placed: Rect[] = [], origin = stage.current!.getBoundingClientRect();
    const grow = (b: Rect, by: number): Rect => ({ left: b.left - by, top: b.top - by, right: b.right + by, bottom: b.bottom + by });
    const around = [...document.querySelectorAll('.say, .book-open, .topbar, .book:not([data-closed]):not([aria-modal="true"]), .panel:not([aria-modal="true"])')].map((node) => node.getBoundingClientRect()).filter((r) => r.width > 0).map((r) => {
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
    import('@/lib/teapot-scene').then(({ createTeapotScene }) => createTeapotScene(node, (settled) => {
      if (!settled) { stage.current?.setAttribute('data-moving', 'true'); return; }
      stage.current?.removeAttribute('data-moving');
      if (scene.current) stage.current?.setAttribute('data-gpu', scene.current.resources()); // e2e/book.spec.ts watches it for leaks
      const pot = scene.current?.anchors()?.pot; if (pot) stage.current?.setAttribute('data-pot', String(Math.round(pot.right - pot.left))); // the set's size on screen, for the e2e checks
      if (!stage.current?.hasAttribute('data-turning')) placeLabels.current();
    })).then((created) => {
      if (cancelled) { created.dispose(); return; }
      scene.current = created; yaw.current = target.current = homeYaw(); created.setYaw(yaw.current);
      created.setReducedMotion(window.matchMedia(reducedQuery).matches);
      observer = new ResizeObserver(() => { settleFlight(); created.resize(insetsFor(stage.current!, layout.current)); }); observer.observe(node);
      words = new ResizeObserver(() => placeLabels.current()); for (const { part } of PARTS) words.observe(labels.current[part]!); // the visitor's text size, or a font, changed the callouts
      document.fonts?.ready.then(() => { if (!cancelled) created.resize(insetsFor(stage.current!, layout.current)); }); // the corner type's size settles once its fonts load
      setStatus('ready');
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
      stage.current?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      if (!scene.current) return;
      turnToFace(slot);
      if (!reduced) { scene.current.holdArt(id); scene.current.revealArt(id, true); }
    },
  }));

  const highlighted = hover ?? active;
  // Opening the pot lifts its lid as the panel appears; closing sets it back along the same path. Anything opening
  // beside the set slides it over: a mark in the air lands at once rather than fly to where its place was.
  useEffect(() => {
    layout.current = { sheet: active !== null, side };
    settleFlight();
    scene.current?.setLidOpen(active === 'body'); // first, so the framing is chosen for where the lid is going
    if (stage.current) scene.current?.resize(insetsFor(stage.current, layout.current));
    // Stacked under the book, the pot has its own screen: bring it all into view beside the sheet that opened.
    if (active && !window.matchMedia(WIDE).matches) stage.current?.scrollIntoView({ behavior: window.matchMedia(reducedQuery).matches ? 'auto' : 'smooth', block: 'start' });
  }, [active, side, status]);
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

  // The wheel turns the teapot instead of the page, unless large text has made the page itself scroll.
  useEffect(() => {
    const node = stage.current; if (!node) return;
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || document.documentElement.scrollHeight > window.innerHeight + 1) return;
      event.preventDefault(); settleFlight();
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      turnTo(target.current + wheelTurn(delta, event.deltaMode, window.innerHeight));
    };
    node.addEventListener('wheel', onWheel, { passive: false });
    return () => node.removeEventListener('wheel', onWheel);
  });

  function onPointerDown(event: React.PointerEvent<HTMLCanvasElement>) {
    if (event.button !== 0) return;
    settleFlight();
    event.currentTarget.setPointerCapture(event.pointerId);
    cancelAnimationFrame(coasting.current); coasting.current = 0; // a touch catches a coasting pot
    cancelAnimationFrame(easing.current); easing.current = 0; target.current = yaw.current; // and catches a wheel turn
    endTurn();
    press.current = { x: event.clientX, y: event.clientY, from: yaw.current, dragging: false, samples: [] };
  }
  function onPointerMove(event: React.PointerEvent<HTMLCanvasElement>) {
    const start = press.current;
    if (!start) { setHover(scene.current?.pick(event.clientX, event.clientY) ?? null); return; }
    const dx = event.clientX - start.x, dy = event.clientY - start.y;
    if (!start.dragging && Math.hypot(dx, dy) < 6) return; // a press that barely moves is a click
    start.dragging = true; setHover(null);
    beginTurn();
    const along = Math.abs(dx) >= Math.abs(dy) ? dx : -dy;
    start.samples.push({ t: event.timeStamp, x: along }); if (start.samples.length > 12) start.samples.shift();
    turnTo(start.from + dragTurn(along, event.currentTarget.clientWidth), true);
  }
  function onPointerUp(event: React.PointerEvent<HTMLCanvasElement>) {
    const start = press.current; press.current = null;
    if (start?.dragging) {
      // Let go while moving and the pot keeps turning, slowing to a stop (not under reduced motion).
      // The release itself is the last sample, so a finger held still before lifting throws nothing.
      const dx = event.clientX - start.x, dy = event.clientY - start.y, release = { t: event.timeStamp, x: Math.abs(dx) >= Math.abs(dy) ? dx : -dy };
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

  return <div ref={stage} id="pot" className="stage" data-status={status} inert={inert}>
    <div className="turntable" onKeyDown={onKeyDown}
      {...(status !== 'failed' && { 'tabIndex': 0, 'role': 'group', 'aria-roledescription': '3D object', 'aria-label': 'Teapot and cup. Left and right arrow keys turn the teapot; Home faces it forward.' })}>
      <canvas ref={canvas} className="scene" aria-hidden onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={() => { press.current = null; endTurn(); }} onPointerLeave={() => { if (!press.current) setHover(null); }}
        data-hover={hover !== null}/>
    </div>
    {/* A still of the same pot and cup, while the scene loads and wherever it can't run. Decoration: the buttons below
        carry the meaning. */}
    {/* eslint-disable-next-line @next/next/no-img-element -- a 15 kB pre-encoded WebP; the optimiser would only add a request hop */}
    {status !== 'ready' && <img className="still" src="/still/teapot.webp" alt="" width={709} height={437} decoding="async" fetchPriority="high"/>}
    <ul className="hotspots" data-floating={status === 'ready'} aria-label="Parts of the teapot">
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
    {status === 'failed' && <p className="stage-note">This device can’t turn the teapot, so its three parts are buttons here.</p>}
  </div>;
}
