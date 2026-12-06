import type {Metadata} from 'next';
import {Center} from '@astryxdesign/core/Center';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Button} from '@astryxdesign/core/Button';
import {Divider} from '@astryxdesign/core/Divider';
import {BrandMark} from '@/components/shell/brand-mark';
import {RetryButton} from '@/components/pwa/retry-button';
import {DICTIONARIES} from '@/lib/i18n/dictionaries';

/** Precached by public/sw.js and shown when a page cannot load offline. Both languages, so it fits any visitor. */
export const metadata: Metadata = {
  title: `${DICTIONARIES.en.pwa.offlineMetaTitle} / ${DICTIONARIES.hi.pwa.offlineMetaTitle}`,
  robots: {index: false, follow: false},
};

export default function OfflinePage() {
  const en = DICTIONARIES.en.pwa;
  const hi = DICTIONARIES.hi.pwa;
  return (
    <Center axis="both" padding={6} minHeight="100dvh">
      <VStack gap={5} maxWidth={560} hAlign="center">
        <BrandMark size={56} />
        <VStack gap={2} hAlign="center">
          <Heading level={1}>{en.offlineTitle}</Heading>
          <Text as="p" color="secondary">
            {en.offlineText}
          </Text>
        </VStack>
        <section lang="hi">
          <VStack gap={2} hAlign="center">
            <Heading level={2}>{hi.offlineTitle}</Heading>
            <Text as="p" color="secondary">
              {hi.offlineText}
            </Text>
          </VStack>
        </section>
        <HStack gap={2} wrap="wrap" hAlign="center">
          <RetryButton label={`${en.retry} / ${hi.retry}`} />
          <Button label={`${en.home} / ${hi.home}`} href="/" />
        </HStack>
        <Divider />
        <Text type="supporting" size="sm" as="p">
          {en.offlineDemo} {hi.offlineDemo}
        </Text>
      </VStack>
    </Center>
  );
}
