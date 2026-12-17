'use client';

import {useTransition} from 'react';
import {useRouter} from 'next/navigation';
import {RiTranslate2} from '@remixicon/react';
import {SegmentedControl, SegmentedControlItem} from '@/components/base/segmented-control/segmented-control';
import {LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, isLocale, type Locale} from '@/lib/i18n/config';
import {useLocale, useLocaleSetter, useT} from '@/lib/i18n/client';
import {cx} from '@/utils/cx';

/** Saves the choice in the `lang` cookie, updates client locale immediately, and refreshes server routes. */
export function useSetLocale() {
  const router = useRouter();
  const updateClientLocale = useLocaleSetter();
  const [isPending, startTransition] = useTransition();
  const setLocale = (next: Locale) => {
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE}; samesite=lax`;
    document.documentElement.lang = next;
    updateClientLocale(next);
    startTransition(() => router.refresh());
  };
  return {setLocale, isPending};
}

/** "English | हिन्दी" toggle for headers and mobile menus. */
export function LanguageSwitcher({className}: {size?: 'sm' | 'md'; className?: string}) {
  const locale = useLocale();
  const t = useT();
  const {setLocale, isPending} = useSetLocale();
  return (
    <SegmentedControl
      aria-label={t.lang.groupLabel}
      selectedKeys={new Set([locale])}
      isDisabled={isPending}
      className={className}
      onSelectionChange={(keys) => {
        const next = [...keys][0];
        if (isLocale(next) && next !== locale) setLocale(next);
      }}
    >
      <SegmentedControlItem id="en">{t.lang.en}</SegmentedControlItem>
      <SegmentedControlItem id="hi">{t.lang.hi}</SegmentedControlItem>
    </SegmentedControl>
  );
}

/** Sidebar row button that toggles between English and Hindi. */
export function LanguageNavItem({collapsed = false}: {collapsed?: boolean}) {
  const locale = useLocale();
  const t = useT();
  const {setLocale, isPending} = useSetLocale();
  return (
    <button
      type="button"
      disabled={isPending}
      onClick={() => setLocale(locale === 'en' ? 'hi' : 'en')}
      title={collapsed ? t.lang.switchToOther : undefined}
      className={cx(
        'flex cursor-pointer items-center rounded-xl text-start text-body-medium text-text-secondary transition-colors hover:bg-background-tertiary-default hover:text-text-primary',
        'outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring disabled:opacity-50',
        collapsed ? 'size-8 shrink-0 justify-center px-0' : 'w-full gap-2.5 px-2.5 py-2',
      )}
    >
      <RiTranslate2 className="size-4.5 shrink-0 text-foreground-icon-secondary" aria-hidden />
      {!collapsed && <span className="truncate">{t.lang.switchToOther}</span>}
    </button>
  );
}
