import 'server-only';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {DocumentList} from '@/components/documents/document-list';
import {DocumentUploader} from '@/components/documents/document-uploader';
import {AlertBanner, DemoTag, KpiTile, MetadataGrid, PageHeader, ProjectStatusBadge, SurfaceCard, ToneChip, filledItems} from '@/components/ui/common';
import {ClientPagedNodes, PagedTable} from '@/components/ui/list-pagination';
import {SimpleCell, SimpleRow} from '@/components/ui/simple-table';
import {INTEREST_LABEL, SECTOR_META, VERIFICATION_LABEL, formatDate, formatDateTime, formatINR, formatINRCompact} from '@/lib/format';
import {ORG_TYPE_LABEL, toEditableOrganization} from '@/lib/org-types';
import type {Actor} from '@/server/authz';
import type {Sector} from '@/server/db/schema';
import {can} from '@/server/rbac';
import {listBlocks} from '@/server/services/department';
import {listOrganizationDocuments} from '@/server/services/documents';
import {getOrganizationDetail, type OrgKind} from '@/server/services/org-admin';
import {NO_MONEY, addMoney} from '@/server/services/project-money';
import {OrganizationActions} from './org-record-form';
import {VerifyPanel} from './verify-panel';

const PARTNERSHIP_TONE = {DRAFT: 'neutral', ACTIVE: 'success', COMPLETED: 'info', TERMINATED: 'danger'} as const;

