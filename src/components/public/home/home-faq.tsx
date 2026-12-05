import {Collapsible, CollapsibleGroup} from '@astryxdesign/core/Collapsible';
import {Text} from '@astryxdesign/core/Text';
import type {Dict} from '@/lib/i18n/dictionaries';

/** Plain-language questions and answers for the home page. Text lives in the i18n dictionary (explore.home.faq). */
export function HomeFaq({t}: {t: Dict}) {
  return (
    <CollapsibleGroup type="single" hasDividers>
      {t.explore.home.faq.map((f, i) => (
        <Collapsible key={f.q} value={`faq-${i}`} trigger={<Text weight="semibold">{f.q}</Text>}>
          <Text as="p" color="secondary">
            {f.a}
          </Text>
        </Collapsible>
      ))}
    </CollapsibleGroup>
  );
}
