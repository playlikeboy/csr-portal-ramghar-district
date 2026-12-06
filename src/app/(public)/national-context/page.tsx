import type {Metadata} from 'next';
import {Link} from '@astryxdesign/core/Link';
import {Card} from '@astryxdesign/core/Card';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {Button} from '@astryxdesign/core/Button';
import {ProsePage} from '@/components/public/prose';
import {getT} from '@/lib/i18n/server';
import {publicPageMetadata} from '@/lib/seo-server';

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata('national', '/national-context');
}

export default async function NationalContextPage() {
  const t = await getT();
  const p = t.pages.national;
  const [law, ...rest] = p.sections;
  return (
    <ProsePage
      title={p.title}
      crumb={p.crumb}
      description={p.description}
      sections={[
        law,
        {
          heading: p.portal.heading,
          paragraphs: [
            <>
              {p.portal.before}
              <Link href="https://www.csr.gov.in" target="_blank">
                {p.portal.link}
              </Link>
              {p.portal.after}
            </>,
            p.portal.noFigures,
          ],
        },
        ...rest,
      ]}
      aside={
        <Card padding={5} variant="muted">
          <VStack gap={2}>
            <Text weight="semibold">{p.resourcesTitle}</Text>
            <HStack gap={2} wrap="wrap">
              <Button label={p.resourceCsr} href="https://www.csr.gov.in" target="_blank" />
              <Button label={p.resourceMca} href="https://www.mca.gov.in" target="_blank" />
              <Button label={p.resourceDistrict} href="https://ramgarh.nic.in" target="_blank" />
            </HStack>
            <Text type="supporting" size="sm">
              {p.externalNote}
            </Text>
          </VStack>
        </Card>
      }
    />
  );
}
