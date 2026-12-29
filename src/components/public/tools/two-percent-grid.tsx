import type {Locale} from '@/lib/i18n/config';
import {cx} from '@/utils/cx';

const SQUARES = Array.from({length: 100}, (_, i) => i);
const CSR_SQUARES = 2;

/** The two per cent rule as a picture: of a hundred rupees of profit, two are for CSR. For dark green panels. */
export function TwoPercentGrid({locale}: {locale: Locale}) {
  return (
    <figure className="flex flex-col gap-3">
      <div aria-hidden="true" className="grid grid-cols-[repeat(20,minmax(0,1fr))] gap-1 sm:gap-1.5">
        {SQUARES.map((i) => (
          <span key={i} className={cx('aspect-square', i < CSR_SQUARES ? 'two-percent-lit bg-portal-navy-foreground' : 'bg-portal-navy-foreground/12')} />
        ))}
      </div>
      <figcaption className="text-body-2-regular text-portal-navy-foreground/85">{locale === 'hi' ? 'लाभ के हर ₹100 में से ₹2 CSR के लिए' : '₹2 of every ₹100 of profit goes to CSR'}</figcaption>
    </figure>
  );
}
