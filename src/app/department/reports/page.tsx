import {Layout, LayoutContent} from '@astryxdesign/core/Layout';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Grid} from '@astryxdesign/core/Grid';
import {Card} from '@astryxdesign/core/Card';
import {Button} from '@astryxdesign/core/Button';
import {Link} from '@astryxdesign/core/Link';
import {Text} from '@astryxdesign/core/Text';
import {Heading} from '@astryxdesign/core/Heading';
import {Banner} from '@astryxdesign/core/Banner';
import {Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow} from '@astryxdesign/core/Table';
import {requirePageActor} from '@/server/authz';
import {deptPortfolio, getDepartment, deptIdOf} from '@/server/services/department';
import {STATUS_META} from '@/server/workflow';
import {PageHeader, KpiTile} from '@/components/ui/common';
import {DrillBarChart} from '@/components/admin/charts';
import {SECTOR_META, formatINR, formatINRCompact, formatNumber} from '@/lib/format';

export const metadata = {title: 'Department reports'};

const REPORTS: Array<{type: string; title: string; description: string}> = [
  {type: 'portfolio', title: 'Project portfolio', description: 'Every project with sector, location, status, readiness and cost.'},
  {type: 'block', title: 'Block-wise summary', description: 'Projects, costs and beneficiaries by block.'},
  {type: 'sector', title: 'Sector-wise summary', description: 'Projects, costs and beneficiaries by sector.'},
  {type: 'progress', title: 'Physical progress', description: 'Milestones, completion and latest accepted progress.'},
  {type: 'financial', title: 'Financial categories', description: 'Seven separate cost categories per project — never added together.'},
  {type: 'delayed', title: 'Delayed projects', description: 'Projects delayed or with overdue milestones.'},
];

export default async function DepartmentReportsPage() {
  const actor = await requirePageActor({workspace: 'department', permission: 'report.generate'});
  const deptId = deptIdOf(actor);
  const [dept, {byBlock, bySector, byStatus}] = await Promise.all([getDepartment(deptId), deptPortfolio(actor)]);
  const total = byStatus.reduce((s, r) => s + r.n, 0);
  const budget = byStatus.reduce((s, r) => s + Number(r.budget), 0);
  const approved = bySector.reduce((s, r) => s + Number(r.approved), 0);
  const beneficiaries = byBlock.reduce((s, r) => s + Number(r.beneficiaries), 0);
  const href = (type: string, format: string) => `/api/reports/${type}?department=${deptId}&format=${format}`;

  return (
    <Layout
      height="auto"
      contentWidth={1280}
      content={
        <LayoutContent padding={6}>
          <VStack gap={5}>
            <PageHeader
              title="Reports"
              description={`Portfolio summary and downloadable reports for ${dept?.name ?? 'your department'}. Every download is logged in the audit trail.`}
              breadcrumbs={[{label: 'Department', href: '/department/dashboard'}, {label: 'Reports'}]}
            />
            <Grid columns={{minWidth: 200, repeat: 'fill'}} gap={3}>
              <KpiTile label="Projects" value={formatNumber(total)} definition="All statuses" />
              <KpiTile label="Estimated cost" value={formatINRCompact(budget)} definition="Sum of department estimates" />
              <KpiTile label="Approved cost" value={formatINRCompact(approved)} definition="Sanctioned by competent authority" />
              <KpiTile label="Target beneficiaries" value={formatNumber(beneficiaries)} definition="Sum of proposal targets (may overlap)" />
            </Grid>
            <Grid columns={{minWidth: 380, repeat: 'fit'}} gap={4} align="start">
              <Card>
                <VStack gap={3}>
                  <Heading level={2}>Projects by block</Heading>
                  <DrillBarChart label="Projects by block" layout="horizontal" data={byBlock.map((b) => ({label: b.block, value: b.n, secondary: formatINRCompact(Number(b.budget))}))} color="blue" />
                </VStack>
              </Card>
              <Card>
                <VStack gap={3}>
                  <Heading level={2}>Estimated cost by sector</Heading>
                  <DrillBarChart
                    label="Estimated cost by sector"
                    unit="inr"
                    multicolor
                    data={bySector.map((s) => ({label: SECTOR_META[s.sector].label, value: Number(s.budget), href: `/department/projects?sector=${s.sector}`, secondary: `${s.n} projects`}))}
                  />
                </VStack>
              </Card>
            </Grid>
            <Card padding={0}>
              <Table density="compact">
                <TableHeader>
                  <TableRow>
                    <TableHeaderCell>Status</TableHeaderCell>
                    <TableHeaderCell>Projects</TableHeaderCell>
                    <TableHeaderCell>Estimated cost</TableHeaderCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {byStatus.map((r) => (
                    <TableRow key={r.status}>
                      <TableCell>
                        <Link href={`/department/projects?status=${r.status}`}>{STATUS_META[r.status].label}</Link>
                      </TableCell>
                      <TableCell>{formatNumber(r.n)}</TableCell>
                      <TableCell>{formatINR(Number(r.budget))}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
            <VStack gap={3}>
              <Heading level={2}>Download reports</Heading>
              <Banner status="info" title="Reports are filtered to your department" description="PDF for printing and circulation, CSV/XLSX for further analysis. Illustrative demo records are labelled in every export." />
              <Grid columns={{minWidth: 300, repeat: 'fill'}} gap={3}>
                {REPORTS.map((r) => (
                  <Card key={r.type}>
                    <VStack gap={2}>
                      <Text weight="semibold">{r.title}</Text>
                      <Text type="supporting" size="sm">
                        {r.description}
                      </Text>
                      <HStack gap={1}>
                        <Button size="sm" variant="primary" href={href(r.type, 'pdf')} label="PDF" />
                        <Button size="sm" href={href(r.type, 'csv')} label="CSV" />
                        <Button size="sm" href={href(r.type, 'xlsx')} label="Excel" />
                      </HStack>
                    </VStack>
                  </Card>
                ))}
              </Grid>
            </VStack>
          </VStack>
        </LayoutContent>
      }
    />
  );
}
