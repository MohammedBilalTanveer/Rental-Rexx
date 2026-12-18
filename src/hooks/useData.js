import { useCallback, useEffect, useState, useSyncExternalStore } from 'react';
import { getDB, subscribe } from '../data/store';
import { getSession, subscribeSession, currentUser } from '../services/auth';

/** The whole demo database snapshot (re-renders on any change). Derive views with useMemo. */
export function useDB() {
  return useSyncExternalStore(subscribe, getDB);
}

export function useSession() {
  return useSyncExternalStore(subscribeSession, getSession);
}

/** Signed-in user record (customer or employee), or null. */
export function useCurrentUser() {
  const db = useDB();
  const session = useSession();
  return currentUser(db, session);
}

/** Re-render every `ms` so relative times / punctuality stay current. Returns Date.now(). */
export function useNow(ms = 30000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(t);
  }, [ms]);
  return now;
}

/**
 * Wrap an async service call with loading + error state.
 * const [run, { loading, error, fieldErrors }] = useAction(fn, { success: 'Saved', onDone })
 */
export function useAction(fn, { success, onDone, toast } = {}) {
  const [state, setState] = useState({ loading: false, error: '', fieldErrors: {} });
  const run = useCallback(
    async (...args) => {
      setState({ loading: true, error: '', fieldErrors: {} });
      try {
        const res = await fn(...args);
        setState({ loading: false, error: '', fieldErrors: {} });
        if (success && toast) toast.success(typeof success === 'function' ? success(res) : success);
        onDone?.(res);
        return res;
      } catch (e) {
        setState({ loading: false, error: e.message || 'Something went wrong.', fieldErrors: e.fieldErrors || {} });
        if (toast) toast.error(e.message || 'Something went wrong.');
        return undefined;
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fn, success, onDone, toast]
  );
  const reset = useCallback(() => setState({ loading: false, error: '', fieldErrors: {} }), []);
  return [run, { ...state, reset }];
}

/** Set document.title with the Rentel Rexx suffix. */
export function useTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · Rentel Rexx` : 'Rentel Rexx — Chauffeur-Driven Travel in Melbourne';
  }, [title]);
}
