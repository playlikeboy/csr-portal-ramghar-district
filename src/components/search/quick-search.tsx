'use client';

import {useCallback, useEffect, useState} from 'react';
import dynamic from 'next/dynamic';
import {RiSearchLine} from '@remixicon/react';
import {Kbd} from '@/components/base/kbd/kbd';
import type {SearchEntry} from '@/lib/site-search';
import {useLocale} from '@/lib/i18n/client';
import {cx} from '@/utils/cx';

const SearchPalette = dynamic(() => import('./search-palette'), {ssr: false});

const isTypingTarget = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));

type QuickSearchProps = {
  entries: readonly SearchEntry[];
  isLoading?: boolean;
  hasFailed?: boolean;
  /** Called each time the dialog opens, e.g. to start fetching records. */
  onOpen?: () => void;
  label: string;
  placeholder: string;
  fullSearchHref?: (query: string) => string;
  /** Shows only the icon at every width. */
  isIconOnly?: boolean;
  className?: string;
};

/** Search button plus its shortcuts: Ctrl/⌘ + K anywhere, or "/" when not typing. */
export function QuickSearch({entries, isLoading = false, hasFailed = false, onOpen, label, placeholder, fullSearchHref, isIconOnly = false, className}: QuickSearchProps) {
  const isHi = useLocale() === 'hi';
  const [isOpen, setIsOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const [query, setQuery] = useState('');

  const open = useCallback(() => {
    setQuery('');
    setHasOpened(true);
    setIsOpen(true);
    onOpen?.();
  }, [onOpen]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const isCommandK = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k';
      const isSlash = event.key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey && !isTypingTarget(event.target);
      if (!isCommandK && !isSlash) return;
      event.preventDefault();
      if (isCommandK && isOpen) setIsOpen(false);
      else if (!isOpen) open();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, open]);

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-keyshortcuts="Control+K Meta+K /"
        title={`${label} (Ctrl+K)`}
        className={cx(
          'inline-flex h-9 min-w-9 cursor-pointer items-center justify-center gap-2 border border-border-button-default bg-background-secondary-default px-2 text-body-2-regular text-text-secondary transition-colors outline-none hover:border-portal-active hover:text-text-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring',
          !isIconOnly && 'md:w-56 md:justify-start md:px-3 lg:w-72',
          className,
        )}
      >
        <RiSearchLine className="size-4 shrink-0" aria-hidden />
        {isIconOnly ? null : (
          <>
            <span className="hidden min-w-0 flex-1 truncate text-start md:block">{isHi ? 'खोजें…' : 'Search…'}</span>
            <Kbd className="hidden lg:inline-flex" aria-hidden>
              Ctrl K
            </Kbd>
          </>
        )}
      </button>
      {hasOpened ? (
        <SearchPalette
          isOpen={isOpen}
          onOpenChange={setIsOpen}
          query={query}
          onQueryChange={setQuery}
          entries={entries}
          isLoading={isLoading}
          hasFailed={hasFailed}
          placeholder={placeholder}
          fullSearchHref={fullSearchHref}
        />
      ) : null}
    </>
  );
}
