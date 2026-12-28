'use client';

import '@/styles/globals.css';
import {Providers} from '@/components/providers';
import {ErrorPanel, type ErrorPageProps} from '@/components/ui/error-panel';
import {DEFAULT_LOCALE} from '@/lib/i18n/config';

/** Last resort: replaces the whole document when the root layout itself fails, so it brings its own html and styles. */
export default function GlobalError(props: ErrorPageProps) {
  return (
    <html lang="en-IN" dir="ltr">
      <head>
        <title>Ramgarh CSR Connect</title>
      </head>
      <body className="min-h-dvh bg-background-full font-sans text-body-regular text-text-primary antialiased">
        <Providers locale={DEFAULT_LOCALE}>
          <ErrorPanel {...props} />
        </Providers>
      </body>
    </html>
  );
}
