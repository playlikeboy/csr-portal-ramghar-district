import type {Metadata} from 'next';
import {Layout, LayoutContent} from '@astryxdesign/core/Layout';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Grid} from '@astryxdesign/core/Grid';
import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Badge} from '@astryxdesign/core/Badge';
import {requirePageActor} from '@/server/authz';
import {applyFilters, DATE_BASIS_LABEL, filterOptions, filtersToParams, loadProjectFacts, parseAnalyticsFilters} from '@/server/services/analytics';
import {REPORT_TYPES, type ReportType} from '@/server/services/reports';
import {READINESS_LABEL} from '@/lib/format';
import {DemoTag, KpiTile, PageHeader} from '@/components/ui/common';
import {ExportButtons} from '@/components/reports/export-buttons';
import {UrlFilters, type FilterField} from '@/components/reports/url-filters';

export const metadata: Metadata = {title: 'Reports'};

const GROUPS: Array<{title: string; description: string; types: ReportType[]}> = [
  {title: 'Portfolio', description: 'What is in the project bank and where.', types: ['portfolio', 'block', 'sector', 'department', 'organization']},
  {title: 'Money and delivery', description: 'Reported finances and physical progress.', types: ['financial', 'progress', 'delayed']},
  {title: 'Results and periods', description: 'Impact indicators and period summaries for meetings and annual reports.', types: ['impact', 'quarterly', 'annual']},
];

export default async function ReportsPage({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  await requirePageActor({workspace: 'admin', permission: 'report.generate', next: '/admin/reports'});
  const sp = await searchParams;
  const filters = parseAnalyticsFilters(sp);
  const all = await loadProjectFacts();
  const facts = applyFilters(all, filters);
  const opts = filterOptions(all);
  const qs = filtersToParams(filters).toString();
  const blocks = new Set(facts.map((f) => f.blockName)).size;
  const delayed = facts.filter((f) => f.status === 'DELAYED' || f.milestonesDelayed > 0).length;
  const hasDemo = facts.some((f) => f.isDemo);

  const fields: FilterField[] = [
    {key: 'fy', label: 'Financial year', type: 'multi', options: opts.fys},
    {key: 'basis', label: 'Assign period by', type: 'select', placeholder: DATE_BASIS_LABEL.created, width: 240, options: (Object.keys(DATE_BASIS_LABEL) as Array<keyof typeof DATE_BASIS_LABEL>).map((k) => ({value: k, label: DATE_BASIS_LABEL[k]}))},
    {key: 'block', label: 'Block', type: 'multi', options: opts.blocks},
    {key: 'sector', label: 'Sector', type: 'multi', options: opts.sectors},
    {key: 'department', label: 'Department', type: 'multi', options: opts.departments, width: 240},
    {key: 'org', label: 'Organization', type: 'multi', options: opts.orgs, width: 240},
    {key: 'stage', label: 'Lifecycle stage', type: 'multi', options: opts.stages},
    {key: 'status', label: 'Status', type: 'multi', options: opts.statuses, width: 220},
    {key: 'readiness', label: 'Readiness', type: 'multi', options: opts.readiness.map((r) => ({...r, label: READINESS_LABEL[r.value] ?? r.value}))},
  ];

  return (
    <Layout
      height="auto"
      contentWidth={1280}
      content={
        <LayoutContent padding={6}>
          <VStack gap={6}>
            <PageHeader
              title="Reports"
              description="Download meeting-ready reports as PDF, Excel or CSV. Set the filters once; every report below uses them. Each file states its filters, definitions and source, and every download is recorded in the audit trail."
              breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Reports'}]}
              eyebrow={hasDemo ? <DemoTag /> : undefined}
            />
            <Card>
              <UrlFilters fields={fields} resultCount={facts.length} resultLabel={`of ${all.length} projects in scope`} />
            </Card>
            <Grid columns={{minWidth: 170, repeat: 'fill'}} gap={3}>
              <KpiTile label="Projects in scope" value={facts.length.toLocaleString('en-IN')} definition="Projects matching the filters above (excluding deleted records)." />
              <KpiTile label="Blocks covered" value={String(blocks)} definition="Distinct blocks with at least one project in scope." />
              <KpiTile label="Delayed or overdue" value={String(delayed)} definition="Projects marked delayed, or with at least one delayed milestone." />
              <KpiTile label="Demo records" value={String(facts.filter((f) => f.isDemo).length)} definition="Illustrative records created for demonstration; they are labelled in every export." />
            </Grid>
            {GROUPS.map((g) => (
              <VStack key={g.title} gap={3}>
                <VStack gap={0}>
                  <Heading level={2}>{g.title}</Heading>
                  <Text type="supporting">{g.description}</Text>
                </VStack>
                <Grid columns={{minWidth: 340, repeat: 'fill'}} gap={3}>
                  {g.types.map((t) => (
                    <Card key={t}>
                      <VStack gap={3}>
                        <VStack gap={1}>
                          <HStack gap={2} vAlign="center">
                            <Heading level={3}>{REPORT_TYPES[t].title}</Heading>
                            {t === 'financial' ? <Badge variant="blue" label="7 categories" /> : null}
                          </HStack>
                          <Text type="supporting" size="sm">
                            {REPORT_TYPES[t].description}
                          </Text>
                        </VStack>
                        <ExportButtons endpoint={`/api/reports/${t}`} keepParams={false} extra={Object.fromEntries(new URLSearchParams(qs))} />
                      </VStack>
                    </Card>
                  ))}
                </Grid>
              </VStack>
            ))}
            <Card variant="muted">
              <VStack gap={1}>
                <Heading level={3}>Public data downloads</Heading>
                <Text type="supporting" size="sm">
                  Citizens and companies can download the published portfolio, block-wise, sector-wise and annual summaries without signing in at /api/reports/public. Those files contain only projects listed publicly, and never coordinates of sensitive sites.
                </Text>
              </VStack>
            </Card>
          </VStack>
        </LayoutContent>
      }
    />
  );
}
