'use client';

import {useCallback, useSyncExternalStore} from 'react';

const listeners = new Set<() => void>();
/** Holds choices for this page view when the browser blocks localStorage. */
const memory = new Map<string, string>();

function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  window.addEventListener('storage', onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener('storage', onChange);
  };
}

function readRaw(key: string): string | null {
  try {
    return window.localStorage.getItem(key) ?? memory.get(key) ?? null;
  } catch {
    return memory.get(key) ?? null;
  }
}

/** A small display preference that survives reloads and stays in sync across tabs. Unknown stored values fall back. */
export function useStoredChoice<T extends string>(key: string, choices: readonly T[], fallback: T): [T, (next: T) => void] {
  const read = (): T => {
    const raw = readRaw(key);
    return choices.find((choice) => choice === raw) ?? fallback;
  };
  const value = useSyncExternalStore(subscribe, read, () => fallback);
  const setValue = useCallback(
    (next: T) => {
      memory.set(key, next);
      try {
        window.localStorage.setItem(key, next);
      } catch {
        // Storage is blocked or full: the choice still applies until the page is closed.
      }
      listeners.forEach((notify) => notify());
    },
    [key],
  );
  return [value, setValue];
}
