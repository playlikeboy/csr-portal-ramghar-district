'use client';

import {useState} from 'react';
import {RiArrowRightLine} from '@remixicon/react';
import {ButtonLink} from '@/components/base/buttons/button';
import {Slider} from '@/components/base/slider/slider';
import {RUPEES_PER_CRORE, twoPercentOf} from '@/lib/csr-obligation';
import {formatINRCompact} from '@/lib/format';
import type {Locale} from '@/lib/i18n/config';
import {TwoPercentGrid} from './two-percent-grid';

const START_PROFIT = 50;

/** Home page: drag the profit, see the CSR. Opens the full calculator with the same profit. */
export function CsrShareTeaser({locale}: {locale: Locale}) {
  const isHi = locale === 'hi';
  const [profit, setProfit] = useState(START_PROFIT);
  return (
    <div className="flex h-full flex-col gap-5 bg-portal-navy p-6 text-portal-navy-foreground sm:p-8">
      <div className="flex flex-col gap-1">
        <p className="text-caption-1-semibold text-portal-navy-foreground/75">{isHi ? 'कंपनियों के लिए' : 'For companies'}</p>
        <h2 className="text-title-2-semibold">{isHi ? 'आपका CSR कितना बनता है?' : 'How much CSR is yours to give?'}</h2>
      </div>
      <output aria-live="off" className="font-mono text-[clamp(2.75rem,2rem+4vw,5rem)] leading-none font-semibold tabular-nums">
        {formatINRCompact(twoPercentOf(profit))}
      </output>
      <TwoPercentGrid locale={locale} />
      <div className="mt-auto flex flex-col gap-1">
        <p className="flex justify-between gap-3 text-body-2-regular text-portal-navy-foreground/85">
          <span>{isHi ? 'औसत वार्षिक लाभ' : 'Average yearly profit'}</span>
          <span className="font-mono tabular-nums">{formatINRCompact(profit * RUPEES_PER_CRORE)}</span>
        </p>
        <Slider
          thumbLabel={isHi ? 'औसत वार्षिक लाभ, करोड़ रुपये में' : 'Average yearly profit in crore rupees'}
          minValue={5}
          maxValue={500}
          step={5}
          value={profit}
          onChange={setProfit}
          showTooltip={false}
        />
      </div>
      <div>
        <ButtonLink href={`/csr-calculator?profit=${profit}`} variant="secondary" size="small" trailingIcon={RiArrowRightLine}>
          {isHi ? 'पूरा हिसाब देखें' : 'Open the calculator'}
        </ButtonLink>
      </div>
    </div>
  );
}
