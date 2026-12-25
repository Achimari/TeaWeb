'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import AccountPanel, { preferredMode, type AccountMode } from './AccountPanel';
import Book, { type Flight } from './Book';
import TeapotStage, { type PotHandle } from './TeapotStage';
import { LastFivePanel, LinePanel, TimerPanel, ordinal } from './panels';
import { useGraffiti } from './useGraffiti';
import { useTeaState } from './useTeaState';
import type { BookState } from '@/lib/graffiti';
import { formatClock } from '@/lib/timer';
import type { Part } from '@/lib/teapot-scene';

type Panel = Part | 'account';
const TITLES: Record<Panel, string> = { spout: 'Tea timer', body: 'Join the line', cup: 'Last five', account: 'Your account' };
const isPart = (panel: Panel | null): panel is Part => panel === 'spout' || panel === 'body' || panel === 'cup';
// What Tab can reach inside a layer: one radio per group (the arrows move within it), nothing folded away or resting.
const STOPS = 'button:not(:disabled), input:not(:disabled):not([type=radio]), input[type=radio]:checked, summary, a[href]';
// Every Tab is ours inside a modal layer: Safari's default Tab skips buttons, so letting the browser move between them walks out.
function trapTab(event: KeyboardEvent, layer: HTMLElement) {
  const stops = [...layer.querySelectorAll<HTMLElement>(STOPS)].filter((n) => n.offsetWidth > 0 && !n.closest('[inert]'));
  const at = stops.indexOf(document.activeElement as HTMLElement), step = event.shiftKey ? -1 : 1;
  event.preventDefault();
  stops[at < 0 ? (event.shiftKey ? stops.length - 1 : 0) : (at + step + stops.length) % stops.length]?.focus();
}

