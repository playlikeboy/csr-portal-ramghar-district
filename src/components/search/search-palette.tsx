'use client';

import {useRouter} from 'next/navigation';
import {RiBuilding2Line, RiFileListLine, RiLayoutGridLine, RiMapPin2Line, RiNewspaperLine, RiSearchLine} from '@remixicon/react';
import {CommandPalette, CommandPaletteItem, CommandPaletteSection} from '@/components/base/command-palette/command-palette';
import {searchEntries, type SearchEntry, type SearchGroup} from '@/lib/site-search';
import {useLocale} from '@/lib/i18n/client';

const GROUPS: ReadonlyArray<{id: SearchGroup; en: string; hi: string; icon: typeof RiSearchLine}> = [
  {id: 'project', en: 'Projects', hi: 'परियोजनाएँ', icon: RiBuilding2Line},
  {id: 'page', en: 'Pages', hi: 'पेज', icon: RiFileListLine},
  {id: 'sector', en: 'Projects by sector', hi: 'क्षेत्र के अनुसार परियोजनाएँ', icon: RiLayoutGridLine},
  {id: 'block', en: 'Projects by block', hi: 'प्रखंड के अनुसार परियोजनाएँ', icon: RiMapPin2Line},
  {id: 'news', en: 'News', hi: 'समाचार', icon: RiNewspaperLine},
];

type SearchPaletteProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  query: string;
  onQueryChange: (query: string) => void;
  entries: readonly SearchEntry[];
  /** Records are still being fetched, so "no results" would be premature. */
  isLoading: boolean;
  /** Records could not be fetched, so only pages can be matched. */
  hasFailed: boolean;
  placeholder: string;
  /** Builds the "search everything" link shown under the matches. */
  fullSearchHref?: (query: string) => string;
};

function emptyMessage(isLoading: boolean, isHi: boolean): string {
  if (isLoading) return isHi ? 'खोज रहे हैं…' : 'Searching…';
  return isHi ? 'कुछ नहीं मिला। दूसरा शब्द आज़माएँ।' : 'Nothing found. Try another word.';
}

/** Keyboard help, or why projects and news are missing from the matches. */
function footerMessage(hasFailed: boolean, isHi: boolean): string {
  if (hasFailed) return isHi ? 'परियोजनाएँ और समाचार लोड नहीं हो सके। खोज बंद करके फिर खोलें।' : 'Projects and news could not be loaded. Close search and open it again.';
  return isHi ? 'तीर कुंजियों से चुनें, Enter से खोलें, Esc से बंद करें' : 'Arrow keys to choose, Enter to open, Esc to close';
}

/** The search dialog. Loaded on first use only, so it adds nothing to the first page load. */
export default function SearchPalette({
  isOpen,
  onOpenChange,
  query,
  onQueryChange,
  entries,
  isLoading,
  hasFailed,
  placeholder,
  fullSearchHref,
}: SearchPaletteProps) {
  const router = useRouter();
  const isHi = useLocale() === 'hi';
  const trimmed = query.trim();
  const matches = searchEntries(entries, query);
  const emptyState = emptyMessage(isLoading, isHi);

  return (
    <CommandPalette
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      shortcut={false}
      filter={null}
      inputValue={query}
      onInputChange={onQueryChange}
      onAction={(href) => router.push(String(href))}
      aria-label={isHi ? 'खोजें' : 'Search'}
      placeholder={placeholder}
      emptyState={emptyState}
      footer={<span role={hasFailed ? 'status' : undefined}>{footerMessage(hasFailed, isHi)}</span>}
    >
      {GROUPS.map((group) => {
        const items = matches.filter((entry) => entry.group === group.id);
        if (items.length === 0) return null;
        return (
          <CommandPaletteSection key={group.id} title={isHi ? group.hi : group.en}>
            {items.map((entry) => (
              <CommandPaletteItem key={entry.href} id={entry.href} icon={group.icon} textValue={entry.label} description={entry.hint}>
                <span className="truncate">{entry.label}</span>
              </CommandPaletteItem>
            ))}
          </CommandPaletteSection>
        );
      })}
      {fullSearchHref && trimmed ? (
        <CommandPaletteSection>
          <CommandPaletteItem id={fullSearchHref(trimmed)} icon={RiSearchLine} textValue={trimmed}>
            <span className="truncate">
              {isHi ? `परियोजना सूची में “${trimmed}” खोजें` : `Search the project register for “${trimmed}”`}
            </span>
          </CommandPaletteItem>
        </CommandPaletteSection>
      ) : null}
    </CommandPalette>
  );
}
