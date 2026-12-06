import 'server-only';
import type {Metadata} from 'next';
import {getLocale, getLocaleOverride, getT} from './i18n/server';
import type {Dict} from './i18n/dictionaries';
import {buildPageMetadata} from './seo';

type SeoKey = Exclude<keyof Dict['seo'], 'project' | 'projectListName' | 'definition' | 'definitionTitle' | 'qa' | 'sourcesLabel' | 'sourceAct' | 'sourcePortal' | 'dataUpdated' | 'projectUpdated'>;

/** Indexable metadata for a public page, with title/description from `t.seo[key]` in the request's language. */
export async function publicPageMetadata(key: SeoKey, path: string, opts: {isAbsoluteTitle?: boolean} = {}): Promise<Metadata> {
  const [t, locale, override] = await Promise.all([getT(), getLocale(), getLocaleOverride()]);
  const s = t.seo[key];
  return buildPageMetadata({path, title: s.title, description: s.description, locale, isLangFromQuery: override !== null, ...opts});
}

/** Language tag for JSON-LD `inLanguage`. */
export async function contentLanguage(): Promise<string> {
  return (await getLocale()) === 'hi' ? 'hi-IN' : 'en-IN';
}