export default function TeaParty({ book }: { book: BookState }) {
  const [open, setOpen] = useState<Panel | null>(null), [reason, setReason] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const trigger = useRef<HTMLElement | null>(null);
  const panel = useRef<HTMLElement>(null);
  // The shared line and timer: the buttons' states and the spout's clock stay current with everyone's changes.
  const graffiti = useGraffiti(book), pot = useRef<PotHandle>(null), { viewer } = graffiti.book;
  const tea = useTeaState(graffiti.refresh), timer = tea.timer, place = tea.state?.line.me ?? null;
  // Your place in line belongs to your account: signing in or out (or switching accounts) reads the line again, so the
  // line button's place and "you" follow whoever is signed in now.
  const who = viewer?.username ?? null, seenWho = useRef(who), { refresh: refreshTea } = tea;
  useEffect(() => { if (seenWho.current !== who) { seenWho.current = who; refreshTea(); } }, [who, refreshTea]);

  const openPart = (part: Panel, from: HTMLElement) => { trigger.current = from; setOpen(part); };
  const close = useCallback(() => setOpen(null), []);
  // A guest who publishes or places is asked to sign in first. Once they are, the card closes, the focus goes back to
  // that button and what they asked for goes ahead; closing the card instead just brings them back to it.
  const [mode, setMode] = useState<AccountMode>('sign-in'), resume = useRef<(() => void) | null>(null);
  const askToSignIn = (why: string, from: HTMLElement, then?: () => void) => { setReason(why); setMode(preferredMode()); resume.current = then ?? null; openPart('account', from); };
  const resuming = useRef<(() => void) | null>(null);
  const signedIn = () => { resuming.current = resume.current; resume.current = null; close(); };
  // Pressed again only once the card is gone and the book has rendered with the member: a frame alone isn't enough in
  // Safari, where the press could still reach the guest's button and ask again.
  useEffect(() => { const then = resuming.current; if (then && open === null && viewer) { resuming.current = null; then(); } }, [open, viewer]);
  // The book: closed until it is asked for, so the sculpture comes first. Open, it is a reader over the whole screen at
  // every size, a modal dialog with everything behind it resting. Closing only hides it: the page, the mark and the
  // drawing are all where they were.
  const [bookOpen, setBookOpen] = useState(false);
  const opener = useRef<HTMLButtonElement>(null), bookRoot = useRef<HTMLElement>(null);
  const bookFrom = useRef<HTMLElement | null>(null), bookFocus = useRef<string[]>([]), giveBack = useRef(false);
  // `focus` lists, best first, what inside the book takes the focus as it opens; otherwise the reader takes it itself.
  const openBook = (from: HTMLElement | null, focus: string[] = []) => {
    bookFrom.current = from; bookFocus.current = focus;
    if (open !== null) { trigger.current = null; setOpen(null); } // the book is the task now; the focus goes into it
    setBookOpen(true);
  };
  const closeBook = useCallback(() => { giveBack.current = true; setBookOpen(false); }, []);
  const shownBefore = useRef(false);
  useEffect(() => {
    if (bookOpen && !shownBefore.current) {
      const target = bookFocus.current.map((s) => bookRoot.current?.querySelector<HTMLElement>(s)).find(Boolean); bookFocus.current = [];
      (target ?? bookRoot.current)?.focus();
    } else if (!bookOpen && shownBefore.current && giveBack.current) {
      giveBack.current = false; // closed by the visitor (not to show a mark on the pot): back to whatever opened it
      const from = bookFrom.current;
      (from?.isConnected && from.offsetWidth > 0 ? from : opener.current)?.focus({ preventScroll: true });
    }
    shownBefore.current = bookOpen;
  }, [bookOpen]);
  // The page under the reader keeps its place: it doesn't scroll, and keeps its scrollbar's room so nothing reflows.
  useEffect(() => {
    if (!bookOpen) return;
    const html = document.documentElement, was = { overflow: html.style.overflow, gutter: html.style.scrollbarGutter };
    if (window.innerWidth > html.clientWidth) html.style.scrollbarGutter = 'stable';
    html.style.overflow = 'hidden';
    return () => { html.style.overflow = was.overflow; html.style.scrollbarGutter = was.gutter; };
  }, [bookOpen]);
  // From the account card to the book, for an admin about to look after it: the first mark's own controls.
  const toBook = () => openBook(null, ['[data-id] .moderate summary', '.reader-label button']);
  // See it there: the reader closes onto the pot, which turns the short way to the mark while its ink crosses from
  // where its print was. Back to “title” returns to the same page and mark.
  const [returnTo, setReturnTo] = useState<{ id: string; title: string } | null>(null), back = useRef<HTMLButtonElement>(null);
  const showMark = (mark: { id: string; title: string; slot: string }, flight: Flight | null) => {
    setReturnTo({ id: mark.id, title: mark.title }); setBookOpen(false);
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!(flight && pot.current?.transfer(mark.id, mark.slot, flight.mark, flight.from))) pot.current?.show(mark.id, mark.slot);
    }));
  };
  useEffect(() => { if (returnTo && !bookOpen) back.current?.focus({ preventScroll: true }); }, [returnTo, bookOpen]);
  const backToMark = () => { const mark = returnTo; setReturnTo(null); if (mark) openBook(back.current, [`[data-id="${CSS.escape(mark.id)}"] :is(button, [data-see])`]); };
  // Signing in is a task of its own: at every size the card is modal, and everything behind it rests (inert) until it
  // closes, the book included when it is open under it. So does everything behind the book. The tea panels stay beside a
  // live pot.
  const modal = open === 'account', resting = modal || bookOpen;
  const [flat, setFlat] = useState(false); // no 3D on this device: the book says what is on the pot instead of pointing at it
  // Marks on the pot whose ink didn't come. The open book says so itself; closed, the note under the entry does.
  const faintOnPot = flat || bookOpen ? [] : graffiti.book.placements.map((p) => p.id).filter((id) => graffiti.faint.has(id));
  // Focus returns to what opened the panel after it has gone (on phones the buttons reappear only then).
  useEffect(() => {
    const from = trigger.current; if (open !== null || !from) return;
    (from.isConnected ? from : document.querySelector<HTMLElement>('.account'))?.focus({ preventScroll: !from.closest('.book') });
  }, [open]);
  // One layer answers the keyboard at a time: an open panel (the account card is over everything), else the book.
  // Escape closes the topmost; a delete being confirmed inside the book answers its own Escape first.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' && event.key !== 'Tab') return;
      if (open) {
        if (event.key === 'Escape') close(); else if (modal && panel.current) trapTab(event, panel.current);
        return;
      }
      const book = bookRoot.current; if (!bookOpen || !book) return;
      if (event.key === 'Tab') { trapTab(event, book); return; }
      if ((event.target as Element | null)?.closest?.('.confirm')) return;
      event.preventDefault(); closeBook();
    };
    document.addEventListener('keydown', onKeyDown); return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, modal, close, bookOpen, closeBook]);
  // Focus moves into a panel once, when it opens: to its first action, or to the panel itself while it loads.
  // Live changes (someone else's timer, your place moving up) never move it; the panels handle your own actions.
  useEffect(() => { if (open && panel.current) (panel.current.querySelector<HTMLElement>('[data-autofocus]') ?? panel.current).focus(); }, [open]);

  // The layout's two measured heights (LAYOUT-AND-FORM.md): B, the masthead's foot, and A, the buttons under the set.
  // globals.css sizes the short-landscape frame from them and sets the entry level with the frame.
  const page = useRef<HTMLElement>(null);
  useEffect(() => {
    const main = page.current!, masthead = main.querySelector<HTMLElement>('.masthead')!, actions = main.querySelector<HTMLElement>('.stage > .actions')!;
    const measure = () => {
      main.style.setProperty('--B', `${Math.round(masthead.getBoundingClientRect().bottom - main.getBoundingClientRect().top)}px`);
      main.style.setProperty('--A', `${Math.round(actions.offsetHeight)}px`);
    };
    const observer = new ResizeObserver(measure); observer.observe(masthead); observer.observe(actions);
    return () => observer.disconnect();
  }, []);

  const badges = {
    spout: timer.status === 'running' ? formatClock(timer.remainingMs) : timer.status === 'ready' ? 'Ready' : undefined,
    body: place ? ordinal(place) : undefined,
  };

  return <main ref={page} className="tea">
    {/* A quiet utility masthead: the name and the one account control. */}
    <header className="masthead" inert={resting}>
      <p className="mark">The Tea Party</p>
      <div className="utility">
        <button type="button" className="utility-link account" onClick={(event) => { setReason(''); setMode('sign-in'); resume.current = null; openPart('account', event.currentTarget); }}>{!graffiti.sure ? 'Account' : viewer ? viewer.name : 'Sign in'}</button>
      </div>
    </header>
    {/* The feature: one dictionary entry, set as real text like the framed print: the headword, the pronunciation with a
        true bold italic "noun.", one fine rule, the definition. The way into the book is the last button under the set;
        under the entry come only the pot's ink note and the way back to a mark you went to see. */}
    <div className="lede">
      <article className="entry" aria-labelledby="headword" inert={resting}>
        <h1 id="headword" className="headword">Tea.</h1>
        <p className="pron">[tee] <b><i>noun.</i></b></p>
        <p className="definition">a hot beverage made by infusing the dried crushed leaves of the tea plant in boiling water.<br/>the ultimate comfort drink.</p>
        {/* Until the first turn, one quiet line on the paper saying how to turn the set with this device's input. Hidden
            from assistive tech: the turntable's own name says it. Short screens leave it out for the buttons. */}
        <p className="turn-cue" aria-hidden><span className="cue-fine">Scroll or drag to turn</span><span className="cue-touch">Swipe or drag to turn</span><span className="cue-keys">Drag, or use the arrow keys, to turn</span></p>
      </article>
      {(faintOnPot.length > 0 || returnTo) && <div className="stickers" inert={resting}>
        {faintOnPot.length > 0 && <p className="pot-note">{faintOnPot.length === 1 ? 'A mark' : `${faintOnPot.length} marks`} on the teapot didn’t load. <button type="button" className="link inline" onClick={() => { graffiti.retryInk(faintOnPot); opener.current?.focus(); }}>Try again</button></p>}
        {returnTo && <button ref={back} type="button" className="link back" onClick={backToMark}>Back to “{returnTo.title}”</button>}
      </div>}
    </div>
    {/* Without scripts the opener can do nothing, so the book is simply open, in the page's flow. */}
    <noscript><style>{'.stickers-open,.book-close{display:none}.tea .book[data-closed]{display:block;position:static;grid-column:1/-1;grid-row:auto;opacity:1;background:none;padding:0;overflow:visible}.tea .book .volume{width:auto;height:auto}.tea .book .page{overflow:visible}.tea .book .piece{container-type:normal}.tea .book .plate{height:12rem}'}</style></noscript>
    <TeapotStage ref={pot} onOpen={openPart} active={isPart(open) ? open : null} badges={badges} marks={graffiti.marks} inert={resting} held={bookOpen} onFlat={setFlat}
      book={<button ref={opener} type="button" className="hotspot stickers-open" aria-haspopup="dialog" aria-expanded={bookOpen} aria-controls="book" onClick={(event) => openBook(event.currentTarget)}><span className="hotspot-label">Add stickers</span></button>}>
      {open && <section ref={panel} className={`panel panel-${open}`} role="dialog" aria-modal={modal} aria-label={TITLES[open]} tabIndex={-1}>
        <button type="button" className="close" onClick={close} aria-label={`Close ${TITLES[open].toLowerCase()}`}><X size={18} aria-hidden/></button>
        {open === 'spout' && <TimerPanel tea={tea} admin={Boolean(viewer?.admin)}/>}
        {open === 'body' && <LinePanel tea={tea} announce={setAnnouncement} member={viewer} accounts={graffiti.book.accounts}
          signIn={(from) => askToSignIn('Sign in or create an account to take a place in today’s line. Your place stays with your account, on every device.', from,
            () => openPart('body', document.querySelector<HTMLElement>('.hotspot-body') ?? from))}/>}
        {open === 'account' && <AccountPanel graffiti={graffiti} reason={reason} mode={mode} announce={setAnnouncement} close={close} signedIn={signedIn} toBook={toBook}/>}
        {open === 'cup' && <LastFivePanel timeZone={tea.state?.timeZone ?? 'Europe/Riga'} timer={timer}/>}
      </section>}
    </TeapotStage>
    {/* The reader: a layer of its own over the whole screen, outside the set and its buttons. */}
    <Book graffiti={graffiti} announce={setAnnouncement} askToSignIn={askToSignIn} inert={modal} flat={flat} onShow={showMark} open={bookOpen} onClose={closeBook} root={bookRoot}/>
    <p className="sr-only" role="status" aria-live="polite">{announcement}</p>
    <p className="sr-only" role="status" aria-live="assertive">{timer.status === 'ready' ? 'The pot’s ready.' : ''}</p>
  </main>;
}
