import type {Metadata} from 'next';
import {VStack} from '@astryxdesign/core/Stack';
import {Section} from '@astryxdesign/core/Section';
import {requirePageActor} from '@/server/authz';
import {partnerMonitoring} from '@/server/services/partner';
import {MonitoringView} from '@/components/partner-workspace/views';
import {FinancialForm} from '@/components/partner-workspace/report-forms';

export const metadata: Metadata = {title: 'Monitoring'};
const REPORTABLE = ['PARTNERSHIP_FORMALIZED', 'IMPLEMENTATION', 'DELAYED', 'COMPLETED'];

export default async function Page() {
  const actor = await requirePageActor({workspace: 'corporate', permission: 'partnership.view_own', next: '/corporate/monitoring'});
  const {projects} = await partnerMonitoring(actor);
  const reportable = projects.filter((p) => REPORTABLE.includes(p.status));
  return (
    <VStack gap={0}>
      <MonitoringView
        actor={actor}
        projectBase="/corporate/projects"
        title="Monitoring"
        description="Milestones, reviewed progress reports, financial position and impact indicators for the projects your company supports."
      />
      {reportable.length > 0 ? (
        <Section variant="transparent" padding={6}>
          <FinancialForm projects={reportable.map((p) => ({id: p.id, title: p.title, referenceNumber: p.referenceNumber}))} canStateCommitment />
        </Section>
      ) : null}
    </VStack>
  );
}
