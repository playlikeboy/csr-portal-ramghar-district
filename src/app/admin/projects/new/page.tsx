import {asc, eq} from 'drizzle-orm';
import {PageHeader} from '@/components/ui/common';
import {EMPTY_WIZARD, ProposalWizard} from '@/components/department/proposal-wizard';
import {requirePageActor} from '@/server/authz';
import {getDb, schema} from '@/server/db';
import {listBlocks} from '@/server/services/department';

export const metadata = {title: 'New project'};

export default async function AdminNewProjectPage() {
  await requirePageActor({workspace: 'admin', permission: 'project.create', next: '/admin/projects/new'});
  const [blocks, departments] = await Promise.all([
    listBlocks(),
    getDb()
      .select({id: schema.department.id, name: schema.department.name})
      .from(schema.department)
      .where(eq(schema.department.active, true))
      .orderBy(asc(schema.department.name)),
  ]);

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-5xl flex-col gap-5">
      <PageHeader
        title="New CSR Project"
        description="Create and publish a district CSR project directly."
        breadcrumbs={[
          {label: 'Command centre', href: '/admin/dashboard'},
          {label: 'Projects', href: '/admin/projects'},
          {label: 'New project'},
        ]}
      />
      <div className="min-w-0 w-full">
        <ProposalWizard initial={EMPTY_WIZARD} blocks={blocks} departments={departments} adminBase />
      </div>
    </div>
  );
}
