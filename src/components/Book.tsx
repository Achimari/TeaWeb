'use client';
// The graffiti book: every published mark, newest first, with the originals the pot was first painted with at the
// back. Closed until asked for; open, it shows one page, or two where its own width comfortably holds them, turns
// with buttons or arrow keys, and swaps its pages for a sheet of glaze and a pen when the visitor wants to draw.
// Closing only hides it, so the page, the mark and the drawing are kept.
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react';
import { flushSync } from 'react-dom';
import { ChevronLeft, ChevronRight, LoaderCircle, Pencil, Plus, RotateCw, X } from 'lucide-react';
import type { Art, Entry } from '@/lib/graffiti';
import { renderMark } from '@/lib/graffiti-paint';
import { stopTurn, turnPage } from '@/lib/page-turn';
import DrawPad, { EMPTY_DRAFT, loadDraft, saveDraft, type Draft } from './DrawPad';
import type { PotHandle } from './TeapotStage';
import type { CallError, Graffiti } from './useGraffiti';

const PER_PAGE = 2;
const noop = () => () => {};
const TWO_PAGES = 38; // rem of the book's own width from which two pages sit side by side and stay readable
export const byline = (entry: Pick<Entry, 'original' | 'author'>) => (entry.original ? 'One of the originals' : `by ${entry.author}`);

// A mark's preview: its own ink on the pot's glaze, scaled down for the screen it's on. Painted once the book is open.
function Preview({ entry, art, live }: { entry: Entry; art?: Art; live: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const mark = live && renderMark(entry.id, art), node = canvas.current; if (!node || !mark) return;
    const scale = Math.min(1, (360 * Math.min(window.devicePixelRatio || 1, 2)) / mark.width);
    node.width = mark.width * scale; node.height = mark.height * scale;
    const ctx = node.getContext('2d')!; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(mark, 0, 0, node.width, node.height);
  }, [entry.id, art, live]);
  return <canvas ref={canvas} width={4} height={3} role="img" aria-label={`${entry.title}, ${byline(entry)}`}/>;
}

// open: shown; modal: as the narrow screens' sheet, over the pot (which then can't be seen from here).
type Props = { graffiti: Graffiti; pot: RefObject<PotHandle | null>; announce: (message: string) => void; askToSignIn: (reason: string, from: HTMLElement, then?: () => void) => void; inert: boolean; flat: boolean; onShow: (mark: { id: string; title: string } | null) => void; open: boolean; modal: boolean; onClose: () => void; root: RefObject<HTMLElement | null> };

