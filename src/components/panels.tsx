'use client';
// The three panels. The line and the timer are shared by everyone on the site (see useTeaState); a panel
// only ever shows the server's state, and disables its actions when the server can't be reached.
import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, LoaderCircle, Play, RotateCw } from 'lucide-react';
import { PRESETS, durationMs, formatClock } from '@/lib/timer';
import { rowsThatFit, windowStart } from '@/lib/line';
import type { LastFive } from '@/lib/tea';
import type { Tea } from './useTeaState';

const ordinals = new Intl.PluralRules('en', { type: 'ordinal' });
const suffix: Record<string, string> = { one: 'st', two: 'nd', few: 'rd', other: 'th' };
export const ordinal = (n: number) => `${n}${suffix[ordinals.select(n)]}`;
const clockTime = (iso: string, timeZone: string) => new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', timeZone });
const dayAndTime = (iso: string, timeZone: string) => new Date(iso).toLocaleString(undefined, { weekday: 'long', hour: 'numeric', minute: '2-digit', timeZone });
const Loading = ({ children }: { children: string }) => <p className="loading"><LoaderCircle className="spin" size={18} aria-hidden/> {children}</p>;
const Unavailable = ({ message, id, retry }: { message: string; id?: string; retry?: () => void }) => <div className="unavailable">
  <p id={id} className="form-error" role="alert">{message}</p>
  {retry && <button type="button" className="button quiet small" onClick={retry}><RotateCw size={16} aria-hidden/>Try again</button>}
</div>;
// The business day's own city, from its time zone: Europe/Riga → Riga, America/New_York → New York.
export const cityOf = (timeZone: string) => timeZone.split('/').at(-1)!.replaceAll('_', ' ');

