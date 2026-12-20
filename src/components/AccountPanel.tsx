'use client';
// Registration, sign-in, sign-out and the one-time admin claim, in the one modal card.
import { useEffect, useRef, useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import { FIELD, credentialsSchema, registrationSchema } from '@/lib/validation';
import type { Viewer } from '@/lib/graffiti';
import type { AccountAction, CallError, Graffiti } from './useGraffiti';

export type AccountMode = 'sign-in' | 'register';
type Props = { graffiti: Graffiti; reason: string; mode: AccountMode; announce: (message: string) => void; close: () => void; signedIn: (who: Viewer) => void; toBook: () => void };
type Problem = { field?: string; message: string; code?: string } | null;
const SEEN = 'tea-member-seen'; // this device has had an account before: gated actions open on Sign in, not Create
export const preferredMode = (): AccountMode => { try { return localStorage.getItem(SEEN) ? 'sign-in' : 'register'; } catch { return 'register'; } };
const remember = () => { try { localStorage.setItem(SEEN, '1'); } catch { /* not remembered */ } };

export default function AccountPanel({ graffiti, reason, mode: initialMode, announce, close, signedIn, toBook }: Props) {
  const { viewer, accounts } = graffiti.book, { sure } = graffiti;
  const [mode, setMode] = useState(initialMode), joining = mode === 'register';
  const [busy, setBusy] = useState(false), [problem, setProblem] = useState<Problem>(null), [claimed, setClaimed] = useState(false);
  // What was typed survives switching between the two forms; the password never does.
  const [username, setUsername] = useState(''), [name, setName] = useState('');
  const form = useRef<HTMLFormElement>(null), tried = useRef<AccountAction | null>(null), invalid = problem?.field;
  useEffect(() => { if (problem) form.current?.querySelector<HTMLElement>(problem.field ? `[name="${problem.field}"]` : 'input')?.focus(); }, [problem]);
  // The card is the task until it closes. When whatever had the focus goes away (the claim form, the button that asked
  // again), the card itself takes it, so Tab and Escape carry on from here.
  useEffect(() => { if (document.activeElement === document.body) document.querySelector<HTMLElement>('.panel-account')?.focus(); });

  // What came of the last thing tried, now that the server has said who this is.
  function settle(who: Viewer | null) {
    const action = tried.current; tried.current = null;
    if (action === 'register' || action === 'sign-in') {
      if (who) { remember(); announce(`You’re signed in as ${who.name}.`); signedIn(who); }
      else setProblem({ message: 'That didn’t go through, so you’re not signed in. Try again.' });
    }
    if (action === 'sign-out') { if (who) setProblem({ message: 'That didn’t go through, so you’re still signed in. Try again.' }); else { announce('You’re signed out.'); close(); } }
    if (action === 'claim-admin') {
      if (who?.admin) { setClaimed(true); announce('You look after the book now.'); }
      else setProblem({ message: who?.canClaim ? 'The claim didn’t go through. The key is still unused, so you can try again.' : 'That key has already been used.' });
    }
  }
  // Buttons stay focusable while something is on its way (aria-disabled), and a second press does nothing.
  async function run(ask: () => Promise<Viewer | null>) {
    if (busy) return;
    setBusy(true); setProblem(null);
    try { settle(await ask()); }
    catch (e) {
      const { message, field, code } = e as CallError;
      if (code === 'claim-unconfirmed') { setMode('sign-in'); setUsername(viewer?.username ?? username); }
      if (code !== 'unsure') setProblem({ message, field, code });
    }
    finally { setBusy(false); }
  }
  const act = (action: AccountAction, body: object) => { if (!busy) tried.current = action; return run(() => graffiti.account(action, { ...body })); };
  function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return;
    const parsed = (joining ? registrationSchema : credentialsSchema).safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.success) { const [issue] = parsed.error.issues; setProblem({ field: String(issue.path[0]), message: issue.message }); return; }
    act(joining ? 'register' : 'sign-in', parsed.data);
  }
  const switchTo = (next: AccountMode) => { if (busy || next === mode) return; setMode(next); setProblem(null); };
  const field = (id: string, label: string, input: React.InputHTMLAttributes<HTMLInputElement>, hint?: string) => <div className="field">
    <label htmlFor={`account-${id}`}>{label}</label>
    <input id={`account-${id}`} name={id} aria-invalid={invalid === id} aria-describedby={invalid === id ? 'account-problem' : hint ? `account-${id}-hint` : undefined} {...input}/>
    {invalid === id ? <span id="account-problem" className="field-error" role="alert">{problem!.message}</span> : hint && <span id={`account-${id}-hint`} className="note">{hint}</span>}
  </div>;
  const general = problem && !problem.field && <p className="form-error" role="alert">{problem.message}</p>;
  const spinner = busy && <LoaderCircle className="spin" size={18} aria-hidden/>;
  const pending = { 'aria-disabled': busy, 'aria-busy': busy };

  // Something was sent and nothing has said what came of it. The forms wait underneath, as they were filled in.
  const unsure = !sure && <>
    <h2 className="panel-title">Not sure yet</h2>
    <p className="panel-lede" role="alert">The connection dropped, so this page can’t tell whether you’re signed in. Anything you’ve drawn is safe on this device.</p>
    <div className="actions"><button type="button" className="button primary" autoFocus {...pending} onClick={() => run(graffiti.whoAmI)}>{spinner}Check again</button></div>
  </>;

  if (viewer) return <div className="panel-body">
    {unsure}
    <h2 className="panel-title" hidden={!sure}>Hello, {viewer.name}</h2>
    {viewer.admin
      ? <div className="admin-note" hidden={!sure}>
        <p className="panel-lede">{claimed ? 'You look after the book now.' : `You’re signed in as ${viewer.username}, and you look after the book.`} Under every mark there’s <strong>Look after this mark</strong>: take it off the teapot, hide it from everyone, or put it back.</p>
        <div className="actions"><button type="button" className="button primary" data-autofocus onClick={toBook}>Go to the book</button></div>
      </div>
      : <p className="panel-lede" hidden={!sure}>You’re signed in as {viewer.username}. You can publish drawings and put marks on the teapot.</p>}
    {viewer.canClaim && <form ref={form} className="join" hidden={!sure} noValidate onSubmit={(event) => {
      event.preventDefault(); const key = String(new FormData(event.currentTarget).get('key') ?? '').trim();
      if (!key) { setProblem({ field: 'key', message: 'Enter the admin key.' }); return; }
      act('claim-admin', { key });
    }}>
      {field('key', 'Admin key', { type: 'password', autoComplete: 'off', maxLength: FIELD.adminKey.max }, 'Only for whoever runs this site. It works once.')}
      <button type="submit" className="button quiet" {...pending}>{spinner}Claim admin</button>
    </form>}
    {general}
    <div className="actions panel-foot" hidden={!sure}><button type="button" className="button quiet" data-autofocus={!viewer.admin || undefined} {...pending} onClick={() => act('sign-out', {})}>Sign out</button></div>
  </div>;

  if (!accounts) return <div className="panel-body">
    <h2 className="panel-title">Accounts are off</h2>
    <p className="panel-lede" role="alert">Signing in is switched off on this site right now, so drawings can’t be published or put on the teapot. You can still browse, draw (your drawing stays on this device), use the timer and join the line.</p>
  </div>;
  return <div className="panel-body">
    {unsure}
    <div className="modes" role="group" aria-label="Account" hidden={!sure}>
      <button type="button" className="mode" aria-pressed={!joining} onClick={() => switchTo('sign-in')}>Sign in</button>
      <button type="button" className="mode" aria-pressed={joining} onClick={() => switchTo('register')}>Create an account</button>
    </div>
    <h2 className="sr-only" hidden={!sure}>{joining ? 'Create an account' : 'Sign in'}</h2>
    <p className="panel-lede" hidden={!sure}>{reason || (joining ? 'Publish drawings and put marks on the teapot. The line and the timer don’t need an account.' : 'Welcome back. The line and the timer don’t need an account.')}</p>
    <form ref={form} key={mode} className="join" hidden={!sure} onSubmit={submit} noValidate>
      {/* autoFocus: each of the two forms starts at its first field, when the card opens and when the visitor switches. */}
      {field('username', 'Username', { 'autoComplete': 'username', 'autoCapitalize': 'none', 'spellCheck': false, 'maxLength': FIELD.username.max, 'autoFocus': true, 'value': username, 'onChange': (e) => setUsername(e.target.value), ...{ 'data-autofocus': true } }, joining ? `${FIELD.username.min}–${FIELD.username.max} letters (a–z), numbers or _` : undefined)}
      {joining && field('name', 'Display name', { autoComplete: 'nickname', maxLength: FIELD.name.max, value: name, onChange: (e) => setName(e.target.value) }, 'Shown beside your drawings.')}
      {field('password', 'Password', { type: 'password', autoComplete: joining ? 'new-password' : 'current-password', maxLength: FIELD.password.max }, joining ? `At least ${FIELD.password.min} characters. There’s no email, so keep it safe.` : undefined)}
      {general}
      <button type="submit" className="button primary submit" {...pending}>{spinner}{busy ? (joining ? 'Creating your account…' : 'Signing in…') : joining ? 'Create account' : 'Sign in'}</button>
    </form>
  </div>;
}
