import type {Metadata} from 'next';
import {ButtonLink} from '@/components/base/buttons/button';
import {BrandMark} from '@/components/shell/brand-mark';
import {RetryButton} from '@/components/pwa/retry-button';
import {DICTIONARIES} from '@/lib/i18n/dictionaries';

export const metadata: Metadata = {
  title: `${DICTIONARIES.en.pwa.offlineMetaTitle} / ${DICTIONARIES.hi.pwa.offlineMetaTitle}`,
  robots: {index: false, follow: false},
};

export default function OfflinePage() {
  const en = DICTIONARIES.en.pwa;
  const hi = DICTIONARIES.hi.pwa;
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background-full p-6">
      <div className="flex max-w-lg flex-col items-center gap-5 text-center">
        <BrandMark size={56} />
        <div className="flex flex-col gap-1.5">
          <h1 className="text-title-1-semibold text-text-primary">{en.offlineTitle}</h1>
          <p className="text-body-regular text-text-secondary">{en.offlineText}</p>
        </div>
        <section lang="hi" className="flex flex-col gap-1.5">
          <h2 className="text-title-2-semibold text-text-primary">{hi.offlineTitle}</h2>
          <p className="text-body-regular text-text-secondary">{hi.offlineText}</p>
        </section>
        <div className="flex flex-wrap justify-center gap-2">
          <RetryButton label={`${en.retry} / ${hi.retry}`} />
          <ButtonLink href="/" variant="secondary">
            {`${en.home} / ${hi.home}`}
          </ButtonLink>
        </div>
      </div>
    </div>
  );
}
