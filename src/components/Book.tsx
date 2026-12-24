'use client';
// The graffiti book: every published mark, newest first, with the originals the pot was first painted with at the
// back. Closed until asked for; open, a reader over the whole screen holds the bound book at its centre: two facing
// pages where the free area holds them, otherwise one bound page, a sticker to a page, numbered the same at every
// size (src/lib/book-reader.ts). It turns with buttons or arrow keys, and swaps its pages for a sheet of glaze and a
// pen when the visitor wants to draw. Closing only hides it, so the page, the mark and the drawing are kept.
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { ChevronLeft, ChevronRight, LoaderCircle, Pencil, Plus, RotateCw, X } from 'lucide-react';
import type { Art, Entry } from '@/lib/graffiti';
import { makePrint, renderMark, type Print } from '@/lib/graffiti-paint';
import { bookSize, pageLabel, spreadStart, turnFrom } from '@/lib/book-reader';
import { stopTurn, turnPage } from '@/lib/page-turn';
import DrawPad, { EMPTY_DRAFT, loadDraft, saveDraft, type Draft } from './DrawPad';
import type { CallError, Graffiti } from './useGraffiti';

const noop = () => () => {};
export const byline = (entry: Pick<Entry, 'original' | 'author'>) => (entry.original ? 'One of the originals' : `by ${entry.author ?? 'someone'}`);

// Each mark is printed once a visit (cropped to its ink, backed where its ink is pale) and kept while it may come back.
const prints = new Map<string, Print>();
function printOf(id: string, art?: Art): Print | null {
  const known = prints.get(id); if (known) return known;
  const mark = renderMark(id, art); if (!mark) return null;
  const print = makePrint(mark); prints.set(id, print);
  if (prints.size > 48) prints.delete(prints.keys().next().value!);
  return print;
}

// A mark's print on the page, at its own resolution: the reader scales it to the page.
function Plate({ entry, art, live }: { entry: Entry; art?: Art; live: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const node = canvas.current, print = live ? printOf(entry.id, art) : null; if (!node || !print) return;
    node.width = print.image.width; node.height = print.image.height;
    node.getContext('2d')!.drawImage(print.image, 0, 0);
    node.dataset.backed = String(print.backed);
    node.parentElement?.style.setProperty('--ar', String(print.image.width / print.image.height)); // the plate fits its print
  }, [entry.id, art, live]);
  return <canvas ref={canvas} className="print" width={4} height={3} role="img" aria-label={`${entry.title}, ${byline(entry)}`}/>;
}
// Where the whole mark would be on screen, from where its print is: the flight starts from exactly what was seen.
function whereIs(node: HTMLCanvasElement | null | undefined, print: Print | undefined) {
  if (!node || !print) return null;
  const box = node.getBoundingClientRect(), fit = Math.min(box.width / print.image.width, box.height / print.image.height);
  if (!fit || !Number.isFinite(fit)) return null;
  const left = box.left + (box.width - print.image.width * fit) / 2 - print.crop.x * fit, top = box.top + (box.height - print.image.height * fit) / 2 - print.crop.y * fit;
  return new DOMRect(left, top, print.width * fit, print.height * fit);
}

export type Flight = { mark: HTMLCanvasElement; from: DOMRect };
// open: shown. onShow: the reader closes to show a mark on the pot (with its ink's way there, if it can fly).
type Props = { graffiti: Graffiti; announce: (message: string) => void; askToSignIn: (reason: string, from: HTMLElement, then?: () => void) => void; inert: boolean; flat: boolean; onShow: (mark: { id: string; title: string; slot: string }, flight: Flight | null) => void; open: boolean; onClose: () => void; root: RefObject<HTMLElement | null> };

