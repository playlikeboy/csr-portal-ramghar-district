'use client';

import {useCallback} from 'react';
import {usePathname, useSearchParams} from 'next/navigation';

/**
 * A tab or filter kept in the address bar, so a reload, a shared link and the back button all show the same view.
 * The default value leaves the address clean. Changing it does not reload the page.
 */
export function useUrlChoice<T extends string>(param: string, fallback: T, isValid: (value: string) => value is T): [T, (next: T) => void] {
  const pathname = usePathname() ?? '/';
  const raw = useSearchParams()?.get(param) ?? null;
  const value = raw !== null && isValid(raw) ? raw : fallback;
  const setValue = useCallback(
    (next: T) => {
      // Read the live address: two choices changed in one click must not overwrite each other.
      const params = new URLSearchParams(window.location.search);
      if (next === fallback) params.delete(param);
      else params.set(param, next);
      const query = params.toString();
      window.history.replaceState(null, '', query ? `${pathname}?${query}` : pathname);
    },
    [param, fallback, pathname],
  );
  return [value, setValue];
}

/** A check for `useUrlChoice` that accepts only the listed values. */
export const oneOf =
  <T extends string>(values: readonly T[]) =>
  (value: string): value is T =>
    (values as readonly string[]).includes(value);

/** For free choices such as a block name. An unknown value shows no rows, so the page still explains itself. */
export const anyText = (value: string): value is string => value.length > 0;
