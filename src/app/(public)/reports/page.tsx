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

export const metadata: Metadata = {title: 'Reports & open data'};
export const dynamic = 'force-dynamic';

const REPORTS = [
  {key: 'portfolio', title: 'Public project portfolio', description: 'Every published project with sector, block, stage, readiness, estimated cost and target beneficiaries.'},
  {key: 'block', title: 'Block-wise summary', description: 'Projects, estimated cost and beneficiaries for each of Ramgarh’s six blocks.'},
  {key: 'sector', title: 'Sector-wise summary', description: 'Projects and cost by Schedule VII–aligned focus sector.'},
  {key: 'annual', title: 'Annual summary', description: 'Year-on-year publication, partnership and completion counts.'},
] as const;

const FORMATS = [
  {key: 'pdf', label: 'PDF'},
  {key: 'xlsx', label: 'Excel'},
  {key: 'csv', label: 'CSV'},
] as const;

export default async function ReportsPage() {
  const stats = await getPublicStats();
  return (
    <Band padding={6}>
      <PageHeader
        title="Reports & open data"
        description="Download public summaries as PDF for reading, or Excel and CSV for your own analysis. Files are generated live from the public directory."
        breadcrumbs={[{label: 'Home', href: '/'}, {label: 'Reports'}]}
      />
      {stats.anyDemo ? <Banner status="warning" title={DEMO_LABEL} description="Downloads currently contain illustrative demonstration data and carry that label on every page." /> : null}
      <Grid columns={{minWidth: 300, repeat: 'fill'}} gap={4}>
        {REPORTS.map((r) => (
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
          <Heading level={2}>What is included — and what is not</Heading>
          <List>
            <ListItem label="Included" description="Projects approved and published to the public directory, at every later stage, with public-safe fields only." />
            <ListItem label="Not included" description="Draft or rejected proposals, internal review notes, exact locations of sensitive sites and restricted documents." />
            <ListItem label="Filtered downloads" description="On the project directory, “Download this list” exports exactly the projects matching your current filters." />
          </List>
          <Text type="supporting" size="sm" as="p">
            For national CSR spending data filed by companies, use the National CSR Portal of the Ministry of Corporate Affairs (csr.gov.in).
          </Text>
        </VStack>
      </Card>
    </Band>
  );
}
