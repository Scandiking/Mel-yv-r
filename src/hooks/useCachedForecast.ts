import { useState, useEffect, useCallback } from 'react';

// Shared by weather and tides. Keeps the last successful answer in localStorage,
// shows it right away (also when offline), and refetches once it is older than
// `ttlMs`: on load, when the app comes back to the foreground, when the network
// returns, and on a timer while the app stays open.

/** Data older than this is too old to be worth showing. */
const MAX_AGE_MS = 48 * 60 * 60 * 1000;
const CHECK_EVERY_MS = 60 * 1000;
/** Minimum wait between automatic attempts, so failures don't hammer the API. */
const RETRY_AFTER_MS = 5 * 60 * 1000;

interface Entry<T> {
  lat: number;
  lon: number;
  ts: number;
  data: T;
}

interface State<T> {
  location: string;
  data: T | null;
  updatedAt: number | null;
  error: string | null;
  loading: boolean;
  /** Time of the last finished attempt; also re-renders the app so "now" moves on. */
  checkedAt: number;
}

export interface CachedForecast<T> {
  data: T | null;
  updatedAt: number | null;
  error: string | null;
  loading: boolean;
  /** Showing saved data because the latest fetch failed. */
  stale: boolean;
  retry: () => void;
}

function loadEntry<T>(key: string, lat: number, lon: number): Entry<T> | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const entry: Entry<T> = JSON.parse(raw);
    const sameLocation = Math.abs(entry.lat - lat) < 0.01 && Math.abs(entry.lon - lon) < 0.01;
    const usable = Date.now() - entry.ts < MAX_AGE_MS;
    return sameLocation && usable && entry.data ? entry : null;
  } catch {
    return null;
  }
}

function saveEntry<T>(key: string, entry: Entry<T>) {
  try {
    localStorage.setItem(key, JSON.stringify(entry));
  } catch {
    // storage full or unavailable — ignore
  }
}

export function useCachedForecast<T>(
  cacheKey: string,
  fetcher: (lat: number, lon: number) => Promise<T | null>,
  ttlMs: number,
  lat: number | null,
  lon: number | null,
): CachedForecast<T> {
  const [state, setState] = useState<State<T>>({
    location: '',
    data: null,
    updatedAt: null,
    error: null,
    loading: false,
    checkedAt: 0,
  });
  const [attempt, setAttempt] = useState(0);
  const location = `${lat},${lon}`;

  useEffect(() => {
    if (lat === null || lon === null) return;

    const here = `${lat},${lon}`;
    let entry = loadEntry<T>(cacheKey, lat, lon);
    let cancelled = false;
    let inFlight = false;
    let lastAttempt = 0;

    setState({
      location: here,
      data: entry?.data ?? null,
      updatedAt: entry?.ts ?? null,
      error: null,
      loading: !entry,
      checkedAt: Date.now(),
    });

    const refresh = (networkReturned = false) => {
      if (inFlight) return;
      if (entry && Date.now() - entry.ts < ttlMs) return;
      if (!networkReturned && Date.now() - lastAttempt < RETRY_AFTER_MS) return;
      inFlight = true;
      lastAttempt = Date.now();

      fetcher(lat, lon)
        .then((data) => {
          if (cancelled) return;
          const now = Date.now();
          if (data !== null) {
            entry = { lat, lon, ts: now, data };
            saveEntry(cacheKey, entry);
          }
          setState({ location: here, data, updatedAt: data === null ? null : now, error: null, loading: false, checkedAt: now });
        })
        .catch((err) => {
          if (cancelled) return;
          if (entry && Date.now() - entry.ts >= MAX_AGE_MS) entry = null;
          setState({
            location: here,
            data: entry?.data ?? null,
            updatedAt: entry?.ts ?? null,
            error: String(err),
            loading: false,
            checkedAt: Date.now(),
          });
        })
        .finally(() => {
          inFlight = false;
        });
    };

    const onVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    const onOnline = () => refresh(true);

    refresh();
    const timer = window.setInterval(onVisible, CHECK_EVERY_MS);
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('online', onOnline);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('online', onOnline);
    };
  }, [cacheKey, fetcher, ttlMs, lat, lon, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);

  // Never show the previous position's forecast after the location changes
  const current = state.location === location;

  return {
    data: current ? state.data : null,
    updatedAt: current ? state.updatedAt : null,
    error: current ? state.error : null,
    loading: current ? state.loading : true,
    stale: current && !!state.error && !!state.data,
    retry,
  };
}
