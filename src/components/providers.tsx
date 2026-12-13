'use client';

import type {ReactNode} from 'react';
import {DirectionProvider} from '@/components/foundations/direction/direction';
import {Toaster} from '@/components/base/toast/toast';
import {I18nProvider} from '@/lib/i18n/client';
import type {Locale} from '@/lib/i18n/config';

/** App-wide providers: BoardUI DirectionProvider, language context, and BoardUI Toast host. */
export function Providers({locale, children}: {locale: Locale; children: ReactNode}) {
  const bcp47 = locale === 'hi' ? 'hi-IN' : 'en-IN';
  return (
    <DirectionProvider locale={bcp47}>
      <I18nProvider locale={locale}>
        {children}
        <Toaster position="bottom-end" />
      </I18nProvider>
    </DirectionProvider>
  );
}
