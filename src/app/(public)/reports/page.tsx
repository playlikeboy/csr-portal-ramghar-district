import type {Metadata} from 'next';
import {Grid} from '@astryxdesign/core/Grid';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Card} from '@astryxdesign/core/Card';
import {Text} from '@astryxdesign/core/Text';
import {Heading} from '@astryxdesign/core/Heading';
import {Button} from '@astryxdesign/core/Button';
import {Banner} from '@astryxdesign/core/Banner';
import {List, ListItem} from '@astryxdesign/core/List';
import {Band} from '@/components/public/blocks';
import {PageHeader} from '@/components/ui/common';
import {getPublicStats} from '@/server/services/public';
import {DEMO_LABEL} from '@/lib/format';
import {getT} from '@/lib/i18n/server';
import {publicPageMetadata} from '@/lib/seo-server';
import {JsonLd} from '@/components/seo/json-ld';
import {breadcrumbJsonLd} from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata('reports', '/reports');
}
export const dynamic = 'force-dynamic';

const FORMATS = [
  {key: 'pdf', label: 'PDF'},
  {key: 'xlsx', label: 'Excel'},
  {key: 'csv', label: 'CSV'},
] as const;

export default async function ReportsPage() {
  const [stats, t] = await Promise.all([getPublicStats(), getT()]);
  const c = t.pages.reports;
  return (
    <Band padding={6}>
      <JsonLd data={breadcrumbJsonLd([{name: t.common.home, path: '/'}, {name: c.crumb}])} />
      <PageHeader
        title={c.title}
        description={c.description}
        breadcrumbs={[{label: t.common.home, href: '/'}, {label: c.crumb}]}
      />
      {stats.anyDemo ? <Banner status="warning" title={DEMO_LABEL} description={c.demoBanner} /> : null}
      <Grid columns={{minWidth: 300, repeat: 'fill'}} gap={4}>
        {c.list.map((r) => (
          <Card key={r.key} padding={5}>
            <VStack gap={3}>
              <Heading level={2}>{r.title}</Heading>
              <Text as="p" color="secondary">
                {r.description}
              </Text>
              <HStack gap={2} wrap="wrap">
                {FORMATS.map((f) => (
                  <Button key={f.key} label={`${f.label}`} variant={f.key === 'pdf' ? 'primary' : 'secondary'} href={`/api/reports/public?report=${r.key}&format=${f.key}`} />
                ))}
              </HStack>
            </VStack>
          </Card>
        ))}
      </Grid>
      <Card padding={5} variant="muted">
        <VStack gap={2}>
          <Heading level={2}>{c.includedTitle}</Heading>
          <List>
            <ListItem label={c.included} description={c.includedText} />
            <ListItem label={c.notIncluded} description={c.notIncludedText} />
            <ListItem label={c.filtered} description={c.filteredText} />
          </List>
          <Text type="supporting" size="sm" as="p">
            {c.nationalNote}
          </Text>
        </VStack>
      </Card>
    </Band>
  );
}
