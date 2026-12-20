'use client';
// The freehand pen: mouse, finger or stylus on a sheet of cobalt glaze. While a stroke is being drawn it lives in
// plain mutable arrays and goes straight to the canvas, a batch per animation frame; React hears about it once, at
// the end of the stroke. A tap is a dot.
import { useEffect, useRef, useState } from 'react';
import { Eraser, LoaderCircle, Undo2 } from 'lucide-react';
import { ART_ASPECT, INKS, LIMITS, MIDNIGHT, NIBS, ORDINARY_PRESSURE, artSchema, titleSchema, type Art, type Stroke } from '@/lib/graffiti';
import { drawStroke } from '@/lib/graffiti-paint';

const KEY = 'tea-graffiti-draft';
// key names this exact drawing for the server, so a retried publish can't make two. Any edit needs a new one.
export type Draft = { strokes: Stroke[]; past: Stroke[][]; title: string; key: string | null };
export const EMPTY_DRAFT: Draft = { strokes: [], past: [], title: '', key: null };
// The draft is kept on this device until it is published, so a reload or a closed tab doesn't lose it.
export function loadDraft(): Draft {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null'), art = artSchema.safeParse({ v: 1, strokes: saved?.strokes });
    const strokes = art.success ? art.data.strokes : [];
    return { ...EMPTY_DRAFT, strokes, past: strokes.map((_, i) => strokes.slice(0, i)), /* Undo takes a saved drawing back stroke by stroke */ title: typeof saved?.title === 'string' ? saved.title.slice(0, LIMITS.title) : '', key: typeof saved?.key === 'string' ? saved.key : null };
  } catch { return EMPTY_DRAFT; }
}
// Whether the draft is safe on this device: false when the browser won't store it (private modes, full storage).
export function saveDraft({ strokes, title, key }: Draft): boolean {
  try { if (strokes.length || title) localStorage.setItem(KEY, JSON.stringify({ strokes, title, key })); else localStorage.removeItem(KEY); return true; } catch { return false; }
}

type Props = { draft: Draft; onChange: (draft: Draft) => void; onPublish: (drawing: { title: string; art: Art }, from: HTMLElement) => void; busy: boolean; problem: string; stored: boolean };

