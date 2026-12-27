import type {Metadata} from 'next';
import {PartnershipForm} from '@/components/partners/partnership-form';
import {getOne, type SearchParams} from '@/components/partners/params';
import {PageHeader} from '@/components/ui/common';
import {INTEREST_LABEL} from '@/lib/format';
import {requirePageActor} from '@/server/authz';
import {listActiveOrganizations, listInterests, listPartnershipEligibleProjects} from '@/server/services/partnerships';
import {statusLabel} from '@/server/workflow';

export const metadata: Metadata = {title: 'Record partnership'};

export default async function NewPartnershipPage({searchParams}: {searchParams: Promise<SearchParams>}) {
  await requirePageActor({workspace: 'admin', permission: 'partnership.manage'});
  const sp = await searchParams;
  const [projects, interests, orgs] = await Promise.all([
    listPartnershipEligibleProjects(),
    listInterests(),
    listActiveOrganizations(),
  ]);
  const openInterests = interests.filter((i) => i.status !== 'CONVERTED' && i.status !== 'CLOSED');
  const interestId = getOne(sp, 'interest');
  const fromInterest = openInterests.find((i) => i.id === interestId);

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-5xl flex-col gap-5">
      <PageHeader
        title="Record a partnership"
        description="Document an agreement that the parties have reached. Linking an expression of interest marks it converted; the project can be moved along its lifecycle where the workflow allows."
        breadcrumbs={[
          {label: 'Command centre', href: '/admin/dashboard'},
          {label: 'Partnerships', href: '/admin/partnerships'},
          {label: 'Record'},
        ]}
      />
      <PartnershipForm
        projects={projects.map((p) => ({
          id: p.id,
          label: `${p.ref} · ${p.title} (${statusLabel(p.status)})`,
          status: p.status,
        }))}
        interests={openInterests.map((i) => ({
          id: i.id,
          label: `${i.organizationName} — ${INTEREST_LABEL[i.status]}`,
          projectId: i.projectId,
          organizationId: i.organizationId,
        }))}
        funders={orgs
          .filter((o) => o.kind === 'CORPORATE')
          .map((o) => ({id: o.id, label: o.name, verified: o.verificationStatus === 'VERIFIED'}))}
        agencies={orgs
          .filter((o) => o.kind === 'IMPLEMENTING_AGENCY')
          .map((o) => ({id: o.id, label: o.name, verified: o.verificationStatus === 'VERIFIED'}))}
        defaults={{
          projectId: fromInterest?.projectId ?? getOne(sp, 'project') ?? undefined,
          interestId: fromInterest?.id,
          funderId: fromInterest?.organizationId ?? getOne(sp, 'org') ?? undefined,
        }}
      />
    </div>
  );
}
