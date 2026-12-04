import type {Metadata} from 'next';
import {VStack} from '@astryxdesign/core/Stack';
import {Section} from '@astryxdesign/core/Section';
import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {Badge} from '@astryxdesign/core/Badge';
import {Text} from '@astryxdesign/core/Text';
import {Table, TableHeader, TableBody, TableRow, TableCell, TableHeaderCell} from '@astryxdesign/core/Table';
import {requirePageActor} from '@/server/authz';
import {partnerMonitoring} from '@/server/services/partner';
import {PageHeader, DemoTag} from '@/components/ui/common';
import {FinancialForm} from '@/components/partner-workspace/report-forms';
import {formatDate, formatINR} from '@/lib/format';

export const metadata: Metadata = {title: 'Financial reports'};
const REPORTABLE = ['PARTNERSHIP_FORMALIZED', 'IMPLEMENTATION', 'DELAYED', 'COMPLETED'];

export default async function Page() {
  const actor = await requirePageActor({workspace: 'agency', permission: 'financial.submit', next: '/agency/financials'});
  const {org, projects} = await partnerMonitoring(actor);
  const reportable = projects.filter((p) => REPORTABLE.includes(p.status));
  const rows = projects.flatMap((p) => p.financials.map((f) => ({...f, projectTitle: p.title, isOwn: f.organizationId === org.id})));

  return (
    <Section variant="transparent" padding={6}>
      <VStack gap={5}>
        <PageHeader
          title="Financial reports"
          description="Report funds received and expenditure incurred, by period. CSR funds, reported expenditure, verified expenditure and other scheme funding are always kept separate."
        />
        <FinancialForm projects={reportable.map((p) => ({id: p.id, title: p.title, referenceNumber: p.referenceNumber}))} canStateCommitment={false} />
        <Card>
          <VStack gap={3}>
            <Heading level={2}>Reports on your projects</Heading>
            {rows.length === 0 ? (
              <Text type="supporting">No financial reports yet.</Text>
            ) : (
              <Table density="compact">
                <TableHeader>
                  <TableRow>
                    <TableHeaderCell>Project</TableHeaderCell>
                    <TableHeaderCell>Period</TableHeaderCell>
                    <TableHeaderCell>Funds released</TableHeaderCell>
                    <TableHeaderCell>Expenditure reported</TableHeaderCell>
                    <TableHeaderCell>Expenditure verified</TableHeaderCell>
                    <TableHeaderCell>Other scheme</TableHeaderCell>
                    <TableHeaderCell>Status</TableHeaderCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((f) => (
                    <TableRow key={f.id}>
                      <TableCell>
                        {f.projectTitle} {f.isOwn ? null : <Badge label="Funder report" />} <DemoTag isDemo={f.isDemo} compact />
                      </TableCell>
                      <TableCell>{`${formatDate(f.periodStart)} – ${formatDate(f.periodEnd)}`}</TableCell>
                      <TableCell>{formatINR(f.fundsReleased)}</TableCell>
                      <TableCell>{formatINR(f.expenditureReported)}</TableCell>
                      <TableCell>{formatINR(f.expenditureVerified)}</TableCell>
                      <TableCell>{f.otherSchemeFunding ? `${formatINR(f.otherSchemeFunding)}${f.otherSchemeName ? ` (${f.otherSchemeName})` : ''}` : '—'}</TableCell>
                      <TableCell>
                        <Badge variant={f.status === 'VERIFIED' ? 'success' : f.status === 'RETURNED' ? 'warning' : 'info'} label={f.status.charAt(0) + f.status.slice(1).toLowerCase()} />
                        {f.status === 'RETURNED' && f.reviewComment ? <Text type="supporting" size="sm">{f.reviewComment}</Text> : null}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </VStack>
        </Card>
      </VStack>
    </Section>
  );
}
