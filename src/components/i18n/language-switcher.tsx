'use client';

import {useTransition} from 'react';
import {useRouter} from 'next/navigation';
import {SegmentedControl, SegmentedControlItem} from '@astryxdesign/core/SegmentedControl';
import {SideNavItem} from '@astryxdesign/core/SideNav';
import {LanguageIcon} from '@heroicons/react/24/outline';
import {LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, isLocale, type Locale} from '@/lib/i18n/config';
import {useLocale, useT} from '@/lib/i18n/client';

/** Saves the choice in the `lang` cookie and re-renders the current page on the server in that language. */
function useSetLocale() {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const setLocale = (next: Locale) => {
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=${LOCALE_COOKIE_MAX_AGE}; samesite=lax`;
    document.documentElement.lang = next;
    startTransition(() => router.refresh());
  };
  return {setLocale, isPending};
}

/** "English | हिन्दी" toggle for headers and the mobile menu. */
export function LanguageSwitcher({size = 'sm'}: {size?: 'sm' | 'md'}) {
  const locale = useLocale();
  const t = useT();
  const {setLocale, isPending} = useSetLocale();
  return (
    <SegmentedControl
      label={t.lang.groupLabel}
      size={size}
      value={locale}
      isDisabled={isPending}
      onChange={(v) => {
        if (isLocale(v) && v !== locale) setLocale(v);
      }}>
      <SegmentedControlItem value="en" label={t.lang.en} />
      <SegmentedControlItem value="hi" label={t.lang.hi} />
    </SegmentedControl>
  );
}

/** Side-navigation row that flips to the other language (works when the side nav is collapsed too). */
export function LanguageNavItem() {
  const locale = useLocale();
  const t = useT();
  const {setLocale} = useSetLocale();
  return <SideNavItem label={t.lang.switchToOther} icon={LanguageIcon} onClick={() => setLocale(locale === 'en' ? 'hi' : 'en')} />;
}