// ---- The shared tea timer ----------------------------------------------------------------------------
// admin: only an admin may start a timer (the server checks again). Everyone sees it, and anyone can stop or clear it.
export function TimerPanel({ tea, admin }: { tea: Tea; admin: boolean }) {
  const [minutes, setMinutes] = useState('3'), [seconds, setSeconds] = useState('0');
  const [problem, setProblem] = useState(''), [busy, setBusy] = useState(false), [note, setNote] = useState('');
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(() => ('Notification' in globalThis ? Notification.permission : 'unsupported'));
  const { timer, state, error } = tea;
  const offline = Boolean(error) || !state;
  // Focus follows only your own actions: when your Start or Stop replaces the panel's content, focus moves to
  // the new content's first control. A change made by someone else never moves it; if it removes the control you
  // were on, focus rests on the panel itself rather than falling out of it.
  const ownAction = useRef(false), body = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const panel = body.current?.closest<HTMLElement>('.panel');
    if (ownAction.current) { ownAction.current = false; panel?.querySelector<HTMLElement>('[data-autofocus]')?.focus(); }
    else if (panel && document.activeElement === document.body) panel.focus();
  }, [timer.status, timer.version]);

  async function act(run: () => Promise<{ started?: boolean; stopped?: boolean }>, otherwise: string) {
    if (busy) return;
    setBusy(true); setProblem(''); setNote(''); ownAction.current = true;
    try { const result = await run(); if (result.started === false || result.stopped === false) setNote(otherwise); }
    catch (e) { ownAction.current = false; setProblem((e as Error).message); }
    finally { setBusy(false); }
  }
  const start = (name: string, ms?: number) => act(() => tea.startTimer(name, ms), 'Someone else put the pot on first. This is their timer.');
  const stop = () => act(() => tea.stopTimer(timer.version), 'That timer had already changed. This is the current one.');
  function startCustom(event: React.FormEvent) {
    event.preventDefault();
    const ms = durationMs(Number(minutes), Number(seconds));
    if (ms === null) { setProblem('Choose between 1 second and 60 minutes.'); return; }
    start('Custom', ms);
  }
  // Notifications are this device's choice; permission is asked for only when the visitor presses the button.
  async function askToNotify() {
    if (!('Notification' in window)) return;
    const result = await Notification.requestPermission();
    setPermission(result);
    if (result === 'granted') tea.setNotify(true);
  }
  const notifyControl = <>
    {permission === 'default' && <button type="button" className="link" onClick={askToNotify}>Notify me on this device when it’s ready</button>}
    {permission === 'granted' && !tea.notify && <button type="button" className="link" onClick={() => tea.setNotify(true)}>Notify me on this device when it’s ready</button>}
    {permission === 'granted' && tea.notify && <p className="note">This device will show a notification when the pot’s ready, while this page is open in the background. <button type="button" className="link inline" onClick={() => tea.setNotify(false)}>Turn off</button></p>}
    {permission === 'denied' && <p className="note">Notifications are blocked for this site in your browser settings.</p>}
  </>;
  const label = timer.label === 'Custom' ? 'Custom pour' : timer.label ?? 'The tea';
  const adminsOnly = <p className="note admin-only" role="note">Only an admin can start the timer.</p>;
  const feedback = <>{note && <p className="note" role="status">{note}</p>}{(problem || error) && <Unavailable message={problem || error!} retry={problem ? undefined : tea.refresh}/>}</>;

  if (!state) return <div className="panel-body" ref={body}><h2 className="panel-title">Tea timer</h2>{error ? <Unavailable message={error} retry={tea.refresh}/> : <Loading>Checking the pot…</Loading>}</div>;
  if (timer.status === 'ready') return <div className="panel-body" ref={body}>
    <h2 className="panel-title">The pot’s ready.</h2>
    <p className="panel-lede" role="status">{label} has steeped for {formatClock(timer.durationMs ?? 0)}. Pour up.</p>
    <div className="actions">
      <button type="button" className="button primary" data-autofocus onClick={stop} disabled={busy || offline}>Clear the timer</button>
      {admin && timer.label && timer.label !== 'Custom' && <button type="button" className="button quiet" onClick={() => start(timer.label!)} disabled={busy || offline}>Brew another {timer.label}</button>}
    </div>
    <div className="panel-foot">{feedback}{!admin && adminsOnly}<p className="note">Everyone here sees Ready until someone clears it or an admin puts the next pot on.</p></div>
  </div>;
  if (timer.status === 'running') return <div className="panel-body" ref={body}>
    <h2 className="panel-title">{label}</h2>
    <p className="clock" aria-live="off">{formatClock(timer.remainingMs)}</p>
    <p className="panel-lede">One pot for the whole party: every screen here counts down to {timer.deadline && clockTime(timer.deadline, state?.timeZone ?? 'Europe/Riga')}. Anyone can stop it.</p>
    <div className="actions"><button type="button" className="button quiet" data-autofocus onClick={stop} disabled={busy || offline}>Stop the timer</button></div>
    <div className="panel-foot">{notifyControl}{feedback}</div>
  </div>;
  if (!admin) return <div className="panel-body" ref={body}>
    <h2 className="panel-title">Tea timer</h2>
    <p className="panel-lede">One timer for the whole party. When an admin puts the pot on, everyone here watches it count down.</p>
    <div className="panel-foot">{adminsOnly}{feedback}</div>
  </div>;
  return <div className="panel-body" ref={body}>
    <h2 className="panel-title">Tea timer</h2>
    <p className="panel-lede">One timer for the whole party. Put the pot on and everyone here watches it count down.</p>
    {/* Two distinct ways to start: a tea starts the moment it's pressed; your own time waits for its Start. */}
    <section className="start-group" aria-labelledby="presets-title">
      <h3 id="presets-title" className="group-title">Start a tea now</h3>
      <div className="presets" role="group" aria-labelledby="presets-title">
        {PRESETS.map((preset, index) => <button key={preset.label} type="button" className="preset" data-autofocus={index === 0 || undefined} onClick={() => start(preset.label)} disabled={busy || offline}>
          <span className="preset-name"><Play size={14} aria-hidden/>{preset.label}</span><span className="preset-time">{preset.minutes} min</span>
        </button>)}
      </div>
    </section>
    <div className="panel-foot">
      <form className="custom" onSubmit={startCustom} noValidate aria-labelledby="custom-title" aria-describedby={problem ? 'timer-error' : undefined}>
        <h3 id="custom-title" className="group-title">Or set your own time</h3>
        <label className="field"><span>Minutes</span><input inputMode="numeric" value={minutes} onChange={(e) => setMinutes(e.target.value)} aria-invalid={!!problem}/></label>
        <label className="field"><span>Seconds</span><input inputMode="numeric" value={seconds} onChange={(e) => setSeconds(e.target.value)} aria-invalid={!!problem}/></label>
        <button type="submit" className="button primary" disabled={busy || offline}>Start</button>
      </form>
      {note && <p className="note" role="status">{note}</p>}
      {(problem || error) && <Unavailable id="timer-error" message={problem || error!} retry={problem ? undefined : tea.refresh}/>}
    </div>
  </div>;
}

