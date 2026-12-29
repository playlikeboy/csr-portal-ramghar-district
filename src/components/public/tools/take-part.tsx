import {DistrictOutlineMap} from '@/components/map/district-outline-map';
import type {Locale} from '@/lib/i18n/config';
import {SUGGESTION_BLOCKS} from '@/lib/suggestion';
import {CsrShareTeaser} from './csr-share-teaser';

/** Home page: one thing a company can do and one thing a citizen can do. Needs no published data. */
export function TakePart({locale}: {locale: Locale}) {
  const isHi = locale === 'hi';
  const names = Object.fromEntries(SUGGESTION_BLOCKS.map((b) => [b.name, isHi ? b.nameHi : b.name]));
  return (
    <section aria-label={isHi ? 'आप क्या कर सकते हैं' : 'Take part'} className="w-full min-w-0 px-4 py-10 sm:px-6 sm:py-14">
      <div className="reveal-on-scroll mx-auto grid w-full min-w-0 max-w-[1240px] grid-cols-1 shadow-xs lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <CsrShareTeaser locale={locale} />
        <div className="flex min-w-0 flex-col gap-4 border border-border-button-default bg-background-primary-default p-6 sm:p-8">
          <div className="flex flex-col gap-1">
            <p className="text-caption-1-semibold text-text-secondary">{isHi ? 'नागरिकों के लिए' : 'For citizens'}</p>
            <h2 className="text-title-2-semibold text-text-primary">{isHi ? 'आपके गाँव को क्या चाहिए?' : 'What does your village need?'}</h2>
            <p className="text-body-2-regular text-text-secondary">{isHi ? 'अपना प्रखंड चुनें।' : 'Pick your block.'}</p>
          </div>
          <div className="mx-auto w-full max-w-sm">
            <DistrictOutlineMap label={isHi ? 'सुझाव के लिए प्रखंड चुनें' : 'Pick a block to suggest a need'} names={names} basePath="/suggest" />
          </div>
        </div>
      </div>
    </section>
  );
}
