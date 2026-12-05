import type {Locale} from './config';
import {en, type Dict} from './en';
import {hi} from './hi';

export type {Dict};
export const DICTIONARIES: Record<Locale, Dict> = {en, hi};

/** Translate a label kept in English in config (e.g. src/lib/nav.ts) through a keyed map; unknown labels pass through. */
export function lookup(map: Record<string, string>, english: string): string {
  return map[english] ?? english;
}
