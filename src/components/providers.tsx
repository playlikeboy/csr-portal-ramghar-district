'use client';

import {Suspense, type ReactNode} from 'react';
import {DirectionProvider} from '@/components/foundations/direction/direction';
import {Toaster} from '@/components/base/toast/toast';
import {NavigationProgress} from '@/components/ui/navigation-progress';
import {I18nProvider} from '@/lib/i18n/client';
import type {Locale} from '@/lib/i18n/config';

/** App-wide providers: BoardUI DirectionProvider, language context, top route loader, and BoardUI Toast host. */
export function Providers({locale, children}: {locale: Locale; children: ReactNode}) {
  const bcp47 = locale === 'hi' ? 'hi-IN' : 'en-IN';
  return (
    <DirectionProvider locale={bcp47}>
      <I18nProvider locale={locale}>
        <Suspense fallback={null}>
          <NavigationProgress />
        </Suspense>
        {children}
        <Toaster position="bottom-end" />
      </I18nProvider>
    </DirectionProvider>
  );
}
