import {Accordion, AccordionItem} from '@/components/base/accordion/accordion';
import type {Dict} from '@/lib/i18n/dictionaries';

/** Plain-language questions and answers for the home page. Text lives in the i18n dictionary (explore.home.faq). */
export function HomeFaq({t}: {t: Dict}) {
  return (
    <Accordion variant="divided">
      {t.explore.home.faq.map((f, i) => (
        <AccordionItem key={f.q} id={`faq-${i}`} title={f.q}>
          {f.a}
        </AccordionItem>
      ))}
    </Accordion>
  );
}
