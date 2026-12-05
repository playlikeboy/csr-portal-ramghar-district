'use client';

import type {ReactNode} from 'react';
import NextLink from 'next/link';
import {Theme} from '@astryxdesign/core/theme';
import {LinkProvider} from '@astryxdesign/core/Link';
import {LayerProvider} from '@astryxdesign/core/Layer';
import {themes, defaultThemeSlug} from '@/astryx-themes';
import {I18nProvider} from '@/lib/i18n/client';
import type {Locale} from '@/lib/i18n/config';

/** App-wide providers: language, Astryx theme (built, SSR-safe), Next.js client routing for all Astryx links, and the layer/toast host. */
export function Providers({locale, children}: {locale: Locale; children: ReactNode}) {
  return (
    <I18nProvider locale={locale}>
      <Theme theme={themes[defaultThemeSlug]} mode="light">
        <LinkProvider component={NextLink}>
          <LayerProvider>{children}</LayerProvider>
        </LinkProvider>
      </Theme>
    </I18nProvider>
  );
}
