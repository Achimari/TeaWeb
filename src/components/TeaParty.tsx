'use client';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { StickyNote, X } from 'lucide-react';
import AccountPanel, { preferredMode, type AccountMode } from './AccountPanel';
import Book from './Book';
import TeapotStage, { WIDE, type PotHandle } from './TeapotStage';
import { LastFivePanel, LinePanel, TimerPanel, ordinal } from './panels';
import { useGraffiti } from './useGraffiti';
import { useTeaState } from './useTeaState';
import type { BookState } from '@/lib/graffiti';
import { formatClock } from '@/lib/timer';
import type { Part } from '@/lib/teapot-scene';

type Panel = Part | 'account';
const TITLES: Record<Panel, string> = { spout: 'Tea timer', body: 'Join the line', cup: 'Last five', account: 'Your account' };
const subscribeWide = (onChange: () => void) => { const media = window.matchMedia(WIDE); media.addEventListener('change', onChange); return () => media.removeEventListener('change', onChange); };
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
  // The shared line and timer: the pot's badge and the spout's clock stay current with everyone's changes.
  const graffiti = useGraffiti(book), pot = useRef<PotHandle>(null), { viewer } = graffiti.book;
  const tea = useTeaState(graffiti.refresh), timer = tea.timer, place = tea.state?.line.me ?? null;
  // Your place in line belongs to your account: signing in or out (or switching accounts) reads the line again, so the
  // pot's badge and "you" follow whoever is signed in now.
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
  // The book: closed until it is asked for, so the sculpture comes first. Wide, it lies beside the pot (a disclosure)
  // and a tea panel borrows its place for a while, then gives it back; narrow, it is a modal sheet over the pot.
  // Closing only hides it: the page, the mark and the drawing are all where they were.
  const wide = useSyncExternalStore(subscribeWide, () => window.matchMedia(WIDE).matches, () => false);
  const [bookOpen, setBookOpen] = useState(false);
  const teaPanel = open !== null && open !== 'account';
  const bookShown = bookOpen && !teaPanel, bookModal = bookShown && !wide;
  const opener = useRef<HTMLButtonElement>(null), bookRoot = useRef<HTMLElement>(null);
  const bookFrom = useRef<HTMLElement | null>(null), bookFocus = useRef<string[]>([]), giveBack = useRef(false);
  // `focus` lists, best first, what inside the book takes the focus as it opens; without it a sheet takes it itself
  // and a disclosure leaves it on the opener.
  const openBook = (from: HTMLElement | null, focus: string[] = []) => {
    bookFrom.current = from; bookFocus.current = focus;
    if (open !== null) { trigger.current = null; setOpen(null); } // the book takes the place back; the focus stays where it is
    setBookOpen(true);
  };
  const closeBook = useCallback(() => { giveBack.current = true; setBookOpen(false); }, []);
  const shownBefore = useRef(false);
  useEffect(() => {
    if (bookShown && !shownBefore.current) {
      const target = bookFocus.current.map((s) => bookRoot.current?.querySelector<HTMLElement>(s)).find(Boolean); bookFocus.current = [];
      if (target) target.focus(); else if (bookModal) bookRoot.current?.focus();
    } else if (!bookShown && shownBefore.current && giveBack.current) {
      giveBack.current = false; // closed by the visitor (not lent to a tea panel): back to whatever opened it
      const from = bookFrom.current;
      (from?.isConnected && from.offsetWidth > 0 ? from : opener.current)?.focus();
    }
    shownBefore.current = bookShown;
  }, [bookShown, bookModal]);
  // A wide book that becomes the sheet (the window narrowed) is modal from then on and everything behind it rests, so
  // focus left outside it would fall to the page: it moves into the sheet. Focus already inside stays where it is.
  useEffect(() => {
    const book = bookRoot.current;
    if (bookModal && shownBefore.current && book && !book.contains(document.activeElement)) book.focus();
  }, [bookModal]);
  // From the account card to the book, for an admin about to look after it: the first mark's own controls.
  const toBook = () => openBook(null, ['[data-id] .moderate summary', '.book-head button']);
  // The way back from the pot to the mark the visitor came from (narrow screens, where the sheet was over the pot).
  const [returnTo, setReturnTo] = useState<{ id: string; title: string } | null>(null), back = useRef<HTMLButtonElement>(null);
  const showMark = (mark: { id: string; title: string } | null) => { setReturnTo(mark); if (mark) setBookOpen(false); };
  useEffect(() => { if (returnTo && !bookOpen) back.current?.focus({ preventScroll: true }); }, [returnTo, bookOpen]);
  const backToMark = () => { const mark = returnTo; setReturnTo(null); if (mark) openBook(null, [`[data-id="${CSS.escape(mark.id)}"] :is(button, [data-see])`]); };
  // Signing in is a task of its own: at every size the card is modal, and everything behind it rests (inert) until it
  // closes. So does everything behind the book's sheet. The tea panels stay beside a live pot.
  const modal = open === 'account', resting = modal || bookModal;
  const [flat, setFlat] = useState(false); // no 3D on this device: the book says what is on the pot instead of pointing at it
  // Marks on the pot whose ink didn't come. The open book says so itself; closed, the note under Add stickers does.
  const faintOnPot = flat || bookShown ? [] : graffiti.book.placements.map((p) => p.id).filter((id) => graffiti.faint.has(id));
  // Focus returns to the part's label after the panel has gone (on phones the labels reappear only then).
  useEffect(() => {
    const from = trigger.current; if (open !== null || !from) return;
    (from.isConnected ? from : document.querySelector<HTMLElement>('.account'))?.focus({ preventScroll: !from.closest('.book') });
  }, [open]);
  // One layer answers the keyboard at a time: an open panel (the account card is over everything), else the book.
  // Escape closes a panel wherever the focus has gone; it closes the book's sheet, or the side book when the focus is in it.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' && event.key !== 'Tab') return;
      if (open) {
        if (event.key === 'Escape') close(); else if (modal && panel.current) trapTab(event, panel.current);
        return;
      }
      const book = bookRoot.current; if (!bookShown || !book) return;
      if (event.key === 'Tab') { if (bookModal) trapTab(event, book); return; }
      if (bookModal || book.contains(document.activeElement)) { event.preventDefault(); closeBook(); }
    };
    document.addEventListener('keydown', onKeyDown); return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, modal, close, bookShown, bookModal, closeBook]);
  // Focus moves into a panel once, when it opens: to its first action, or to the panel itself while it loads.
  // Live changes (someone else's timer, your place moving up) never move it; the panels handle your own actions.
  useEffect(() => { if (open && panel.current) (panel.current.querySelector<HTMLElement>('[data-autofocus]') ?? panel.current).focus(); }, [open]);

  // The layout's two measured heights (LAYOUT-AND-FORM.md): B, the masthead's foot, and A, the actions group under
  // the set. globals.css sizes the short-landscape frame from them and sets the entry level with the frame.
  const page = useRef<HTMLElement>(null);
  useEffect(() => {
    const main = page.current!, masthead = main.querySelector<HTMLElement>('.masthead')!, actions = main.querySelector<HTMLElement>('.actions')!;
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
    {/* A quiet utility masthead: the name, and the one account control. */}
    <header className="masthead" inert={resting}>
      <p className="mark">The Tea Party</p>
      <button type="button" className="account" onClick={(event) => { setReason(''); setMode('sign-in'); resume.current = null; openPart('account', event.currentTarget); }}>{!graffiti.sure ? 'Account' : viewer ? viewer.name : 'Sign in'}</button>
    </header>
    {/* The feature: one dictionary entry, set as real text like the framed print: the headword, the pronunciation with a
        true bold italic "noun.", one fine rule, the definition. The stage measures it so the sculpture keeps clear. */}
    <article className="entry" aria-labelledby="headword" inert={resting}>
      <h1 id="headword" className="headword">Tea.</h1>
      <p className="pron">[tee] <b><i>noun.</i></b></p>
      <p className="definition">a hot beverage made by infusing the dried crushed leaves of the tea plant in boiling water.<br/>the ultimate comfort drink.</p>
    </article>
    {/* Without scripts the opener can do nothing, so the book is simply open, in the page's flow. */}
    <noscript><style>{'.stickers-open{display:none}.tea .book[data-closed]{display:flex;position:relative;inset:auto;width:auto;max-width:none;margin-top:1rem;opacity:1;translate:none;pointer-events:auto;overflow:visible}'}</style></noscript>
    <TeapotStage ref={pot} onOpen={openPart} active={teaPanel ? open : null} badges={badges} marks={graffiti.marks} inert={resting} onFlat={setFlat}>
      {/* The way into the book: first in the actions group under the set. */}
      <div className="stickers" inert={resting}>
        <button ref={opener} type="button" className="stickers-open" aria-expanded={bookShown} aria-controls="book" aria-haspopup={wide ? undefined : 'dialog'}
          onClick={(event) => (bookShown ? closeBook() : openBook(event.currentTarget))}>
          <StickyNote size={22} strokeWidth={2.25} aria-hidden/>Add stickers
        </button>
        {faintOnPot.length > 0 && <p className="pot-note">{faintOnPot.length === 1 ? 'A mark' : `${faintOnPot.length} marks`} on the teapot didn’t load. <button type="button" className="link inline" onClick={() => { graffiti.retryInk(faintOnPot); opener.current?.focus(); }}>Try again</button></p>}
        {returnTo && <button ref={back} type="button" className="button quiet back" onClick={backToMark}>Back to “{returnTo.title}”</button>}
      </div>
      <Book graffiti={graffiti} pot={pot} announce={setAnnouncement} askToSignIn={askToSignIn} inert={modal} flat={flat} onShow={showMark} open={bookShown} modal={bookModal} onClose={closeBook} root={bookRoot}/>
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
    <p className="sr-only" role="status" aria-live="polite">{announcement}</p>
    <p className="sr-only" role="status" aria-live="assertive">{timer.status === 'ready' ? 'The pot’s ready.' : ''}</p>
  </main>;
}
