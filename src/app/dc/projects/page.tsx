import type {ReactNode} from 'react';
import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {RiAddLine} from '@remixicon/react';
import {FrozenBanner} from '@/components/admin/frozen';
import {ButtonLink} from '@/components/base/buttons/button';
import {DcSubNav} from '@/components/dc/dc-sub-nav';
import {ProjectForm} from '@/components/dc/project-form';
import {ProjectsTable} from '@/components/dc/projects-table';
import {EmptyStateCard, PageHeader} from '@/components/ui/common';
import {requirePageActor} from '@/server/authz';
import {can, projectPowers} from '@/server/rbac';
import {getDirectProject, getDirectProjectOptions, listAllProjects} from '@/server/services/direct-projects';
import {getFundDashboard} from '@/server/services/funds';

export const metadata: Metadata = {title: 'Projects'};

const UUID = /^[0-9a-f-]{36}$/i;
const HOME = '/dc/projects';

/** `?add=1` opens an empty form and `?edit=<id>` opens a saved project, so both can be linked to. */
export default async function DcProjectsPage({searchParams}: {searchParams: Promise<Record<string, string | undefined>>}) {
  const actor = await requirePageActor({workspace: 'dc', permission: 'project.view_internal', next: HOME});
  const canManage = can(actor.role, 'legacy.manage');
  const {add, edit} = await searchParams;
  if (canManage && edit) return <EditProject id={edit} />;
  if (canManage && add) return <AddProject />;

  const projects = await listAllProjects();
  const addButton = canManage ? (
    <ButtonLink href={`${HOME}?add=1`} size="small" variant="primary" leadingIcon={RiAddLine}>
      Add project
    </ButtonLink>
  ) : undefined;
  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5 p-4 sm:p-6">
      <PageHeader title="Projects" description="Past and current CSR projects in Ramgarh." actions={addButton} />
      <DcSubNav />
      {projects.length === 0 ? <EmptyStateCard title="No projects yet" action={addButton} /> : <ProjectsTable projects={projects} powers={projectPowers(actor.role)} />}
    </div>
  );
}

function FormPage({title, description, children}: {title: string; description?: string; children: ReactNode}) {
  return (
    <div className="mx-auto flex w-full min-w-0 max-w-5xl flex-col gap-5 p-4 sm:p-6">
      <PageHeader title={title} description={description} breadcrumbs={[{label: 'Projects', href: HOME}, {label: title}]} />
      {children}
    </div>
  );
}

const loadFundLeft = async () => (await getFundDashboard()).position?.availableForAllocation ?? null;

async function AddProject() {
  const [options, fundLeft] = await Promise.all([getDirectProjectOptions(), loadFundLeft()]);
  return (
    <FormPage title="Add project" description="It is approved and shown on the website as soon as you save it.">
      <ProjectForm options={options} fundLeft={fundLeft} />
    </FormPage>
  );
}

async function EditProject({id}: {id: string}) {
  if (!UUID.test(id)) notFound();
  const [project, options, fundLeft] = await Promise.all([getDirectProject(id), getDirectProjectOptions(), loadFundLeft()]);
  if (!project) notFound();
  return (
    <FormPage title="Edit project" description={project.referenceNumber}>
      {project.freeze ? <FrozenBanner info={project.freeze} /> : <ProjectForm key={project.id} options={options} fundLeft={fundLeft} project={project} />}
    </FormPage>
  );
}
