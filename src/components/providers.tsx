'use client';

import type {ReactNode} from 'react';
import NextLink from 'next/link';
import {Theme} from '@astryxdesign/core/theme';
import {LinkProvider} from '@astryxdesign/core/Link';
import {LayerProvider} from '@astryxdesign/core/Layer';
import {themes, defaultThemeSlug} from '@/astryx-themes';

/** App-wide providers: Astryx theme (built, SSR-safe), Next.js client routing for all Astryx links, and the layer/toast host. */
export function Providers({children}: {children: ReactNode}) {
  return (
    <Theme theme={themes[defaultThemeSlug]} mode="light">
      <LinkProvider component={NextLink}>
        <LayerProvider>{children}</LayerProvider>
      </LinkProvider>
    </Theme>
  );
}
