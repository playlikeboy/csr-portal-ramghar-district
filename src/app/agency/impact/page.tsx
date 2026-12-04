import type {Metadata} from 'next';
import {VStack} from '@astryxdesign/core/Stack';
import {Section} from '@astryxdesign/core/Section';
import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {Badge} from '@astryxdesign/core/Badge';
import {Table, TableHeader, TableBody, TableRow, TableCell, TableHeaderCell} from '@astryxdesign/core/Table';
import {Text} from '@astryxdesign/core/Text';
import {requirePageActor} from '@/server/authz';
import {partnerMonitoring} from '@/server/services/partner';
import {PageHeader} from '@/components/ui/common';
import {ImpactForm} from '@/components/partner-workspace/report-forms';
import {formatDate, formatNumber} from '@/lib/format';

export const metadata: Metadata = {title: 'Impact reporting'};
const REPORTABLE = ['PARTNERSHIP_FORMALIZED', 'IMPLEMENTATION', 'DELAYED', 'COMPLETED'];

export default async function Page() {
  const actor = await requirePageActor({workspace: 'agency', permission: 'impact.submit', next: '/agency/impact'});
  const {projects} = await partnerMonitoring(actor);
  const indicators = projects.filter((p) => REPORTABLE.includes(p.status)).flatMap((p) => p.indicators.map((i) => ({...i, projectTitle: p.title})));

  return (
    <Section variant="transparent" padding={6}>
      <VStack gap={5}>
        <PageHeader
          title="Impact reporting"
          description="Report measured values against the indicators agreed with the district. Each indicator has a definition, baseline, target and measurement method."
        />
        <ImpactForm
          indicators={indicators.map((i) => ({id: i.id, name: i.name, unit: i.unit, projectTitle: i.projectTitle, definition: i.definition, methodology: i.methodology}))}
        />
        <Card>
          <VStack gap={3}>
            <Heading level={2}>Indicators and observations</Heading>
            {indicators.length === 0 ? (
              <Text type="supporting">No indicators defined yet.</Text>
            ) : (
              <Table density="compact">
                <TableHeader>
                  <TableRow>
                    <TableHeaderCell>Indicator</TableHeaderCell>
                    <TableHeaderCell>Project</TableHeaderCell>
                    <TableHeaderCell>Baseline</TableHeaderCell>
                    <TableHeaderCell>Target</TableHeaderCell>
                    <TableHeaderCell>Latest</TableHeaderCell>
                    <TableHeaderCell>Period</TableHeaderCell>
                    <TableHeaderCell>Review</TableHeaderCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {indicators.map((i) => {
                    const o = i.observations[0];
                    return (
                      <TableRow key={i.id}>
                        <TableCell>
                          {i.name}
                        </TableCell>
                        <TableCell>{i.projectTitle}</TableCell>
                        <TableCell>{`${formatNumber(i.baseline)} ${i.unit}`}</TableCell>
                        <TableCell>{`${formatNumber(i.target)} ${i.unit}`}</TableCell>
                        <TableCell>{o ? `${formatNumber(o.actualValue)} ${i.unit}` : '—'}</TableCell>
                        <TableCell>{o ? `${formatDate(o.periodStart)} – ${formatDate(o.periodEnd)}` : '—'}</TableCell>
                        <TableCell>{o ? <Badge variant={o.reviewStatus === 'ACCEPTED' ? 'success' : o.reviewStatus === 'SUBMITTED' ? 'info' : 'warning'} label={o.reviewStatus.charAt(0) + o.reviewStatus.slice(1).toLowerCase()} /> : '—'}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </VStack>
        </Card>
      </VStack>
    </Section>
  );
}