// ---- Join the line ----------------------------------------------------------------------------------
// Anyone can see the line; taking a place needs an account, and the place is held under it, by its own display name.
// member: who is signed in here (null: a guest). signIn opens the account card and comes back here afterwards.
type LineProps = { tea: Tea; announce: (message: string) => void; member: { name: string } | null; accounts: boolean; signIn: (from: HTMLElement) => void };
export function LinePanel({ tea, announce, member, accounts, signIn }: LineProps) {
  const [problem, setProblem] = useState('');
  const [busy, setBusy] = useState(false);
  const [rows, setRows] = useState(5), [from, setFrom] = useState<number | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const { state, error } = tea, line = state?.line;
  useEffect(() => {
    const node = list.current; if (!node) return;
    const observer = new ResizeObserver(() => setRows(rowsThatFit(node.clientHeight, 2.5 * parseFloat(getComputedStyle(document.documentElement).fontSize))));
    observer.observe(node); return () => observer.disconnect();
  }, [line?.me]);

  // Once the line has loaded, focus follows to its one action (sign in, join or leave), if focus is still in the panel.
  const ready = Boolean(line), inLine = Boolean(line?.me), signedIn = Boolean(member);
  useEffect(() => {
    const target = document.querySelector<HTMLElement>('.panel-body [data-autofocus]');
    if (ready && target && target.closest('.panel')?.contains(document.activeElement)) target.focus();
  }, [ready, inLine, signedIn]);

  async function joinLine() {
    if (busy || error) return; // a second click while the first is in flight does nothing; nobody joins while offline
    setBusy(true); setProblem('');
    try { const next = await tea.join(); setFrom(null); if (next.line.me) announce(`You’re in. You’re ${ordinal(next.line.me)} in today’s line.`); }
    catch (e) { setProblem((e as Error).message); }
    finally { setBusy(false); }
  }
  async function leaveLine() {
    setBusy(true); setProblem('');
    try { await tea.leave(); announce('You left the line.'); }
    catch (e) { setProblem((e as Error).message); }
    finally { setBusy(false); }
  }

  const paused = error && <Unavailable message={`${error} Joining is paused until it’s back.`} retry={tea.refresh}/>;
  if (!line) return <div className="panel-body"><h2 className="panel-title">Join the line</h2>{paused || <Loading>Finding the line…</Loading>}</div>;
  if (!line.me) return <div className="panel-body">
    <h2 className="panel-title">Join the line</h2>
    <p className="panel-lede">{line.total === 0 ? 'Nobody’s here yet. You could be first.' : `${line.total} ${line.total === 1 ? 'person is' : 'people are'} in today’s line.`} {member ? `Pull up a chair: you’ll be in line as ${member.name}.` : accounts ? 'Pull up a chair: sign in and your place is kept on every device.' : 'Taking a place needs an account, and accounts are switched off right now.'}</p>
    {paused}
    {line.total > 0 && <div className="roster roster-preview">
      <ol role="list" aria-label="Today’s line">
        {line.entries.map((entry) => <li key={entry.position}><span className="place">{entry.position}</span><span className="name">{entry.name}</span><time dateTime={entry.joinedAt}>{clockTime(entry.joinedAt, state!.timeZone)}</time></li>)}
      </ol>
    </div>}
    <div className="join panel-foot">
      {problem && <p className="form-error" role="alert">{problem}</p>}
      {member
        ? <button type="button" className="button primary" data-autofocus onClick={joinLine} disabled={busy || Boolean(error)} aria-busy={busy}>{busy && <LoaderCircle className="spin" size={18} aria-hidden/>}Join as {member.name}</button>
        : accounts && <button type="button" className="button primary" data-autofocus onClick={(event) => signIn(event.currentTarget)}>Sign in to join</button>}
    </div>
  </div>;

  const start = windowStart(from, line.me, line.total, rows), visible = line.entries.slice(start, start + rows);
  return <div className="panel-body panel-line">
    <h2 className="panel-title">You’re {ordinal(line.me)} in line</h2>
    <p className="panel-lede">{line.total === 1 ? 'Just you so far. The kettle’s warming.' : `${line.total} people are in today’s line, and it updates as people come and go.`}</p>
    {(problem || error) && <Unavailable message={problem || error!} retry={problem ? undefined : tea.refresh}/>}
    <div ref={list} className="roster">
      <ol role="list" aria-label={`Today’s line, places ${start + 1} to ${start + visible.length} of ${line.total}`}>
        {visible.map((entry) => <li key={entry.position} className={entry.mine ? 'mine' : undefined} aria-current={entry.mine || undefined}>
          <span className="place">{entry.position}</span><span className="name">{entry.name}{entry.mine && <span className="you"> (you)</span>}</span><time dateTime={entry.joinedAt}>{clockTime(entry.joinedAt, state!.timeZone)}</time>
        </li>)}
      </ol>
    </div>
    <div className="line-foot panel-foot">
      {line.total > rows && <nav className="pager" aria-label="Browse the line">
        <button type="button" className="icon-button" onClick={() => setFrom(start - rows)} disabled={start === 0} aria-label="Earlier places"><ChevronLeft size={20} aria-hidden/></button>
        <button type="button" className="icon-button" onClick={() => setFrom(start + rows)} disabled={start + rows >= line.total} aria-label="Later places"><ChevronRight size={20} aria-hidden/></button>
      </nav>}
      <button type="button" className="button quiet" data-autofocus onClick={leaveLine} disabled={busy || Boolean(error)}>Leave the line</button>
    </div>
  </div>;
}

