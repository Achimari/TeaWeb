'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import AccountPanel, { preferredMode, type AccountMode } from './AccountPanel';
import Book from './Book';
import TeapotStage, { WIDE, type PotHandle } from './TeapotStage';
import { CupPanel, LinePanel, TimerPanel, ordinal } from './panels';
import { useGraffiti } from './useGraffiti';
import { useTeaState } from './useTeaState';
import type { BookState } from '@/lib/graffiti';
import { formatClock } from '@/lib/timer';
import type { Part } from '@/lib/teapot-scene';

type Panel = Part | 'account';
const TITLES: Record<Panel, string> = { spout: 'Tea timer', body: 'Join the line', cup: 'The first five', account: 'Your account' };

export default function TeaParty({ book }: { book: BookState }) {
  const [open, setOpen] = useState<Panel | null>(null), [reason, setReason] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const trigger = useRef<HTMLElement | null>(null);
  const panel = useRef<HTMLElement>(null);
  // The shared line and timer: the pot's badge and the spout's clock stay current with everyone's changes.
  const graffiti = useGraffiti(book), pot = useRef<PotHandle>(null), { viewer } = graffiti.book;
  const tea = useTeaState(graffiti.refresh), timer = tea.timer, place = tea.state?.line.me ?? null;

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
  // From the account card to the book, for an admin about to look after it: the first mark's own controls.
  const toBook = () => { trigger.current = document.querySelector<HTMLElement>('.book [data-id] .moderate summary, .book-head button'); close(); };
  // The way back from the pot to the mark the visitor came from (stacked screens, where the pot is a scroll away).
  const [returnTo, setReturnTo] = useState<{ id: string; title: string } | null>(null);
  const backToMark = () => {
    const at = returnTo && document.querySelector<HTMLElement>(`.book [data-id="${returnTo.id}"]`); setReturnTo(null);
    if (!at) return;
    at.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
    at.querySelector<HTMLElement>('button, [data-see]')?.focus({ preventScroll: true });
  };
  // Signing in is a task of its own: at every size the card is modal, and everything behind it rests (inert) until it
  // closes. The tea panels stay beside a live pot; on wide screens one lies over the book, so only the book rests.
  const modal = open === 'account';
  const [flat, setFlat] = useState(false); // no 3D on this device: the book says what is on the pot instead of pointing at it
  const [covered, setCovered] = useState(false);
  useEffect(() => {
    const media = window.matchMedia(WIDE), update = () => setCovered(open !== null && media.matches);
    update(); media.addEventListener('change', update); return () => media.removeEventListener('change', update);
  }, [open]);
  // Focus returns to the part's label after the panel has gone (on phones the labels reappear only then).
  useEffect(() => {
    const from = trigger.current; if (open !== null || covered || !from) return;
    (from.isConnected ? from : document.querySelector<HTMLElement>('.account'))?.focus({ preventScroll: !from.closest('.book') });
  }, [open, covered]);
  // Escape closes the panel wherever the focus has gone. In the modal card Tab goes round, as in any dialog.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { close(); return; }
      if (event.key !== 'Tab' || !modal || !panel.current) return;
      const stops = [...panel.current.querySelectorAll<HTMLElement>('button, input')].filter((n) => n.offsetWidth > 0), now = document.activeElement;
      // Every Tab is ours: Safari's default Tab skips buttons, so letting the browser move between them walks out of the card.
      const at = stops.indexOf(now as HTMLElement), step = event.shiftKey ? -1 : 1;
      event.preventDefault();
      stops[at < 0 ? (event.shiftKey ? stops.length - 1 : 0) : (at + step + stops.length) % stops.length]?.focus();
    };
    document.addEventListener('keydown', onKeyDown); return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, modal, close]);
  // Focus moves into a panel once, when it opens: to its first action, or to the panel itself while it loads.
  // Live changes (someone else's timer, your place moving up) never move it; the panels handle your own actions.
  useEffect(() => { if (open && panel.current) (panel.current.querySelector<HTMLElement>('[data-autofocus]') ?? panel.current).focus(); }, [open]);

  const badges = {
    spout: timer.status === 'running' ? formatClock(timer.remainingMs) : timer.status === 'ready' ? 'Ready' : undefined,
    body: place ? ordinal(place) : undefined,
  };

  return <main className="tea">
    {/* A small utility bar: the name, and the one account control. Everything else on the page is the work. */}
    <header className="topbar" inert={modal}>
      <h1 className="mark">The Tea Party</h1>
      <button type="button" className="account" onClick={(event) => { setReason(''); setMode('sign-in'); resume.current = null; openPart('account', event.currentTarget); }}>{!graffiti.sure ? 'Account' : viewer ? viewer.name : 'Sign in'}</button>
    </header>
    {/* The installation's wall label: one statement and the one instruction, measured so the sculpture keeps clear. */}
    <div className="band band-top label" inert={modal}>
      <p className="say headline">The pot’s <span className="accent">on.</span></p>
      <p className="say hint">Turn it. Tap the spout, the pot or the cup.</p>
    </div>
    <Book graffiti={graffiti} pot={pot} announce={setAnnouncement} askToSignIn={askToSignIn} inert={covered || modal} flat={flat} onShow={setReturnTo}/>
    <TeapotStage ref={pot} onOpen={openPart} active={open === 'account' ? null : open} badges={badges} marks={graffiti.marks} inert={modal} onFlat={setFlat}/>
    {returnTo && <div className="band band-bottom" inert={modal}>
      <p className="say return"><button type="button" className="button quiet back" onClick={backToMark}>Back to “{returnTo.title}”</button></p>
    </div>}
    {open && <section ref={panel} className={`panel panel-${open}`} role="dialog" aria-modal={modal} aria-label={TITLES[open]} tabIndex={-1}>
      <button type="button" className="close" onClick={close} aria-label={`Close ${TITLES[open].toLowerCase()}`}><X size={18} aria-hidden/></button>
      {open === 'spout' && <TimerPanel tea={tea}/>}
      {open === 'body' && <LinePanel tea={tea} announce={setAnnouncement}/>}
      {open === 'account' && <AccountPanel graffiti={graffiti} reason={reason} mode={mode} announce={setAnnouncement} close={close} signedIn={signedIn} toBook={toBook}/>}
      {open === 'cup' && <CupPanel timeZone={tea.state?.timeZone ?? 'Europe/Riga'}/>}
    </section>}
    <p className="sr-only" role="status" aria-live="polite">{announcement}</p>
    <p className="sr-only" role="status" aria-live="assertive">{timer.status === 'ready' ? 'The pot’s ready.' : ''}</p>
  </main>;
}