export async function OrgDetail({actor, id, kind}: {actor: Actor; id: string; kind: OrgKind}) {
  const detail = await getOrganizationDetail(id);
  if (!detail || detail.org.kind !== kind) notFound();
  const {org, members, interests, partnerships, verifierName, history, projects, depositsTotal} = detail;
  const [documents, blocks] = await Promise.all([listOrganizationDocuments(actor, id), listBlocks()]);
  const base = kind === 'CORPORATE' ? '/admin/corporates' : '/admin/implementing-agencies';
  const v = VERIFICATION_LABEL[org.verificationStatus];
  const money = projects.map((p) => p.money).reduce(addMoney, NO_MONEY);

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5">
      <PageHeader
        title={org.legalName}
        description={org.displayName && org.displayName !== org.legalName ? `Public name: ${org.displayName}` : undefined}
        breadcrumbs={[
          {label: 'Command centre', href: '/admin/dashboard'},
          {label: kind === 'CORPORATE' ? 'Corporates' : 'Implementing agencies', href: base},
          {label: org.legalName},
        ]}
        eyebrow={
          <div className="flex flex-wrap items-center gap-1.5">
            <ToneChip tone={v.tone} label={v.label} />
            {org.isDemo ? <DemoTag /> : null}
          </div>
        }
        actions={can(actor.role, 'org.manage') ? <OrganizationActions kind={kind} org={toEditableOrganization(org)} blocks={blocks.map((b) => b.name)} /> : undefined}
      />

      {org.verificationStatus !== 'VERIFIED' ? (
        <AlertBanner
          tone="warning"
          title="Not verified"
          description="Check the registration papers before you record a partnership."
        />
      ) : null}

      {projects.length > 0 || depositsTotal > 0 ? (
        <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
          {kind === 'CORPORATE' ? <KpiTile label="Total CSR Fund Till Date" value={formatINRCompact(depositsTotal)} definition="Deposited with the district" /> : null}
          <KpiTile label="Projects" value={projects.length} definition={kind === 'CORPORATE' ? 'Linked to this company' : 'Linked to this agency'} />
          <KpiTile label="Sanctioned" value={formatINRCompact(money.sanctioned)} definition={formatINR(money.sanctioned)} />
          <KpiTile label="Released" value={formatINRCompact(money.released)} definition={formatINR(money.released)} />
        </div>
      ) : null}

      <div className="grid min-w-0 grid-cols-1 items-start gap-5 lg:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-4 lg:col-span-2">
          <SurfaceCard title="Profile">
            <div className="flex min-w-0 flex-col gap-4">
              <MetadataGrid
                className="w-full min-w-0 [&_dd]:min-w-0 [&_dd]:break-words"
                items={[
                  {label: 'Type', value: ORG_TYPE_LABEL[org.organizationType]},
                  {label: 'CIN', value: org.cin},
                  {label: 'CSR-1 registration (CRN)', value: org.crn},
                  {label: 'Other registration', value: org.registrationReference},
                  {label: 'Address', value: org.registeredAddress},
                  {
                    label: 'Website',
                    value: org.website ? (
                      <a href={org.website} target="_blank" rel="noopener noreferrer" className="break-all text-text-brand hover:underline">
                        {org.website}
                      </a>
                    ) : null,
                  },
                  {label: 'Year established', value: org.yearEstablished},
                  {label: 'CSR contact', value: [org.csrContactName, org.csrContactPhone, org.csrContactEmail].filter(Boolean).join(' · ')},
                  {label: 'Added on', value: formatDate(org.createdAt)},
                ].filter((item) => item.value)}
              />

              {org.sectorsOfInterest.length ? (
                <div className="flex flex-col gap-1.5">
                  <span className="text-body-2-medium text-text-primary">Sectors of interest</span>
                  <div className="flex flex-wrap gap-1.5">
                    {org.sectorsOfInterest.map((s) => (
                      <ToneChip key={s} tone={SECTOR_META[s as Sector]?.color ?? 'neutral'} label={SECTOR_META[s as Sector]?.label ?? s} />
                    ))}
                  </div>
                </div>
              ) : null}

              {org.blockPreferences.length ? (
                <div className="flex flex-col gap-1">
                  <span className="text-body-2-medium text-text-primary">Block preferences</span>
                  <p className="text-body-2-regular text-text-secondary">{org.blockPreferences.join(', ')}</p>
                </div>
              ) : null}

              {org.annualCsrProgramme ? (
                <div className="flex flex-col gap-1">
                  <span className="text-body-2-medium text-text-primary">Annual CSR programme (voluntarily supplied)</span>
                  <p className="text-body-2-regular text-text-secondary">{org.annualCsrProgramme}</p>
                </div>
              ) : null}

              {org.experienceSummary ? (
                <div className="flex flex-col gap-1">
                  <span className="text-body-2-medium text-text-primary">Experience</span>
                  <p className="text-body-2-regular text-text-secondary">{org.experienceSummary}</p>
                </div>
              ) : null}

              {org.pastProjects ? (
                <div className="flex flex-col gap-1">
                  <span className="text-body-2-medium text-text-primary">Past projects</span>
                  <p className="whitespace-pre-line text-body-2-regular text-text-secondary">{org.pastProjects}</p>
                </div>
              ) : null}
            </div>
          </SurfaceCard>

          {projects.length > 0 ? (
            <SurfaceCard title="Projects">
              <PagedTable pageSize={10} headers={['Project', 'Sanctioned', 'Released', 'Status']}>
                {projects.map((p) => (
                  <SimpleRow key={p.id}>
                    <SimpleCell>
                      <div className="flex flex-col">
                        <Link href={`/admin/projects/${p.id}`} className="text-body-medium text-text-brand hover:underline">
                          {p.title}
                        </Link>
                        <span className="text-caption-1-regular text-text-secondary">{p.referenceNumber}</span>
                      </div>
                    </SimpleCell>
                    <SimpleCell className="tabular-nums">{formatINR(p.money.sanctioned)}</SimpleCell>
                    <SimpleCell className="tabular-nums">{formatINR(p.money.released)}</SimpleCell>
                    <SimpleCell>
                      <ProjectStatusBadge status={p.status} />
                    </SimpleCell>
                  </SimpleRow>
                ))}
              </PagedTable>
            </SurfaceCard>
          ) : null}

          {interests.length > 0 ? (
            <SurfaceCard title="Interests">
              <PagedTable pageSize={10} headers={['Project', 'Status', 'Amount offered', 'Received']}>
                {interests.map((i) => (
                  <SimpleRow key={i.id}>
                    <SimpleCell>
                      <div className="flex flex-col">
                        <Link href={`/admin/partner-interests/${i.id}`} className="text-body-medium text-text-brand hover:underline">
                          {i.projectRef}
                        </Link>
                        <span className="text-caption-1-regular text-text-secondary">{i.projectTitle}</span>
                      </div>
                    </SimpleCell>
                    <SimpleCell>{INTEREST_LABEL[i.status]}</SimpleCell>
                    <SimpleCell>{formatINR(i.indicativeAmount)}</SimpleCell>
                    <SimpleCell>{formatDate(i.createdAt)}</SimpleCell>
                  </SimpleRow>
                ))}
              </PagedTable>
            </SurfaceCard>
          ) : null}

          {partnerships.length > 0 ? (
            <SurfaceCard title="Partnerships">
              <PagedTable pageSize={10} headers={['Agreement', 'Project', 'Role', 'Status']}>
                {partnerships.map((p) => (
                  <SimpleRow key={p.id}>
                    <SimpleCell>
                      <div className="flex flex-col">
                        <Link href={`/admin/partnerships/${p.id}`} className="text-body-medium text-text-brand hover:underline">
                          {p.agreementReference}
                        </Link>
                        <span className="text-caption-1-regular text-text-secondary">From {formatDate(p.effectiveDate)}</span>
                      </div>
                    </SimpleCell>
                    <SimpleCell>
                      <Link href={`/admin/projects/${p.projectId}`} className="text-body-medium text-text-brand hover:underline">
                        {p.projectRef}
                      </Link>
                    </SimpleCell>
                    <SimpleCell>{p.partyRole === 'CSR_FUNDER' ? 'CSR funder' : 'Implementing agency'}</SimpleCell>
                    <SimpleCell>
                      <ToneChip tone={PARTNERSHIP_TONE[p.status]} label={p.status.toLowerCase()} />
                    </SimpleCell>
                  </SimpleRow>
                ))}
              </PagedTable>
            </SurfaceCard>
          ) : null}

          <SurfaceCard title="Documents">
            <DocumentList documents={documents} emptyText="No registration or verification documents uploaded" canManage={can(actor.role, 'document.manage')} allowPublic={false} />
          </SurfaceCard>
          {can(actor.role, 'document.manage') ? (
            <SurfaceCard title="Upload a document">
              <DocumentUploader organizationId={org.id} allowPublic={false} defaultType="REGISTRATION_CERTIFICATE" supersedes={documents.map((d) => ({id: d.id, title: `${d.title} (v${d.version})`}))} />
            </SurfaceCard>
          ) : null}
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <SurfaceCard title="Verification record">
            <MetadataGrid
              className="!grid-cols-1 w-full min-w-0 [&_dd]:min-w-0 [&_dd]:break-words"
              items={filledItems([
                {label: 'Status', value: <ToneChip tone={v.tone} label={v.label} />},
                {label: 'Source checked', value: org.verificationSource},
                {label: 'Notes', value: org.verificationNotes},
                {label: 'Verified on', value: org.verifiedAt ? formatDate(org.verifiedAt) : null},
                {label: 'Verified by', value: verifierName},
              ])}
            />
          </SurfaceCard>

          {can(actor.role, 'org.verify') ? (
            <VerifyPanel
              organizationId={org.id}
              current={org.verificationStatus}
              currentSource={org.verificationSource}
              currentNotes={org.verificationNotes}
              kind={kind}
            />
          ) : null}

          <SurfaceCard title="Members">
            {members.length === 0 ? (
              <p className="text-body-2-regular text-text-secondary">No user accounts linked.</p>
            ) : (
              <ClientPagedNodes pageSize={10} className="flex flex-col divide-y divide-separator-border">
                {members.map((m) => (
                  <div key={m.id} className="flex flex-col gap-1 py-2.5 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-body-2-medium text-text-primary">{m.name}</span>
                      {m.isAuthorizedContact ? <ToneChip tone="cyan" label="Authorized contact" /> : null}
                      {!m.isActive ? <ToneChip tone="neutral" label="Inactive" /> : null}
                    </div>
                    <span className="break-all text-caption-1-regular text-text-secondary">
                      {m.designation ?? m.memberRole} · {m.email}
                    </span>
                  </div>
                ))}
              </ClientPagedNodes>
            )}
          </SurfaceCard>

          <SurfaceCard title="Change history">
            {history.length === 0 ? (
              <p className="text-body-2-regular text-text-secondary">No recorded changes.</p>
            ) : (
              <ClientPagedNodes pageSize={10} className="flex flex-col divide-y divide-separator-border">
                {history.map((h) => (
                  <div key={h.id} className="flex flex-col gap-0.5 py-2 first:pt-0 last:pb-0">
                    <span className="text-body-2-regular text-text-primary">{h.summary ?? h.action}</span>
                    <span className="text-caption-1-regular text-text-secondary">
                      {formatDateTime(h.createdAt)} · {h.actorName ?? 'System'}
                    </span>
                  </div>
                ))}
              </ClientPagedNodes>
            )}
          </SurfaceCard>
        </div>
      </div>
    </div>
  );
}
