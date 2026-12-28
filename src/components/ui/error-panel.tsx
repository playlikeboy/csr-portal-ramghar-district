'use client';

import {RiHome5Line, RiRefreshLine} from '@remixicon/react';
import {Button, ButtonLink} from '@/components/base/buttons/button';
import {Illustration} from '@/components/illustrations';
import {useLocale} from '@/lib/i18n/client';

const COPY = {
  en: {title: 'This page did not load', text: 'It is a problem on our side. Your work is not affected.', retry: 'Try again', home: 'Home page', help: 'Contact the CSR Cell', code: 'Error code'},
  hi: {title: 'यह पेज नहीं खुल सका', text: 'समस्या हमारी ओर से है। आपके काम पर कोई असर नहीं पड़ा।', retry: 'फिर प्रयास करें', home: 'मुख्य पृष्ठ', help: 'CSR प्रकोष्ठ से संपर्क करें', code: 'त्रुटि कोड'},
} as const;

export interface ErrorPageProps {
  error: Error & {digest?: string};
  /** Fetches the page's data again. `reset` would only redraw the same failure. */
  retry: () => void;
}

/** Shown when a page fails. The code matches the server log entry, so staff can find the cause. */
export function ErrorPanel({error, retry}: ErrorPageProps) {
  const c = COPY[useLocale()];
  return (
    <section role="alert" className="mx-auto w-full max-w-[1240px] px-4 py-10 sm:px-6 sm:py-16">
      <div className="grid grid-cols-1 overflow-hidden border border-border-button-default bg-background-primary-default shadow-xs md:grid-cols-[1.15fr_1fr]">
        <div className="flex flex-col justify-center gap-4 px-6 py-10 sm:px-10">
          <h1 className="font-display text-title-1-semibold text-balance text-text-primary">{c.title}</h1>
          <p className="max-w-md text-body-regular text-text-secondary">{c.text}</p>
          <div className="flex flex-wrap gap-2 pt-1">
            <Button type="button" variant="primary" size="medium" leadingIcon={RiRefreshLine} onClick={() => retry()}>
              {c.retry}
            </Button>
            <ButtonLink href="/" variant="secondary" size="medium" leadingIcon={RiHome5Line}>
              {c.home}
            </ButtonLink>
            <ButtonLink href="/contact" variant="secondary" size="medium">
              {c.help}
            </ButtonLink>
          </div>
          {error.digest ? (
            <p className="text-caption-1-regular text-text-tertiary">
              {c.code}: <bdi className="font-mono">{error.digest}</bdi>
            </p>
          ) : null}
        </div>
        <Illustration src="/illustrations/scenes/empty-board.svg" width={640} height={400} className="h-48 w-full object-cover object-bottom md:h-full" />
      </div>
    </section>
  );
}