export default function Book({ graffiti, pot, announce, askToSignIn, inert, flat, onShow, open: isOpen, modal, onClose, root }: Props) {
  const { book, ink, faint, error, more, need, loadMore } = graffiti, { viewer, accounts } = book;
  // Closed, it rests (inert) once scripts run; the first HTML leaves it usable for a page that has none.
  const hydrated = useSyncExternalStore(noop, () => true, () => false);
  // Pages by the book's own width, not the window's: the side panel and the sheet are both narrower than the screen. A
  // tablet's sheet holds two; a phone's, and the side book beside the room, one bound page.
  const [twoPages, setTwoPages] = useState(false), single = !twoPages;
  useEffect(() => {
    const node = root.current; if (!node) return;
    const observer = new ResizeObserver(() => setTwoPages(node.clientWidth >= TWO_PAGES * parseFloat(getComputedStyle(document.documentElement).fontSize)));
    observer.observe(node); return () => observer.disconnect();
  }, [root]);
  const perView = single ? PER_PAGE : PER_PAGE * 2;
  const [drawing, setDrawing] = useState(false), [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [busy, setBusy] = useState<string | null>(null), [problem, setProblem] = useState<{ id: string; message: string } | null>(null);
  const [unseen, setUnseen] = useState<string | null>(null); // just placed while the pot was off screen
  // Between the pages and the drawing sheet the book starts at its top, so the sheet is never half under the head.
  useLayoutEffect(() => { root.current?.scrollTo({ top: 0 }); }, [drawing, root]);
  const [published, setPublished] = useState<string | null>(null); // just published: the next step is the teapot
  const spread = useRef<HTMLDivElement>(null);

  // The book stays open at the mark the visitor was looking at, whatever is published or hidden meanwhile. At the
  // very front it shows the newest, unless they are using the page.
  const [first, setFirst] = useState(0), [anchor, setAnchor] = useState<string | null>(null), [seen, setSeen] = useState(book.entries);
  if (seen !== book.entries) {
    setSeen(book.entries);
    const at = anchor ? book.entries.findIndex((e) => e.id === anchor) : 0, to = at >= 0 ? at : Math.max(0, Math.min(first, book.entries.length - 1));
    setFirst(to);
    if (at < 0) setAnchor(to === 0 ? null : book.entries[to].id); // the mark they were at has gone: hold on to the one in its place
    if (unseen && !book.entries.some((e) => e.id === unseen && e.slot)) setUnseen(null); // taken off the pot, or hidden: no longer news
  }
  const open = (index: number) => { setFirst(index); setAnchor(index === 0 ? null : book.entries[index]?.id ?? null); };
  const shown = book.entries.slice(first, first + perView), ahead = book.entries.slice(first + perView, first + perView * 2);
  const pages = Math.max(1, Math.ceil(book.total / PER_PAGE)), page = Math.floor(first / PER_PAGE) + 1, lastShown = Math.min(pages, page + (single ? 0 : 1));
  const wanted = [...shown, ...ahead].map((e) => e.id).join(), short = first + perView * 2 > book.entries.length && book.next !== null;
  // Ink and pages ahead are fetched only for an open book (the pot asks for its own marks' ink itself).
  useEffect(() => { if (isOpen) need(wanted.split(',').filter(Boolean)); }, [isOpen, wanted, need, book]);
  useEffect(() => { if (isOpen && short) loadMore(); }, [isOpen, short, loadMore, book]);

  // At the last page loaded, Next also says what is happening to the pages after it, and asks again if they failed.
  const edge = first + perView >= book.entries.length, last = edge && book.next === null, coming = edge && !last ? more : 'idle';
  const [waiting, setWaiting] = useState(false); // Next was pressed before its pages came: turn once, when they do
  const turn = (forward: boolean) => {
    const to = forward ? first + perView : Math.max(0, first - perView);
    setWaiting(false);
    if (drawing || to === first) return;
    if (to >= book.entries.length) {
      if (last) return;
      setWaiting(to === book.entries.length); // a spread still filling up is filled first, not turned past
      loadMore().then((came) => { if (!came) setWaiting(false); });
      return;
    }
    turnPage(spread.current!, forward, () => flushSync(() => open(to)));
    const at = Math.floor(to / PER_PAGE) + 1;
    announce(single ? `Page ${at} of ${pages}` : `Pages ${at} to ${Math.min(pages, at + 1)} of ${pages}`);
  };
  useEffect(() => {
    if (!waiting || (edge && !last)) return;
    const frame = requestAnimationFrame(() => turn(true));
    return () => cancelAnimationFrame(frame);
  });
  function onKeyDown(event: React.KeyboardEvent) {
    if (drawing || event.altKey || event.ctrlKey || event.metaKey) return;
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
    (near ?? root.current?.querySelector<HTMLElement>(was.otherwise!))?.focus({ preventScroll: true });
  });
  // Deleting asks first, in place under the mark: Cancel takes the focus, so Enter can't delete by accident.
  const [confirming, setConfirming] = useState<string | null>(null), asking = useRef<HTMLElement | null>(null);
  useEffect(() => { if (confirming) root.current?.querySelector<HTMLElement>(`[data-id="${CSS.escape(confirming)}"] .confirm [data-cancel]`)?.focus(); }, [confirming, root]);
  const cancelDelete = () => { setConfirming(null); requestAnimationFrame(() => asking.current?.focus()); };
  // Afterwards the focus goes to the sticker beside it on this spread, or to the book's heading if it was the last.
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
  const place = (entry: Entry, from: HTMLElement) => act(entry.id, `Sign in to put “${entry.title}” on the teapot.`, from, async () => {
    setUnseen(null); setPublished(null); keepFocus(from, entry.id);
    await graffiti.place(entry.id, ({ id, slot }) => {
      const preview = entry.original || ink[id] ? from.closest('[data-id]')?.querySelector('canvas') ?? null : null;
      // Behind the sheet the pot can't be seen: the page confirms it, and See it there goes to look.
      if (!(!modal && pot.current?.transfer(id, slot, preview)) && !flat) setUnseen(id);
    });
    announce(`“${entry.title}” is on the teapot.`);
  });
  const moderate = (entry: Entry, from: HTMLElement, run: () => Promise<unknown>, done: string) => act(entry.id, 'Sign in again to look after the book.', from, async () => { keepFocus(from, entry.id); await run(); announce(done); });

  // Marks on the pot whose ink didn't come, unless their own page is open and says so itself.
  const lost = flat ? [] : book.placements.map((p) => p.id).filter((id) => faint.has(id) && (drawing || !shown.some((e) => e.id === id)));
  const showOnPot = (entry: Entry) => { setUnseen(null); onShow(modal ? { id: entry.id, title: entry.title } : null); pot.current?.show(entry.id, entry.slot!); };
  const piece = (entry: Entry) => {
    const working = busy === entry.id, blank = !entry.original && !ink[entry.id];
    return <li key={entry.id} className="piece" data-id={entry.id} data-hidden={entry.hidden || undefined} data-fresh={unseen === entry.id || undefined} data-new={published === entry.id || undefined}>
      <div className="tile glaze">
        <Preview entry={entry} art={ink[entry.id]} live={isOpen}/>
        {blank && (faint.has(entry.id)
          ? <div className="tile-note"><p>This drawing didn’t load.</p><button type="button" className="button quiet small" onClick={(e) => { keepFocus(e.currentTarget, entry.id); graffiti.retryInk([entry.id]); }}>Try again<span className="sr-only">: {entry.title}</span></button></div>
          : <p className="tile-note">Loading</p>)}
      </div>
      <div className="piece-foot">
        <p className="piece-name"><strong>{entry.title}</strong><span>{entry.hidden ? 'Hidden from the book' : byline(entry)}</span></p>
        {entry.slot && flat && <span className="placed" data-see tabIndex={-1}>On the teapot</span>}
        {entry.slot
          ? !flat && <button type="button" className="link placed" data-see onClick={() => showOnPot(entry)}>On the teapot<span className="sr-only">: see {entry.title}</span></button>
          : !entry.hidden && <button type="button" className="link place-action" aria-busy={working} aria-disabled={working} onClick={(e) => place(entry, e.currentTarget)}>{working ? <LoaderCircle className="spin" size={16} aria-hidden/> : <Plus size={16} aria-hidden/>}{working ? 'Adding…' : 'Add to the teapot'}<span className="sr-only">: {entry.title}</span></button>}
      </div>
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
    </li>;
  };

  return <section ref={root} id="book" className="book" aria-labelledby="book-title" data-closed={!isOpen || undefined} inert={inert || (hydrated && !isOpen)} onKeyDown={onKeyDown}
    role={modal ? 'dialog' : undefined} aria-modal={modal || undefined} tabIndex={-1}>
    <div className="book-head">
      <h2 id="book-title" className="book-title" tabIndex={-1}>{drawing ? 'Your mark' : 'The graffiti book'}</h2>
      {drawing
        ? <button type="button" className="button quiet" onClick={() => setDrawing(false)}>Back to the book</button>
        : <button type="button" className="button primary" onClick={draw}><Pencil size={17} aria-hidden/>Draw</button>}
      <button type="button" className="icon-button book-close" onClick={onClose} aria-label="Close graffiti book"><X size={20} aria-hidden/></button>
    </div>
    <div ref={spread} className="spread" data-drawing={drawing || undefined} data-single={single || undefined}>
      {drawing ? <DrawPad draft={draft} onChange={keep} onPublish={publish} busy={busy === 'draft'} problem={problem?.id === 'draft' ? problem.message : ''} stored={stored}/> : <>
        <ul className="page page-left" role="list" aria-label={`Page ${page}`}>{shown.slice(0, PER_PAGE).map(piece)}</ul>
        {!single && <ul className="page page-right" role="list" aria-label={`Page ${page + 1}`}>{shown.slice(PER_PAGE).map(piece)}</ul>}
      </>}
    </div>
    {!drawing && <nav className="book-nav" aria-label="Pages of the graffiti book">
      <button type="button" className="button quiet" aria-disabled={first === 0} onClick={() => turn(false)}><ChevronLeft size={18} aria-hidden/>Previous</button>
      <p className="book-place">{page === lastShown ? `Page ${page}` : `Pages ${page}–${lastShown}`} of {pages}</p>
      <button type="button" className="button quiet" aria-disabled={last} aria-busy={coming === 'loading'} onClick={() => turn(true)}>{coming === 'loading' ? <>Loading<LoaderCircle className="spin" size={18} aria-hidden/></> : coming === 'failed' ? <>Try again<RotateCw size={18} aria-hidden/></> : <>Next<ChevronRight size={18} aria-hidden/></>}</button>
    </nav>}
    {!drawing && coming === 'failed' && <p className="form-error book-note" role="alert">The next pages didn’t load.</p>}
    {published && !drawing && book.entries.some((e) => e.id === published && !e.slot) && <p className="book-note" role="status">It’s in the book. Add it to the teapot whenever you like.</p>}
    {unseen && !flat && <p className="book-note">It’s on the teapot. <button type="button" className="link inline" onClick={() => { const entry = book.entries.find((e) => e.id === unseen); if (entry?.slot) showOnPot(entry); else setUnseen(null); }}>See it there</button></p>}
    {lost.length > 0 && <p className="book-note">{lost.length === 1 ? 'A mark' : `${lost.length} marks`} on the teapot didn’t load. <button type="button" className="link inline" onClick={(e) => { keepFocus(e.currentTarget); graffiti.retryInk(lost); }}>Try again</button></p>}
    {error && <p className="form-error book-note" role="alert">{error} <button type="button" className="link inline" onClick={(e) => { keepFocus(e.currentTarget); graffiti.refresh(); }}>Try again</button></p>}
  </section>;
}
