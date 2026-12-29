import type {Metadata} from 'next';
import {FinancialForm} from '@/components/partner-workspace/report-forms';
import {MonitoringView} from '@/components/partner-workspace/views';
import {requirePageActor} from '@/server/authz';
import {partnerMonitoring} from '@/server/services/partner';

export const metadata: Metadata = {title: 'Projects'};
const REPORTABLE = ['PARTNERSHIP_FORMALIZED', 'IMPLEMENTATION', 'DELAYED', 'COMPLETED'];

export default async function Page() {
  const actor = await requirePageActor({workspace: 'corporate', permission: 'partnership.view_own', next: '/corporate/monitoring'});
  const {projects} = await partnerMonitoring(actor);
  const reportable = projects.filter((p) => REPORTABLE.includes(p.status) && !p.isFrozen);
  return (
    <div className="flex flex-col gap-5">
      <MonitoringView
        actor={actor}
        projectBase="/corporate/projects"
        title="Projects"
        description="Money, milestones and progress of the projects you support."
      />
      {reportable.length > 0 ? (
        <div className="mx-auto w-full max-w-7xl">
          <FinancialForm
            projects={reportable.map((p) => ({id: p.id, title: p.title, referenceNumber: p.referenceNumber}))}
            canStateCommitment
          />
        </div>
      ) : null}
    </div>
  );
}