export default function DrawPad({ draft, onChange, onPublish, busy, problem, stored }: Props) {
  const [ink, setInk] = useState(0), [nib, setNib] = useState(1), [note, setNote] = useState('');
  const canvas = useRef<HTMLCanvasElement>(null), active = useRef<{ id: number; stroke: Stroke; drawn: number; box: DOMRect; room: number } | null>(null), frame = useRef(0);
  const { strokes } = draft, used = strokes.reduce((sum, s) => sum + s.points.length / 3, 0);

  // A stroke as the pen's sheet shows it: Midnight gets a pale outline here, and only here, so it can be seen.
  const show = (ctx: CanvasRenderingContext2D, stroke: Stroke, { width, height }: HTMLCanvasElement, from = 0) => {
    drawStroke(ctx, stroke, width, height, from);
    if (stroke.ink === MIDNIGHT) drawStroke(ctx, stroke, width, height, from, Math.max(width / 160, 3)); // at least 3 device px, so a small sheet still shows it
  };
  const paint = useRef(() => {});
  useEffect(() => {
    paint.current = () => {
      const node = canvas.current; if (!node) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 2), width = Math.round(node.clientWidth * ratio);
      if (!width) return;
      if (node.width !== width) { node.width = width; node.height = Math.round(width / ART_ASPECT); }
      const ctx = node.getContext('2d')!; ctx.clearRect(0, 0, node.width, node.height);
      for (const stroke of strokes) show(ctx, stroke, node);
      if (active.current) active.current.drawn = 0;
    };
    paint.current();
  }, [strokes]);
  useEffect(() => {
    const observer = new ResizeObserver(() => paint.current()); observer.observe(canvas.current!);
    return () => { observer.disconnect(); cancelAnimationFrame(frame.current); };
  }, []);

  const edit = (next: Stroke[]) => onChange({ ...draft, strokes: next, past: [...draft.past, strokes].slice(-LIMITS.strokes), key: null });
  const flush = () => {
    frame.current = 0;
    const now = active.current, node = canvas.current; if (!now || !node) return;
    show(node.getContext('2d')!, now.stroke, node, now.drawn);
    now.drawn = now.stroke.points.length / 3;
  };
  // Adds one sample, and reports whether the drawing still has room for more.
  const add = (event: PointerEvent | React.PointerEvent) => {
    const now = active.current!, { points } = now.stroke, at = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 1e4) / 1e4;
    const x = at((event.clientX - now.box.left) / now.box.width), y = at((event.clientY - now.box.top) / now.box.height);
    if (points.length && Math.hypot(x - points.at(-3)!, y - points.at(-2)!) < 0.002) return;
    // Only a pen's pressure means anything; mice and most fingers report a constant, or nothing.
    if (points.length / 3 < now.room) points.push(x, y, event.pointerType === 'pen' && event.pressure > 0 ? at(event.pressure) : ORDINARY_PRESSURE);
  };
  const finish = (keep: boolean) => {
    const now = active.current; if (!now) return;
    cancelAnimationFrame(frame.current); frame.current = 0; active.current = null;
    if (keep) edit([...strokes, now.stroke]); else paint.current();
  };
  function down(event: React.PointerEvent<HTMLCanvasElement>) {
    if (active.current || event.button !== 0 || busy) return; // one pen at a time: a second finger or a resting palm is ignored
    if (strokes.length >= LIMITS.strokes || used >= LIMITS.points) { setNote('The sheet is full of ink. Undo a stroke to add more.'); return; }
    event.preventDefault(); setNote('');
    event.currentTarget.setPointerCapture(event.pointerId);
    active.current = { id: event.pointerId, stroke: { ink, nib, points: [] }, drawn: 0, box: event.currentTarget.getBoundingClientRect(), room: LIMITS.points - used };
    add(event); flush();
  }
  function move(event: React.PointerEvent<HTMLCanvasElement>) {
    if (active.current?.id !== event.pointerId) return;
    const samples = event.nativeEvent.getCoalescedEvents?.() ?? [];
    for (const sample of samples.length ? samples : [event]) add(sample);
    frame.current ||= requestAnimationFrame(flush);
  }
  const mine = (event: React.PointerEvent) => active.current?.id === event.pointerId;

  function publish(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = titleSchema.safeParse(draft.title);
    if (!strokes.length) { setNote('Draw something first.'); return; }
    if (!title.success) { setNote(title.error.issues[0].message); event.currentTarget.querySelector<HTMLInputElement>('#drawing-title')?.focus(); return; }
    setNote('');
    onPublish({ title: title.data, art: { v: 1, strokes } }, event.currentTarget.querySelector<HTMLElement>('[type=submit]')!);
  }

  // The sheet, then everything the pen needs right under it (on phones too), then the words, then publishing.
  return <form className="pad" onSubmit={publish} noValidate aria-label="Draw a mark">
    <div className="pad-sheet">
      <canvas ref={canvas} className="glaze" role="img" aria-label={`Your drawing, ${strokes.length} ${strokes.length === 1 ? 'stroke' : 'strokes'}`} aria-describedby="pad-help"
        onPointerDown={down} onPointerMove={move} onPointerUp={(e) => { if (mine(e)) { add(e); finish(true); } }}
        onPointerCancel={(e) => { if (mine(e)) finish(false); }} onLostPointerCapture={(e) => { if (mine(e)) finish(true); }}/>
      {!strokes.length && <p className="pad-empty" aria-hidden>Draw here</p>}
    </div>
    <div className="pad-tools">
      <div className="pad-pens">
        <fieldset className="swatches"><legend>Ink</legend>
          {INKS.map(({ name, hex }, i) => <label key={name} title={name}><input type="radio" name="ink" checked={ink === i} onChange={() => setInk(i)}/><span className="dab" style={{ background: hex }}/><span className="sr-only">{name}</span></label>)}
        </fieldset>
        <fieldset className="swatches"><legend>Line</legend>
          {NIBS.map(({ name }, i) => <label key={name} title={name}><input type="radio" name="nib" checked={nib === i} onChange={() => setNib(i)}/><span className="dab dab-nib"><span style={{ width: `${[0.2, 0.45, 0.95][i]}rem`, height: `${[0.2, 0.45, 0.95][i]}rem` }}/></span><span className="sr-only">{name}</span></label>)}
        </fieldset>
      </div>
      <p className="tool-now" aria-hidden>{INKS[ink].name} · {NIBS[nib].name}</p>
      <div className="actions">
        <button type="button" className="button quiet" disabled={!draft.past.length || busy} onClick={() => onChange({ ...draft, strokes: draft.past.at(-1)!, past: draft.past.slice(0, -1), key: null })}><Undo2 size={18} aria-hidden/>Undo</button>
        <button type="button" className="button quiet" disabled={!strokes.length || busy} onClick={() => edit([])}><Eraser size={18} aria-hidden/>Clear</button>
      </div>
    </div>
    <p id="pad-help" className="note pad-help">Mouse, finger or pen. A pen draws thinner or fatter as you press.{(ink === MIDNIGHT || strokes.some((s) => s.ink === MIDNIGHT)) && ' Midnight has a pale outline here so you can see it; the outline isn’t published.'} {stored ? 'Your drawing stays on this device until you publish it.' : 'This browser isn’t keeping your drawing, so publish it before you leave the page.'}</p>
    <div className="pad-publish">
      <div className="field pad-title">
        <label htmlFor="drawing-title">Title</label>
        <input id="drawing-title" autoComplete="off" maxLength={LIMITS.title} value={draft.title} disabled={busy} onChange={(e) => onChange({ ...draft, title: e.target.value, key: null })} aria-describedby={note || problem ? 'pad-problem' : undefined}/>
      </div>
      <button type="submit" className="button primary" disabled={busy} aria-busy={busy}>{busy && <LoaderCircle className="spin" size={18} aria-hidden/>}Publish to the book</button>
      {(note || problem) && <p id="pad-problem" className="form-error" role="alert">{note || problem}</p>}
    </div>
  </form>;
}