export default function Book({ graffiti, announce, askToSignIn, inert, flat, onShow, open: isOpen, onClose, root }: Props) {
  const { book, ink, faint, error, more, need, loadMore } = graffiti, { viewer, accounts } = book;
  // Closed, it rests (inert) once scripts run; the first HTML leaves it usable, in the page's flow, for a page that has none.
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  // The book's size from the reader's free area: the room between its margins. Two pages where they stay readable.
  const room = useRef<HTMLDivElement>(null), spread = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ two: false, width: 0, height: 0, room: 0 });
  const [first, setFirst] = useState(0), [anchor, setAnchor] = useState<string | null>(null), [seen, setSeen] = useState(book.entries);
  const holding = useRef<string | null>(null); // the mark the focus was on when the pages changed shape
  const latest = useRef(book.entries); useEffect(() => { latest.current = book.entries; });
  useLayoutEffect(() => {
    const node = room.current, reader = root.current; if (!node || !reader) return;
    const head = reader.querySelector<HTMLElement>('.reader-head')!, foot = reader.querySelector<HTMLElement>('.reader-foot')!;
    // The free area: the reader's width (its middle column, where the margins are at the sides) by its height less the
    // top and bottom margins, which grow with the text. Both margins take the taller one's height (--bar), so the book,
    // which they hug, rests at the screen's centre whatever wraps.
    const measure = () => {
      const box = getComputedStyle(reader), side = getComputedStyle(head).display === 'contents';
      // Previous, the place and Next on one line where they fit; otherwise (large text on a phone) the place goes above.
      const nav = foot.querySelector<HTMLElement>('.book-nav'), place = nav?.querySelector('.book-place');
      if (nav && place && !side) {
        const [previous, next] = [nav.firstElementChild as HTMLElement, nav.lastElementChild as HTMLElement], words = document.createRange();
        words.selectNodeContents(place);
        const need = previous.offsetWidth + next.offsetWidth + words.getBoundingClientRect().width + 2 * (parseFloat(getComputedStyle(nav).columnGap) || 0);
        reader.toggleAttribute('data-stack', need > nav.clientWidth + 1);
      } else reader.removeAttribute('data-stack');
      const inner = reader.clientHeight - parseFloat(box.paddingTop) - parseFloat(box.paddingBottom);
      const bar = side ? 0 : Math.ceil(Math.max(head.offsetHeight, foot.offsetHeight, 3.5 * parseFloat(getComputedStyle(document.documentElement).fontSize)));
      if (!side) reader.style.setProperty('--bar', `${bar}px`);
      const width = node.clientWidth, height = inner - 2 * bar;
      if (width <= 0 || height <= 0) return; // closed
      const next = { ...bookSize(width, height, parseFloat(getComputedStyle(document.documentElement).fontSize)), room: Math.floor(height) };
      // Flushed at once, before the frame is painted: the reader never shows a book of the wrong size first.
      flushSync(() => setSize((now) => {
        if (now.two === next.two && now.width === next.width && now.height === next.height && now.room === next.room) return now;
        // One page or two: the mark the visitor is on stays in view, and keeps the focus if it had it.
        if (now.width && now.two !== next.two) {
          const id = document.activeElement?.closest?.('[data-id]')?.getAttribute('data-id') ?? null;
          holding.current = id;
          if (id) setFirst((at) => { const index = latest.current.findIndex((e) => e.id === id); return index >= 0 ? index : at; });
        }
        return next;
      }));
    };
    const observer = new ResizeObserver(measure); for (const n of [reader, node, head, foot]) observer.observe(n); return () => observer.disconnect();
  }, [root]);
  const perView = size.two ? 2 : 1;
  useEffect(() => {
    const id = holding.current; holding.current = null;
    if (id && (!document.activeElement || document.activeElement === document.body)) root.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(id)}"] :is(button, [data-see])`)?.focus({ preventScroll: true });
  }, [size.two, root]);

  const [drawing, setDrawing] = useState(false), [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [busy, setBusy] = useState<string | null>(null), [problem, setProblem] = useState<{ id: string; message: string } | null>(null);
  const [unseen, setUnseen] = useState<string | null>(null); // just placed: the pot is behind the reader, so the page says so
  // Between the pages and the drawing sheet the reader starts at its top, so nothing is half out of view.
  useLayoutEffect(() => { root.current?.scrollTo({ top: 0 }); spread.current?.scrollTo({ top: 0 }); }, [drawing, root]);
  const [published, setPublished] = useState<string | null>(null); // just published: the next step is the teapot

  // The book stays open at the mark the visitor was looking at, whatever is published or hidden meanwhile. At the
  // very front it shows the newest, unless they are using the page.
  if (seen !== book.entries) {
    setSeen(book.entries);
    const at = anchor ? book.entries.findIndex((e) => e.id === anchor) : 0, to = at >= 0 ? at : Math.max(0, Math.min(first, book.entries.length - 1));
    setFirst(to);
    if (at < 0) setAnchor(to === 0 ? null : book.entries[to]?.id ?? null); // the mark they were at has gone: hold on to the one in its place
    if (unseen && !book.entries.some((e) => e.id === unseen && e.slot)) setUnseen(null); // taken off the pot, or hidden: no longer news
  }
  const open = (index: number) => { setFirst(index); setAnchor(index === 0 ? null : book.entries[index]?.id ?? null); };
  const start = spreadStart(first, perView), total = Math.max(book.total, book.entries.length);
  const shown = book.entries.slice(start, start + perView), ahead = book.entries.slice(start + perView, start + perView * 2);
  const wanted = [...shown, ...ahead].map((e) => e.id).join(), short = start + perView * 2 > book.entries.length && book.next !== null;
  // Ink and pages ahead are fetched only for an open book (the pot asks for its own marks' ink itself).
  useEffect(() => { if (isOpen) need(wanted.split(',').filter(Boolean)); }, [isOpen, wanted, need, book]);
  useEffect(() => { if (isOpen && short) loadMore(); }, [isOpen, short, loadMore, book]);

  // At the last page loaded, Next also says what is happening to the pages after it, and asks again if they failed.
  const edge = start + perView >= book.entries.length, last = edge && book.next === null, coming = edge && !last ? more : 'idle';
  const [waiting, setWaiting] = useState(false); // Next was pressed before its pages came: turn once, when they do
  const turn = (forward: boolean) => {
    const to = turnFrom(start, perView, forward);
    setWaiting(false);
    if (drawing || to === start) return;
    if (to >= book.entries.length) {
      if (last) return;
      setWaiting(to === book.entries.length); // a spread still filling up is filled first, not turned past
      loadMore().then((came) => { if (!came) setWaiting(false); });
      return;
    }
    turnPage(spread.current!, forward, () => flushSync(() => open(to)));
    announce(pageLabel(to, perView, total).replace('–', ' to '));
  };
  useEffect(() => {
    if (!waiting || (edge && !last)) return;
    const frame = requestAnimationFrame(() => turn(true));
    return () => cancelAnimationFrame(frame);
  });
  function onKeyDown(event: React.KeyboardEvent) {
    if (drawing || event.altKey || event.ctrlKey || event.metaKey || (event.target as Element).closest('input, textarea, select, summary')) return;
    const forward = ['ArrowRight', 'PageDown'].includes(event.key);
    if (forward || ['ArrowLeft', 'PageUp'].includes(event.key)) { event.preventDefault(); turn(forward); }
  }

  // The draft is read from this device only in the browser, once, when the pen is first picked up.
  const picked = useRef(false);
  function draw() { if (!picked.current) { picked.current = true; setDraft(loadDraft()); } stopTurn(); setWaiting(false); setProblem(null); setDrawing(true); }
  const [stored, setStored] = useState(true); // whether this browser is keeping the draft
  const keep = (next: Draft) => { setDraft(next); setStored(saveDraft(next)); };

  // A button that does its work can take itself away, at once or when the server's answer comes. In that same render
  // the focus goes to what is left of its mark, or to the pages.
  const leaving = useRef<{ from: HTMLElement; id?: string; otherwise?: string } | null>(null);
  const keepFocus = (from: HTMLElement, id?: string, otherwise = '.book-nav button:last-child') => { leaving.current = { from, id, otherwise }; };
  useEffect(() => {
    const was = leaving.current; if (!was || was.from.isConnected) return;
    leaving.current = null; if (document.activeElement !== document.body) return;
    const near = was.id ? root.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(was.id)}"] :is(button, [data-see])`) : null;
    (near ?? root.current?.querySelector<HTMLElement>(was.otherwise!) ?? root.current)?.focus({ preventScroll: true });
  });
  // Deleting asks first, in place under the mark: Cancel takes the focus, so Enter can't delete by accident.
  const [confirming, setConfirming] = useState<string | null>(null), asking = useRef<HTMLElement | null>(null);
  useEffect(() => { if (confirming) root.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(confirming)}"] .confirm [data-cancel]`)?.focus(); }, [confirming, root]);
  const cancelDelete = () => { setConfirming(null); requestAnimationFrame(() => asking.current?.focus()); };
  // Afterwards the focus goes to the sticker beside it, or to the book's heading if it was the last.
  const remove = (entry: Entry, from: HTMLElement) => act(entry.id, 'Sign in again to look after the book.', from, async () => {
    const at = book.entries.findIndex((e) => e.id === entry.id), near = book.entries[at + 1] ?? book.entries[at - 1];
    keepFocus(from, near?.id, '#book-title');
    await graffiti.remove(entry.id);
    setConfirming(null);
    announce(`“${entry.title}” is deleted.`);
  });
  // Runs a gated action. Guests are asked to sign in; once they have, the same button is pressed again for them.
  async function act(id: string, reason: string, from: HTMLElement, run: () => Promise<void>) {
    if (busy) return;
    if (!accounts) { setProblem({ id, message: 'Signing in is switched off on this site right now, so this can’t be done. You can still browse and draw.' }); return; }
    const again = () => { if (from.isConnected) from.click(); };
    if (!viewer) { askToSignIn(reason, from, again); return; }
    setBusy(id); setProblem(null);
    try { await run(); }
    catch (e) {
      const { message, code } = e as CallError;
      if (code === 'signed-out') askToSignIn(reason, from, again);
      else { setProblem({ id, message }); if (code === 'forbidden') graffiti.whoAmI().catch(() => {}); } // a role taken away: its controls go
    } finally { setBusy(null); }
  }
  const publish = ({ title, art }: { title: string; art: Art }, from: HTMLElement) => act('draft', `Sign in to publish “${title}”. Your drawing is kept.`, from, async () => {
    const key = draft.key ?? crypto.randomUUID();
    keep({ ...draft, key });
    // The key names this drawing, so a retry after a lost answer finds the copy the first try made instead of a second.
    const { entry } = await graffiti.publish({ key, title, art }).catch((e: CallError) => {
      throw e.status ? e : Object.assign(new Error('Publishing didn’t get an answer. Your drawing is kept here, and publishing again won’t make a copy.'), { code: 'lost' });
    });
    keep(EMPTY_DRAFT); setDrawing(false); setFirst(0); setAnchor(null); setPublished(entry.id);
    announce(`“${entry.title}” is published. It’s on the first page of the book.`);
    requestAnimationFrame(() => root.current?.querySelector<HTMLElement>(`[data-id="${entry.id}"] .place-action, [data-id="${entry.id}"] button`)?.focus());
  });
  // The pot is behind the reader: the page confirms the placement beside the mark, and See it there goes to look.
  const place = (entry: Entry, from: HTMLElement) => act(entry.id, `Sign in to put “${entry.title}” on the teapot.`, from, async () => {
    setUnseen(null); setPublished(null); keepFocus(from, entry.id);
    await graffiti.place(entry.id, ({ id }) => { if (!flat) setUnseen(id); });
    announce(`“${entry.title}” is on the teapot.`);
  });
  const moderate = (entry: Entry, from: HTMLElement, run: () => Promise<unknown>, done: string) => act(entry.id, 'Sign in again to look after the book.', from, async () => { keepFocus(from, entry.id); await run(); announce(done); });

  // Marks on the pot whose ink didn't come, unless their own page is open and says so itself.
  const lost = flat ? [] : book.placements.map((p) => p.id).filter((id) => faint.has(id) && (drawing || !shown.some((e) => e.id === id)));
  // See it there: the reader closes and the ink goes from its print to its place, the pot turning the short way to it.
  const showOnPot = (entry: Entry) => {
    const node = root.current?.querySelector<HTMLCanvasElement>(`[data-id="${CSS.escape(entry.id)}"] canvas.print`), from = whereIs(node, prints.get(entry.id));
    const mark = from && renderMark(entry.id, ink[entry.id]);
    setUnseen(null);
    onShow({ id: entry.id, title: entry.title, slot: entry.slot! }, mark && from ? { mark, from } : null);
  };
  const piece = (entry: Entry) => {
    const working = busy === entry.id, blank = !entry.original && !ink[entry.id], fresh = unseen === entry.id && Boolean(entry.slot);
    return <article key={entry.id} className="piece" data-id={entry.id} aria-labelledby={`mark-${entry.id}`} data-hidden={entry.hidden || undefined} data-fresh={fresh || undefined}>
      <div className="plate">
        <Plate entry={entry} art={ink[entry.id]} live={isOpen}/>
        {blank && (faint.has(entry.id)
          ? <div className="plate-note"><p>This drawing didn’t load.</p><button type="button" className="button quiet small" onClick={(e) => { keepFocus(e.currentTarget, entry.id); graffiti.retryInk([entry.id]); }}>Try again<span className="sr-only">: {entry.title}</span></button></div>
          : <p className="plate-note">Loading</p>)}
      </div>
      <div className="caption">
        <h3 id={`mark-${entry.id}`} className="piece-title">{entry.title}</h3>
        <p className="piece-by">{entry.hidden ? 'Hidden from the book' : byline(entry)}</p>
        <div className="piece-act">
          {entry.slot
            ? flat || fresh
              ? <><span className="placed" data-see={flat || undefined} tabIndex={flat ? -1 : undefined}>On the teapot</span>
                {fresh && <button type="button" className="link see" data-see onClick={() => showOnPot(entry)}>See it there<span className="sr-only">: {entry.title}</span></button>}</>
              : <button type="button" className="link placed" data-see onClick={() => showOnPot(entry)}>On the teapot<span className="sr-only">: see {entry.title}</span></button>
            : !entry.hidden && <button type="button" className="link place-action" aria-busy={working} aria-disabled={working} onClick={(e) => place(entry, e.currentTarget)}>{working ? <LoaderCircle className="spin" size={16} aria-hidden/> : <Plus size={16} aria-hidden/>}{working ? 'Adding…' : 'Add to the teapot'}<span className="sr-only">: {entry.title}</span></button>}
        </div>
        {published === entry.id && !entry.slot && <p className="piece-note">It’s in the book. Add it to the teapot whenever you like.</p>}
        {/* Moderation, for admins only: one labelled control under the mark, its actions folded away until asked for. */}
        {viewer?.admin && <details className="moderate">
          <summary>Look after this mark<span className="sr-only">: {entry.title}</span></summary>
          <div className="moderate-actions">
            {entry.slot && <button type="button" className="link" onClick={(e) => moderate(entry, e.currentTarget, () => graffiti.unplace(entry.id), `“${entry.title}” is off the teapot.`)}>Take off the teapot<span className="sr-only">: {entry.title}</span></button>}
            <button type="button" className="link" onClick={(e) => moderate(entry, e.currentTarget, () => graffiti.setHidden(entry.id, !entry.hidden), entry.hidden ? `“${entry.title}” is back in the book.` : `“${entry.title}” is hidden.`)}>{entry.hidden ? 'Put back in the book' : 'Hide from everyone'}<span className="sr-only">: {entry.title}</span></button>
            <button type="button" className="link danger" aria-expanded={confirming === entry.id} onClick={(e) => { asking.current = e.currentTarget; setProblem(null); setConfirming(entry.id); }}>Delete sticker<span className="sr-only">: {entry.title}</span></button>
          </div>
          {confirming === entry.id && <div className="confirm" role="group" aria-labelledby={`delete-${entry.id}`} onKeyDown={(e) => { if (e.key === 'Escape') { e.stopPropagation(); cancelDelete(); } }}>
            <p id={`delete-${entry.id}`}>Delete “{entry.title}”? This permanently removes it from the book{entry.slot ? ' and from the teapot' : ''} for everyone. It can’t be undone.</p>
            <div className="actions">
              <button type="button" className="button danger small" aria-busy={working} disabled={working} onClick={(e) => remove(entry, e.currentTarget)}>{working && <LoaderCircle className="spin" size={16} aria-hidden/>}Delete permanently</button>
              <button type="button" className="button quiet small" data-cancel onClick={cancelDelete}>Cancel</button>
            </div>
          </div>}
        </details>}
        {problem?.id === entry.id && <p className="form-error" role="alert">{problem.message}</p>}
      </div>
    </article>;
  };
  // A page: its sticker and its number, or, past the last, the end of the book.
  const leaf = (at: number, side: 'left' | 'right' | 'single') => {
    const entry = book.entries[at];
    // A single page and a spread's left page are the same page to React, so going from one page to two never remounts
    // the mark under the focus.
    return <div key={side === 'right' ? 'right' : 'left'} className={`page page-${side}`} role="group" aria-label={entry ? `Page ${at + 1}` : 'End of the book'}>
      {entry ? piece(entry) : at < total ? <p className="page-end"><LoaderCircle className="spin" size={18} aria-hidden/> Loading</p> : <p className="page-end">That’s every mark so far.</p>}
      {entry && <span className="folio" aria-hidden>{at + 1}</span>}
    </div>;
  };
  // An empty book invites the first drawing; one that couldn't be read says so, where the pages would be.
  const empty = book.entries.length === 0 && book.next === null;
  const opening = <div key="left" className={`page page-${size.two ? 'left' : 'single'} page-blank`} role="group" aria-label="The book">
    {error
      ? <div className="page-end" role="alert"><p className="form-error">{error}</p><button type="button" className="button quiet small" onClick={(e) => { keepFocus(e.currentTarget, undefined, '#book-title'); graffiti.refresh(); }}><RotateCw size={16} aria-hidden/>Try again</button></div>
      : <div className="page-end"><p>Nobody has drawn in the book yet.</p><button type="button" className="button primary small" onClick={draw}><Pencil size={16} aria-hidden/>Draw the first mark</button></div>}
  </div>;
  const height = drawing && !size.two ? size.room : size.height;

  return <section ref={root} id="book" className="book" aria-labelledby="book-title" data-closed={!isOpen || undefined} inert={inert || (hydrated && !isOpen)} onKeyDown={onKeyDown}
    role={hydrated ? 'dialog' : undefined} aria-modal={hydrated || undefined} tabIndex={-1}
    style={size.width ? { '--W': `${size.width}px`, '--H': `${height}px` } as React.CSSProperties : undefined}>
    <div className="reader-head">
      <div className="reader-label">
        <h2 id="book-title" className="book-title" tabIndex={-1}>{drawing ? 'Your mark' : 'The graffiti book'}</h2>
        {drawing
          ? <button type="button" className="button quiet" onClick={() => setDrawing(false)}>Back to the book</button>
          : <button type="button" className="button primary" onClick={draw}><Pencil size={17} aria-hidden/>Draw</button>}
      </div>
      <button type="button" className="icon-button book-close" onClick={onClose} aria-label="Close graffiti book"><X size={22} aria-hidden/></button>
    </div>
    <div ref={room} className="reader-room">
      <div className="volume" data-single={!size.two || undefined} data-drawing={drawing || undefined}>
        <div ref={spread} className="spread" data-drawing={drawing || undefined}>
          {drawing ? <DrawPad draft={draft} onChange={keep} onPublish={publish} busy={busy === 'draft'} problem={problem?.id === 'draft' ? problem.message : ''} stored={stored}/>
            : empty || (error && book.entries.length === 0) ? <>{opening}{size.two && <div key="right" className="page page-right page-blank" aria-hidden/>}</>
              : size.two ? <>{leaf(start, 'left')}{leaf(start + 1, 'right')}</> : leaf(start, 'single')}
        </div>
      </div>
    </div>
    <div className="reader-foot">
      {!drawing && !empty && <nav className="book-nav" aria-label="Pages of the graffiti book">
        <button type="button" className="button quiet" aria-disabled={start === 0} onClick={() => turn(false)}><ChevronLeft size={18} aria-hidden/>Previous</button>
        <p className="book-place">{pageLabel(start, perView, total)}</p>
        <button type="button" className="button quiet" aria-disabled={last} aria-busy={coming === 'loading'} onClick={() => turn(true)}>{coming === 'loading' ? <>Loading<LoaderCircle className="spin" size={18} aria-hidden/></> : coming === 'failed' ? <>Try again<RotateCw size={18} aria-hidden/></> : <>Next<ChevronRight size={18} aria-hidden/></>}</button>
      </nav>}
      {!drawing && coming === 'failed' && <p className="form-error book-note" role="alert">The next pages didn’t load.</p>}
      {lost.length > 0 && <p className="book-note">{lost.length === 1 ? 'A mark' : `${lost.length} marks`} on the teapot didn’t load. <button type="button" className="link inline" onClick={(e) => { keepFocus(e.currentTarget); graffiti.retryInk(lost); }}>Try again</button></p>}
      {error && book.entries.length > 0 && <p className="form-error book-note" role="alert">{error} <button type="button" className="link inline" onClick={(e) => { keepFocus(e.currentTarget); graffiti.refresh(); }}>Try again</button></p>}
    </div>
  </section>;
}