// ---- Last five ------------------------------------------------------------------------------------
// Who joined the line while the last finished timer ran, newest first. It changes only when a timer reaches its
// deadline, which no server event announces, so an open cup reads it again when this page sees the timer go Ready
// (once per timer, and once more if the server hadn't reached the deadline yet by its own clock).
export function LastFivePanel({ timeZone, timer }: { timeZone: string; timer: Tea['timer'] }) {
  const [result, setResult] = useState<LastFive | null>(null);
  const [error, setError] = useState(''), [attempt, setAttempt] = useState(0);
  const finished = timer.status === 'ready' ? timer.version : null;
  useEffect(() => {
    let current = true, again = 0;
    const read = (late: boolean) => fetch('/api/last-five', { cache: 'no-store', signal: AbortSignal.timeout(15_000) })
      .then(async (r) => {
        const data = await r.json().catch(() => ({})); if (!r.ok) throw new Error(data.error || UNREACHABLE); if (!current) return;
        setResult(data); setError('');
        if (!late && finished !== null && (data as LastFive).run?.version !== finished) again = window.setTimeout(() => read(true), 1_500);
      })
      .catch((e: Error) => { if (current) setError(e.name === 'TimeoutError' || e.name === 'TypeError' ? UNREACHABLE : e.message); });
    read(false);
    return () => { current = false; window.clearTimeout(again); };
  }, [attempt, finished]);
  const retry = () => { setError(''); setAttempt((n) => n + 1); };
  if (!result) return <div className="panel-body"><h2 className="panel-title">Last five</h2>{error ? <Unavailable message={error} retry={retry}/> : <Loading>Finding the last five…</Loading>}</div>;
  const { run, entries } = result, label = run?.label === 'Custom' ? 'a custom pour' : run?.label;
  return <div className="panel-body">
    <h2 className="panel-title">Last five</h2>
    {run
      ? <p className="archive-date">{label}, ready <time dateTime={run.deadline}>{dayAndTime(run.deadline, timeZone)}</time></p>
      : null}
    <p className="panel-lede">{run ? 'The most recent people to join the line while the last timer ran, newest first.' : 'No timer has finished yet. When one does, the last five people who joined the line while it ran appear here.'}</p>
    {error && <Unavailable message={error} retry={retry}/>}
    {run && (entries.length === 0
      ? <p className="empty" data-autofocus tabIndex={-1}>Nobody joined the line while that timer ran.</p>
      : <ol className="first-five" aria-label="Last five, newest first">{entries.map((entry, i) => <li key={`${entry.joinedAt}-${i}`}><span className="place">{i + 1}</span><span className="name">{entry.name}</span><time dateTime={entry.joinedAt}>{clockTime(entry.joinedAt, timeZone)}</time></li>)}</ol>)}
    {run && entries.length > 0 && entries.length < 5 && <p className="note">Just {entries.length} {entries.length === 1 ? 'person' : 'people'} joined while it ran.</p>}
    <p className="note panel-foot">It changes when the next timer reaches its deadline. A timer stopped early doesn’t count. Times are {cityOf(timeZone)} time.</p>
  </div>;
}
const UNREACHABLE = 'The last five can’t be reached right now.';
