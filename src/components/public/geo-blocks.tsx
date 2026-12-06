import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Link} from '@astryxdesign/core/Link';
import type {Dict} from '@/lib/i18n/dictionaries';

/** Short, quotable "What is Ramgarh CSR Connect?" answer, rendered on the server (home and About). */
export function DefinitionBlock({t, footnote}: {t: Dict; footnote?: string}) {
  return (
    <VStack gap={2} maxWidth={760}>
      <Heading level={2}>{t.seo.definitionTitle}</Heading>
      <Text as="p" textWrap="pretty">
        {t.seo.definition}
      </Text>
      {footnote ? (
        <Text type="supporting" size="sm" as="p">
          {footnote}
        </Text>
      ) : null}
    </VStack>
  );
}

/** Question-style answers ("What is CSR?", "How does a company fund a project?", "How is CSR money tracked?") with sources. */
export function CsrAnswers({t}: {t: Dict}) {
  const s = t.seo;
  return (
    <Card padding={6}>
      <VStack gap={6} maxWidth={760}>
        {s.qa.map((item) => (
          <VStack key={item.q} gap={2}>
            <Heading level={2}>{item.q}</Heading>
            {item.a.map((para) => (
              <Text key={para} as="p" color="secondary" textWrap="pretty">
                {para}
              </Text>
            ))}
          </VStack>
        ))}
        <HStack gap={2} wrap="wrap" vAlign="center">
          <Text type="supporting" size="sm">
            {s.sourcesLabel}
          </Text>
          <Link href="https://www.mca.gov.in" type="supporting" isExternalLink>
            {s.sourceAct}
          </Link>
          <Text type="supporting" size="sm">
            ·
          </Text>
          <Link href="https://www.csr.gov.in" type="supporting" isExternalLink>
            {s.sourcePortal}
          </Link>
        </HStack>
      </VStack>
    </Card>
  );
}
