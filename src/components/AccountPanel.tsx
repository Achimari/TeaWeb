'use client';
// Registration, sign-in, sign-out and the one-time admin claim, in the same card as the tea panels.
import { useEffect, useRef, useState } from 'react';
import { LoaderCircle } from 'lucide-react';
import { FIELD, credentialsSchema, registrationSchema } from '@/lib/validation';
import type { Viewer } from '@/lib/graffiti';
import type { AccountAction, CallError, Graffiti } from './useGraffiti';

type Props = { graffiti: Graffiti; reason: string; announce: (message: string) => void; close: () => void };
type Problem = { field?: string; message: string } | null;

export default function AccountPanel({ graffiti, reason, announce, close }: Props) {
  const { viewer, accounts } = graffiti.book, { sure } = graffiti;
  const [joining, setJoining] = useState(false), [busy, setBusy] = useState(false), [problem, setProblem] = useState<Problem>(null);
  const form = useRef<HTMLFormElement>(null), tried = useRef<AccountAction | null>(null), invalid = problem?.field;
  useEffect(() => { if (problem) form.current?.querySelector<HTMLElement>(problem.field ? `[name="${problem.field}"]` : 'input')?.focus(); }, [problem]);
  // The card is the task until it closes. When whatever had the focus goes away (the claim form, the button that asked
  // again), the card itself takes it, so Tab and Escape carry on from here.
  useEffect(() => { if (document.activeElement === document.body) document.querySelector<HTMLElement>('.panel-account')?.focus(); });

  // What came of the last thing tried, now that the server has said who this is.
  function settle(who: Viewer | null) {
    const action = tried.current; tried.current = null;
    if (action === 'register' || action === 'sign-in') { if (who) { announce(`You’re signed in as ${who.name}.`); close(); } else setProblem({ message: 'That didn’t go through, so you’re not signed in. Try again.' }); }
    if (action === 'sign-out') { if (who) setProblem({ message: 'That didn’t go through, so you’re still signed in. Try again.' }); else { announce('You’re signed out.'); close(); } }
    if (action === 'claim-admin') { if (who?.admin) announce('You’re the admin now.'); else setProblem({ message: 'The key didn’t go through. Try again.' }); }
  }
  // Buttons stay focusable while something is on its way (aria-disabled), and a second press does nothing.
  async function run(ask: () => Promise<Viewer | null>) {
    if (busy) return;
    setBusy(true); setProblem(null);
    try { settle(await ask()); }
    catch (e) { const { message, field, code } = e as CallError; if (code !== 'unsure') setProblem({ message, field }); }
    finally { setBusy(false); }
  }
  const act = (action: AccountAction, body: object) => { if (!busy) tried.current = action; return run(() => graffiti.account(action, { ...body })); };
  function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault(); if (busy) return;
    const parsed = (joining ? registrationSchema : credentialsSchema).safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    if (!parsed.success) { const [issue] = parsed.error.issues; setProblem({ field: String(issue.path[0]), message: issue.message }); return; }
    act(joining ? 'register' : 'sign-in', parsed.data);
  }
  const field = (name: string, label: string, input: React.InputHTMLAttributes<HTMLInputElement>, hint?: string) => <div className="field">
    <label htmlFor={`account-${name}`}>{label}</label>
    <input id={`account-${name}`} name={name} aria-invalid={invalid === name} aria-describedby={invalid === name ? 'account-problem' : hint ? `account-${name}-hint` : undefined} {...input}/>
    {invalid === name ? <span id="account-problem" className="field-error" role="alert">{problem!.message}</span> : hint && <span id={`account-${name}-hint`} className="note">{hint}</span>}
  </div>;
  const general = problem && !problem.field && <p className="form-error" role="alert">{problem.message}</p>;
  const spinner = busy && <LoaderCircle className="spin" size={18} aria-hidden/>;

  const pending = { 'aria-disabled': busy, 'aria-busy': busy };
  // Something was sent and its answer never came. The forms wait underneath, as they were filled in.
  const unsure = !sure && <>
    <h2 className="panel-title">Not sure yet</h2>
    <p className="panel-lede" role="alert">The connection dropped, so this page can’t tell whether you’re signed in. Anything you’ve drawn is safe on this device.</p>
    <div className="actions"><button type="button" className="button primary" autoFocus {...pending} onClick={() => run(graffiti.whoAmI)}>{spinner}Check again</button></div>
  </>;

  if (viewer) return <div className="panel-body">
    {unsure}
    <h2 className="panel-title" hidden={!sure}>Hello, {viewer.name}</h2>
    <p className="panel-lede" hidden={!sure}>You’re signed in as {viewer.username}{viewer.admin ? ', and you look after the book: you can take marks off the teapot, hide them and put them back' : ''}.</p>
    <div className="actions" hidden={!sure}><button type="button" className="button quiet" data-autofocus {...pending} onClick={() => act('sign-out', {})}>Sign out</button></div>
    {viewer.canClaim && <form ref={form} className="join panel-foot" hidden={!sure} noValidate onSubmit={(event) => {
      event.preventDefault(); const key = String(new FormData(event.currentTarget).get('key') ?? '').trim();
      if (!key) { setProblem({ field: 'key', message: 'Enter the admin key.' }); return; }
      act('claim-admin', { key });
    }}>
      {field('key', 'Admin key', { type: 'password', autoComplete: 'off', maxLength: FIELD.adminKey.max }, 'For whoever set this site up. It works once.')}
      <button type="submit" className="button quiet" {...pending}>{spinner}Claim admin</button>
    </form>}
    {general}
  </div>;

  if (!accounts) return <div className="panel-body"><h2 className="panel-title">Sign in</h2><p className="form-error" role="alert">Accounts aren’t available right now. You can still browse and draw.</p></div>;
  return <div className="panel-body">
    {unsure}
    <h2 className="panel-title" hidden={!sure}>{joining ? 'Create an account' : 'Sign in'}</h2>
    <p className="panel-lede" hidden={!sure}>{reason || 'An account lets you publish drawings and put marks on the teapot. The line and the timer don’t need one.'}</p>
    <form ref={form} key={String(joining)} className="join" hidden={!sure} onSubmit={submit} noValidate>
      {/* autoFocus: each of the two forms starts at its first field, when the card opens and when the visitor switches. */}
      {field('username', 'Username', { 'autoComplete': 'username', 'autoCapitalize': 'none', 'spellCheck': false, 'maxLength': FIELD.username.max, 'autoFocus': true, ...{ 'data-autofocus': true } }, joining ? `${FIELD.username.min} to ${FIELD.username.max} letters (a–z), numbers or underscores.` : undefined)}
      {joining && field('name', 'Display name', { autoComplete: 'nickname', maxLength: FIELD.name.max }, `${FIELD.name.min} to ${FIELD.name.max} characters, shown beside your drawings.`)}
      {field('password', 'Password', { type: 'password', autoComplete: joining ? 'new-password' : 'current-password', maxLength: FIELD.password.max }, joining ? `${FIELD.password.min} to ${FIELD.password.max} characters. There’s no email, so a lost password can’t be reset.` : undefined)}
      {general}
      <button type="submit" className="button primary" {...pending}>{spinner}{joining ? 'Create account' : 'Sign in'}</button>
    </form>
    <p className="note panel-foot" hidden={!sure}>{joining ? 'Already have an account?' : 'New here?'} <button type="button" className="link inline" onClick={() => { if (busy) return; setJoining(!joining); setProblem(null); }}>{joining ? 'Sign in' : 'Create an account'}</button></p>
  </div>;
}
