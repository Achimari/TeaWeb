'use client';
// The page's view of the graffiti book and the marks on the pot. The first stretch of the book arrives with the
// page; after that it is fetched again whenever the server says the art changed, and further stretches as the
// visitor turns to them. Strokes are fetched separately, only for the drawings being shown.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Art, BookState, Entry, Placement, Session, Viewer } from '@/lib/graffiti';
import type { Mark } from '@/lib/teapot-art';
import { call } from './useTeaState';

const UNAVAILABLE = 'The book can’t be reached right now. Try again in a little while.';
const ACCOUNT_LOST = 'Your account request didn’t get an answer. Nothing you’ve drawn is lost. Try again.';
const CHECK_LOST = 'This page can’t check your account right now.';
const CLAIM_UNCONFIRMED = 'The admin claim couldn’t be confirmed, and this device was signed out. Sign in again: if the claim went through, you’ll be the admin. Don’t use the key again until you’ve checked.';
export type CallError = Error & { status?: number; code?: string; field?: string };

const PAGE = 40, MOST = 100; // the book route's usual and largest stretch
const INK_BATCH = 24; // drawings per ink request, the route's limit

export function useGraffiti(initial: BookState) {
  const [book, setBook] = useState(initial), [ink, setInk] = useState<Record<string, Art>>({});
  const [error, setError] = useState<string | null>(initial.unavailable ? UNAVAILABLE : null), [more, setMore] = useState<'idle' | 'loading' | 'failed'>('idle');
  const [faint, setFaint] = useState<ReadonlySet<string>>(new Set()); // drawings whose ink didn't arrive
  const [sure, setSure] = useState(true); // false: a sign-in or sign-out went out and nothing has said what came of it
  const latest = useRef(book);
  // Hidden marks are for admins. The moment the viewer isn't one they go, without waiting for the book to be read again.
  const put = useCallback((next: BookState) => {
    const open = next.viewer?.admin ? next.entries : next.entries.filter((e) => !e.hidden);
    const now = open.length === next.entries.length ? next : { ...next, entries: open, total: next.total - (next.entries.length - open.length) };
    latest.current = now; setBook(now);
  }, []);

  const ask = async (query: string) => (await call(`/api/graffiti?${query}`, undefined, UNAVAILABLE)).data as BookState;
  // The whole stretch this page has loaded, however deep the visitor has read, so a change elsewhere never takes away
  // the page in front of them. ponytail: one request per 100 entries loaded; give the server a range when that hurts.
  const reread = useCallback(async () => {
    const { entries, next: end } = latest.current;
    let all = await ask(`limit=${Math.min(MOST, Math.max(PAGE, entries.length))}`);
    while (all.next !== null && (end === null || all.next > end)) {
      const reached = all.next, left = entries.filter((e) => e.seq < reached).length || PAGE;
      const rest = await ask(`before=${reached}&limit=${Math.min(MOST, left)}`);
      all = { ...rest, entries: [...all.entries, ...rest.entries] };
    }
    return all;
  }, []);

  // As in useTeaState: refreshes run one at a time and never overtake a write, and an answer that overlapped a
  // write is thrown away and asked for again, so an old read can't undo what this page knows was saved.
  const inFlight = useRef<Promise<void> | null>(null), again = useRef(false), writing = useRef(0), epoch = useRef(0);
  const refresh = useCallback((): Promise<void> => {
    again.current = true;
    if (writing.current) return Promise.resolve();
    return (inFlight.current ??= (async () => {
      while (again.current && !writing.current) {
        again.current = false;
        const asked = epoch.current, end = latest.current.next;
        try {
          const all = await reread();
          // Thrown away too if the visitor turned further meanwhile: it would cut off the pages just loaded.
          if (asked === epoch.current && !writing.current && end === latest.current.next) { put(all); setError(null); setSure(true); } else again.current = true;
        } catch (e) { setError((e as CallError).message); }
      }
    })().finally(() => { inFlight.current = null; }));
  }, [put, reread]);
  const write = useCallback(async <T,>(path: string, method: string, body?: unknown, settle?: (answer: T) => void, otherwise = UNAVAILABLE): Promise<T> => {
    writing.current++; epoch.current++;
    try {
      const { data } = await call(path, { method, body: body === undefined ? undefined : JSON.stringify(body) }, otherwise);
      settle?.(data as T);
      return data as T;
    } finally { writing.current--; epoch.current++; refresh(); }
  }, [refresh]);

  // The next stretch, and whether it came. Callers share one request. If the book changed meanwhile the answer may be
  // out of date, so it is asked for again.
  const loadingMore = useRef<Promise<boolean> | null>(null);
  const loadMore = useCallback((): Promise<boolean> => (loadingMore.current ??= (async () => {
    setMore('loading');
    try {
      while (latest.current.next !== null) {
        const from = latest.current, rest = await ask(`before=${from.next}`);
        if (latest.current === from) { put({ ...from, entries: [...from.entries, ...rest.entries], next: rest.next, total: rest.total }); break; }
      }
      setMore('idle'); return true;
    } catch { setMore('failed'); return false; }
  })().finally(() => { loadingMore.current = null; })), [put]);

  // Strokes never change once published, so each drawing is fetched once per visit. One that fails is faint until it
  // comes: it is asked for again with the next change of page or book, or when the visitor says so.
  // A late failure never undoes ink that a later request brought.
  const asked = useRef(new Set<string>()), arrived = useRef(new Set<string>());
  const need = useCallback((ids: string[]) => {
    const wanted = ids.filter((id) => !id.startsWith('original-') && !asked.current.has(id));
    for (const id of wanted) asked.current.add(id);
    for (let i = 0; i < wanted.length; i += INK_BATCH) {
      const batch = wanted.slice(i, i + INK_BATCH);
      call(`/api/graffiti/ink?ids=${batch.join(',')}`, undefined, UNAVAILABLE).then(({ data }) => data as Record<string, Art>, () => ({}) as Record<string, Art>).then((found) => {
        for (const id of Object.keys(found)) arrived.current.add(id);
        const missing = batch.filter((id) => !arrived.current.has(id));
        for (const id of missing) asked.current.delete(id);
        setInk((known) => ({ ...known, ...found }));
        setFaint((now) => new Set([...now, ...missing].filter((id) => !arrived.current.has(id))));
      });
    }
  }, []);
  // The first HTML couldn't read the book: ask straight away rather than show a catalogue nobody vouched for.
  useEffect(() => { if (initial.unavailable) refresh(); }, [initial.unavailable, refresh]);
  // Try again asks at once, even while an earlier request for the same ink is still on its way (it may yet fail).
  const retryInk = useCallback((ids: string[]) => { for (const id of ids) asked.current.delete(id); setFaint((now) => new Set([...now].filter((id) => !ids.includes(id)))); need(ids); }, [need]);
  useEffect(() => { need(book.placements.map((p) => p.id)); }, [book, need]);

  // What the scene draws: placed marks whose ink has arrived.
  const marks = useMemo<Mark[]>(() => book.placements.filter((p) => p.id.startsWith('original-') || ink[p.id]).map((p) => ({ ...p, art: ink[p.id] })), [book.placements, ink]);

  const patch = useCallback((id: string, change: Partial<Entry>, placements: (now: Placement[]) => Placement[]) => {
    const now = latest.current;
    put({ ...now, entries: now.entries.map((e) => (e.id === id ? { ...e, ...change } : e)), placements: placements(now.placements) });
  }, [put]);

  // Who this device is signed in as, asked on its own so that a book that can't be read doesn't hide the answer.
  const whoAmI = useCallback(async (): Promise<Viewer | null> => {
    try {
      const { data } = await call('/api/account', undefined, CHECK_LOST), session = data as Session;
      if (!session.viewer?.admin) { // what only an admin may see leaves the page's memory too
        const secret = latest.current.entries.filter((e) => e.hidden).map((e) => e.id);
        for (const id of secret) { asked.current.delete(id); arrived.current.delete(id); }
        setInk((known) => Object.fromEntries(Object.entries(known).filter(([id]) => !secret.includes(id))));
      }
      put({ ...latest.current, ...session }); setSure(true);
      return session.viewer;
    } catch { setSure(false); throw Object.assign(new Error(CHECK_LOST), { code: 'unsure' }); }
  }, [put]);

  return {
    book, ink, faint, marks, error, more, sure, refresh, loadMore, need, retryInk, whoAmI,
    publish: (drawing: { key: string; title: string; art: Art }) => write<{ entry: Entry }>('/api/graffiti', 'POST', drawing, ({ entry }) => {
      const now = latest.current;
      asked.current.add(entry.id); setInk((known) => ({ ...known, [entry.id]: drawing.art }));
      if (!now.entries.some((e) => e.id === entry.id)) put({ ...now, entries: [entry, ...now.entries].sort((a, b) => b.seq - a.seq), total: now.total + 1 });
    }),
    // beforeShow runs with the saved place just before the page shows it, so the stage can hold the decal back.
    place: (id: string, beforeShow: (placement: Placement) => void) => write<Placement>(`/api/graffiti/${id}/placement`, 'PUT', undefined, (placement) => {
      beforeShow(placement);
      patch(id, { slot: placement.slot }, (now) => [...now.filter((p) => p.id !== id && p.slot !== placement.slot), placement]);
    }),
    unplace: (id: string) => write(`/api/graffiti/${id}/placement`, 'DELETE', undefined, () => patch(id, { slot: null }, (now) => now.filter((p) => p.id !== id))),
    // Permanent: gone from the book and the pot. The page drops it at once; the server's announcement tells the others.
    remove: (id: string) => write(`/api/graffiti/${id}`, 'DELETE', undefined, () => {
      const now = latest.current, had = now.entries.some((e) => e.id === id);
      asked.current.delete(id); setInk((known) => Object.fromEntries(Object.entries(known).filter(([key]) => key !== id)));
      put({ ...now, entries: now.entries.filter((e) => e.id !== id), total: now.total - (had ? 1 : 0), placements: now.placements.filter((p) => p.id !== id) });
    }),
    setHidden: (id: string, hidden: boolean) => write(`/api/graffiti/${id}`, 'PATCH', { hidden }, () => patch(id, hidden ? { hidden, slot: null } : { hidden }, (now) => (hidden ? now.filter((p) => p.id !== id) : now))),
    // register | sign-in | sign-out | claim-admin. Says who this device is afterwards, or throws: the server's own
    // refusal, or code 'unsure' when the request went out and nobody can say what came of it.
    // A deliberate refusal (4xx: a taken name, a wrong password, a used key) is thrown as the server said it. Anything
    // else (no answer, a deadline, a 5xx) leaves the outcome unknown, so this asks who the device is before saying
    // anything: the change may have been made all the same. If even that can't be answered, code 'unsure'.
    account: async (action: AccountAction, body: { username?: string; [field: string]: unknown } = {}) => {
      try { await write(`/api/account/${action}`, 'POST', body, undefined, ACCOUNT_LOST); }
      catch (e) {
        const { status } = e as CallError;
        if (status && status < 500) throw e;
        const viewer = await whoAmI();
        const done = { 'sign-out': !viewer, 'claim-admin': Boolean(viewer?.admin), register: viewer?.username === body.username, 'sign-in': viewer?.username === body.username }[action];
        if (done) return viewer;
        // A claim whose answer was lost replaced this device's session if it went through: signed out now means
        // "sign in again to find out", never "use another key".
        if (action === 'claim-admin' && !viewer) throw Object.assign(new Error(CLAIM_UNCONFIRMED), { code: 'claim-unconfirmed' });
        throw Object.assign(new Error(status ? (e as Error).message : ACCOUNT_LOST), { code: (e as CallError).code ?? 'lost' });
      }
      return whoAmI();
    },
  };
}
export type AccountAction = 'register' | 'sign-in' | 'sign-out' | 'claim-admin';
export type Graffiti = ReturnType<typeof useGraffiti>;
