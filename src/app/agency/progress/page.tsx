import type {Metadata} from 'next';
import {VStack} from '@astryxdesign/core/Stack';
import {Section} from '@astryxdesign/core/Section';
import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {Badge} from '@astryxdesign/core/Badge';
import {List, ListItem} from '@astryxdesign/core/List';
import {Button} from '@astryxdesign/core/Button';
import {requirePageActor} from '@/server/authz';
import {partnerMonitoring} from '@/server/services/partner';
import {PageHeader} from '@/components/ui/common';
import {ProgressForm} from '@/components/partner-workspace/report-forms';
import {formatDate} from '@/lib/format';

export const metadata: Metadata = {title: 'Progress reporting'};
const REPORTABLE = ['PARTNERSHIP_FORMALIZED', 'IMPLEMENTATION', 'DELAYED', 'COMPLETED'];
const STATUS_TONE = {SUBMITTED: 'info', ACCEPTED: 'success', RETURNED: 'warning', FLAGGED: 'error'} as const;

export default async function Page({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  const actor = await requirePageActor({workspace: 'agency', permission: 'progress.submit', next: '/agency/progress'});
  const sp = await searchParams;
  const {org, projects} = await partnerMonitoring(actor);
  const reportable = projects.filter((p) => REPORTABLE.includes(p.status));
  const mine = projects.flatMap((p) => p.updates.filter((u) => u.organizationId === org.id).map((u) => ({...u, projectTitle: p.title})));
  const replaceId = typeof sp.replace === 'string' ? sp.replace : null;
  const toReplace = replaceId ? mine.find((u) => u.id === replaceId && (u.status === 'RETURNED' || u.status === 'FLAGGED')) : null;

  return (
    <Section variant="transparent" padding={6}>
      <VStack gap={5}>
        <PageHeader
          title="Progress reporting"
          description="Report what was done in each period against milestones. The department and District CSR Cell review every report; accepted reports appear to the CSR funder."
        />
        <ProgressForm
          key={toReplace?.id ?? 'new'}
          projects={reportable.map((p) => ({id: p.id, title: p.title, referenceNumber: p.referenceNumber, milestones: p.milestones.map((m) => ({id: m.id, title: m.title, progressPercent: m.progressPercent, status: m.status}))}))}
          replaces={
            toReplace
              ? {id: toReplace.id, projectId: toReplace.projectId, milestoneId: toReplace.milestoneId, narrative: toReplace.narrative, periodStart: toReplace.periodStart, periodEnd: toReplace.periodEnd, reviewComment: toReplace.reviewComment}
              : null
          }
        />
        <Card>
          <VStack gap={3}>
            <Heading level={2}>Your submitted reports</Heading>
            {mine.length === 0 ? (
              <ListItem label="No reports submitted yet." />
            ) : (
              <List hasDividers>
                {mine.map((u) => (
                  <ListItem
                    key={u.id}
                    label={`${u.projectTitle} · ${formatDate(u.periodStart)} – ${formatDate(u.periodEnd)}`}
                    description={u.reviewComment ? `Reviewer: ${u.reviewComment}` : u.narrative}
                    endContent={
                      <>
                        <Badge variant={STATUS_TONE[u.status]} label={u.status.charAt(0) + u.status.slice(1).toLowerCase()} />
                        {u.status === 'RETURNED' || u.status === 'FLAGGED' ? <Button size="sm" label="Correct" href={`/agency/progress?replace=${u.id}`} /> : null}
                      </>
                    }
                  />
                ))}
              </List>
            )}
          </VStack>
        </Card>
      </VStack>
    </Section>
  );
}
