'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import AccountPanel from './AccountPanel';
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
  // A guest who publishes or places is asked to sign in first; closing the card brings them back to that button.
  const askToSignIn = (why: string, from: HTMLElement) => { setReason(why); openPart('account', from); };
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
    (from.isConnected ? from : document.querySelector<HTMLElement>('.account'))?.focus({ preventScroll: true });
  }, [open, covered]);
  // Escape closes the panel wherever the focus has gone. In the modal card Tab goes round, as in any dialog.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { close(); return; }
      if (event.key !== 'Tab' || !modal || !panel.current) return;
      const stops = [...panel.current.querySelectorAll<HTMLElement>('button, input')].filter((n) => n.offsetWidth > 0), now = document.activeElement;
      const [edge, other] = event.shiftKey ? [stops[0], stops.at(-1)] : [stops.at(-1), stops[0]];
      if (now === edge || (event.shiftKey && now === panel.current) || !panel.current.contains(now)) { event.preventDefault(); other?.focus(); }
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
    {/* The artwork's voice. Fixed, art-directed placement (the tilt and overlap are set in CSS, never random);
        the camera and the callouts keep the sculpture clear of every .say block. */}
    <header className="band band-top" inert={modal}>
      <p className="say shout">The pot’s on. <span className="sticker">Who’s next?</span></p>
      <div className="say corner">
        <h1 className="mark">The Tea Party</h1>
        <a className="to-pot" href="#pot">See the teapot</a>
        <button type="button" className="account" onClick={(event) => { setReason(''); openPart('account', event.currentTarget); }}>{!graffiti.sure ? 'Account' : viewer ? viewer.name : 'Sign in'}</button>
      </div>
    </header>
    <Book graffiti={graffiti} pot={pot} announce={setAnnouncement} askToSignIn={askToSignIn} inert={covered || modal} flat={flat}/>
    <TeapotStage ref={pot} onOpen={openPart} active={open === 'account' ? null : open} badges={badges} marks={graffiti.marks} inert={modal} onFlat={setFlat}/>
    <footer className="band band-bottom" inert={modal}>
      <p className="say chaos"><span className="thin">A little chaos.</span> <span className="heavy">A lot of tea.</span></p>
      <p className="say tag">Pull up. Pour up.</p>
      <p className="say hint">Spin the pot. Tap the spout, the pot or the cup.</p>
    </footer>
    {open && <section ref={panel} className={`panel panel-${open}`} role="dialog" aria-modal={modal} aria-label={TITLES[open]} tabIndex={-1}>
      <button type="button" className="close" onClick={close} aria-label={`Close ${TITLES[open].toLowerCase()}`}><X size={18} aria-hidden/></button>
      {open === 'spout' && <TimerPanel tea={tea}/>}
      {open === 'body' && <LinePanel tea={tea} announce={setAnnouncement}/>}
      {open === 'account' && <AccountPanel graffiti={graffiti} reason={reason} announce={setAnnouncement} close={close}/>}
      {open === 'cup' && <CupPanel timeZone={tea.state?.timeZone ?? 'Europe/Riga'}/>}
    </section>}
    <p className="sr-only" role="status" aria-live="polite">{announcement}</p>
    <p className="sr-only" role="status" aria-live="assertive">{timer.status === 'ready' ? 'The pot’s ready.' : ''}</p>
  </main>;
}
