import 'server-only';
/**
 * Server views shared by the corporate and agency workspaces. Every view receives the Actor and reads
 * only through organization-scoped services (src/server/services/partner.ts).
 */
import Link from 'next/link';
import {eq} from 'drizzle-orm';
import {Accordion, AccordionItem} from '@/components/base/accordion/accordion';
import {ButtonLink} from '@/components/base/buttons/button';
import {DocumentList} from '@/components/documents/document-list';
import {DocumentUploader} from '@/components/documents/document-uploader';
import {FilterBar} from '@/components/partners/filter-bar';
import {AlertBanner, DemoTag, EmptyStateCard, KpiTile, MetadataGrid, PageHeader, ProjectStatusBadge, SurfaceCard, ToneChip, filledItems} from '@/components/ui/common';
import {ProgressBar} from '@/components/ui/progress';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
import {ClientPagedNodes} from '@/components/ui/list-pagination';
import {INTEREST_LABEL, MILESTONE_LABEL, SECTOR_META, VERIFICATION_LABEL, formatDate, formatDateTime, formatINR, formatINRCompact, formatINRDifference, formatNumber} from '@/lib/format';
import type {Actor} from '@/server/authz';
import {getDb, schema} from '@/server/db';
import {listOrganizationDocuments} from '@/server/services/documents';
import {getOwnOrganization, listOrgMembers, listOwnInterests, listOwnPartnerships, partnerMonitoring, type Organization} from '@/server/services/partner';
import type {ProjectMoney} from '@/server/services/project-money';
import {EmailForm, PasswordForm} from '@/components/account/sign-in-forms';
import {MembersPanel} from './account-settings';
import {WithdrawInterest} from './express-interest';
import {ProfileForm} from './profile-form';

type SP = Record<string, string | string[] | undefined>;
const one = (sp: SP, k: string) => (Array.isArray(sp[k]) ? (sp[k] as string[])[0] : (sp[k] as string | undefined)) ?? '';
const many = (sp: SP, k: string) => one(sp, k).split(',').filter(Boolean);

/* ───────────────────────── Verification banner ───────────────────────── */

export function VerificationBanner({
  org,
  profileHref,
  documentsHref,
}: {
  org: Organization;
  profileHref: string;
  documentsHref: string;
}) {
  if (org.verificationStatus === 'VERIFIED') return null;
  const v = VERIFICATION_LABEL[org.verificationStatus];
  return (
    <AlertBanner
      tone={org.verificationStatus === 'REJECTED' || org.verificationStatus === 'EXPIRED' ? 'danger' : 'warning'}
      title={`${v.label}: the district has to verify you before you can show interest in a project`}
      description={org.verificationNotes ? `Note from the district: ${org.verificationNotes}` : 'Complete your profile and upload your registration documents.'}
      action={
        <div className="flex flex-wrap gap-2">
          <ButtonLink size="small" variant="secondary" href={profileHref}>
            Complete profile
          </ButtonLink>
          <ButtonLink size="small" variant="primary" href={documentsHref}>
            Upload documents
          </ButtonLink>
        </div>
      }
    />
  );
}

/* ───────────────────────── Interests ───────────────────────── */

export async function InterestsView({
  actor,
  searchParams,
  projectBase,
}: {
  actor: Actor;
  searchParams: SP;
  projectBase: string;
}) {
  const all = await listOwnInterests(actor);
  const statuses = many(searchParams, 'status');
  const q = one(searchParams, 'q').toLowerCase();
  const rows = all.filter(
    (r) => (!statuses.length || statuses.includes(r.interest.status)) && (!q || `${r.projectTitle} ${r.projectRef}`.toLowerCase().includes(q)),
  );
  const counts = new Map<string, number>();
  for (const r of all) counts.set(r.interest.status, (counts.get(r.interest.status) ?? 0) + 1);
  const open = all.filter((r) => !['CONVERTED', 'CLOSED'].includes(r.interest.status)).length;

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5">
      <PageHeader
        title="Our interests"
        description="Projects you asked to support, and the next step for each."
      />
      {all.length > 0 ? (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <KpiTile label="Open" value={open} definition="The district is following up" />
            <KpiTile label="Became partnerships" value={counts.get('CONVERTED') ?? 0} definition="Agreement signed" />
            <KpiTile
              label="Amount offered"
              value={formatINRCompact(
                all.filter((r) => !['CONVERTED', 'CLOSED'].includes(r.interest.status)).reduce((s, r) => s + Number(r.interest.indicativeAmount ?? 0), 0),
              )}
              definition="In open interests, not binding"
            />
          </div>
          <FilterBar
            searchLabel="Search interests"
            resultCount={rows.length}
            facets={[
              {
                key: 'status',
                label: 'Status',
                options: Object.entries(INTEREST_LABEL).map(([value, label]) => ({value, label, count: counts.get(value) ?? 0})),
              },
            ]}
          />
        </>
      ) : null}
      {rows.length === 0 ? (
        <EmptyStateCard
          title={all.length === 0 ? 'No interests yet' : 'Nothing matches'}
          description={all.length === 0 ? 'Open a project you like and show interest.' : 'Try another word or status.'}
          action={
            all.length === 0 ? (
              <ButtonLink variant="primary" href={projectBase}>
                Find projects
              </ButtonLink>
            ) : undefined
          }
        />
      ) : (
        <ClientPagedNodes pageSize={10} className="flex flex-col gap-3">
          {rows.map((r) => (
            <SurfaceCard key={r.interest.id}>
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-col gap-0.5">
                    <Link href={`${projectBase}/${r.projectId}`} className="text-headline-medium text-text-primary hover:text-text-brand hover:underline">
                      {r.projectTitle}
                    </Link>
                    <span className="text-caption-1-regular text-text-secondary">
                      {r.projectRef} · {SECTOR_META[r.sector].label} · submitted {formatDate(r.interest.createdAt)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <ToneChip
                      tone={r.interest.status === 'CONVERTED' ? 'success' : r.interest.status === 'CLOSED' ? 'neutral' : 'cyan'}
                      label={INTEREST_LABEL[r.interest.status]}
                    />
                    <ProjectStatusBadge status={r.projectStatus} />
                    <DemoTag isDemo={r.interest.isDemo} compact />
                    {!['CONVERTED', 'CLOSED'].includes(r.interest.status) ? <WithdrawInterest interestId={r.interest.id} /> : null}
                  </div>
                </div>
                <MetadataGrid
                  items={filledItems([
                    {label: 'Scope', value: r.interest.interestScope},
                    {label: 'Proposed support', value: r.interest.proposedSupport},
                    {label: 'Amount offered', value: r.interest.indicativeAmount ? formatINR(r.interest.indicativeAmount) : null},
                    {label: 'Your contact', value: r.contactName},
                    {label: 'District officer', value: r.officerName},
                    {
                      label: 'Next step',
                      value: r.interest.nextAction
                        ? `${r.interest.nextAction}${r.interest.nextActionDue ? ` · by ${formatDate(r.interest.nextActionDue)}` : ''}`
                        : null,
                    },
                  ])}
                />
                {r.activities.length > 0 ? (
                  <Accordion variant="divided">
                    <AccordionItem id={`hist-${r.interest.id}`} title={`Follow-up history (${r.activities.length})`}>
                      <div className="flex flex-col divide-y divide-separator-border">
                        {r.activities.map((a) => (
                          <div key={a.activity.id} className="flex flex-col gap-0.5 py-2">
                            <span className="text-body-2-medium text-text-primary">{a.activity.summary}</span>
                            <span className="text-caption-1-regular text-text-secondary">
                              {formatDate(a.activity.occurredOn)} · {a.activity.activityType.toLowerCase()}
                              {a.actorName ? ` · ${a.actorName}` : ''}
                              {a.activity.nextAction ? ` · next: ${a.activity.nextAction}` : ''}
                            </span>
                          </div>
                        ))}
                      </div>
                    </AccordionItem>
                  </Accordion>
                ) : null}
              </div>
            </SurfaceCard>
          ))}
        </ClientPagedNodes>
      )}
    </div>
  );
}

/* ───────────────────────── Partnerships ───────────────────────── */

export async function PartnershipsView({actor, projectBase}: {actor: Actor; projectBase: string}) {
  const rows = await listOwnPartnerships(actor);
  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5">
      <PageHeader
        title="Partnerships"
        description="Your signed agreements with the district."
      />
      {rows.length === 0 ? (
        <EmptyStateCard
          title="No partnerships recorded yet"
          description="A signed agreement appears here once the district records it."
        />
      ) : (
        <ClientPagedNodes pageSize={10} className="flex flex-col gap-3">
          {rows.map((r) => (
            <SurfaceCard key={r.partnership.id}>
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-col gap-0.5">
                    <Link href={`${projectBase}/${r.projectId}`} className="text-headline-medium text-text-primary hover:text-text-brand hover:underline">
                      {r.projectTitle}
                    </Link>
                    <span className="text-caption-1-regular text-text-secondary">
                      {r.projectRef} · {SECTOR_META[r.sector].label} · {r.blockName} block
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <ToneChip
                      tone={r.partnership.status === 'ACTIVE' ? 'success' : 'neutral'}
                      label={r.partnership.status === 'ACTIVE' ? 'Active' : r.partnership.status.charAt(0) + r.partnership.status.slice(1).toLowerCase()}
                    />
                    <ProjectStatusBadge status={r.projectStatus} />
                    <DemoTag isDemo={r.partnership.isDemo} compact />
                  </div>
                </div>
                <MetadataGrid
                  items={filledItems([
                    {label: 'Agreement reference', value: r.partnership.agreementReference},
                    {
                      label: r.partnership.endDate ? 'Valid' : 'Valid from',
                      value: r.partnership.endDate
                        ? `${formatDate(r.partnership.effectiveDate)} – ${formatDate(r.partnership.endDate)}`
                        : formatDate(r.partnership.effectiveDate),
                    },
                    {label: 'Your role', value: r.myRole === 'CSR_FUNDER' ? 'CSR funder' : 'Implementing agency'},
                    {label: 'Reporting', value: r.partnership.reportingSchedule.toLowerCase()},
                    {
                      label: 'Parties',
                      value: r.parties.map((p) => `${p.name} (${p.role === 'CSR_FUNDER' ? 'CSR funder' : 'implementing agency'})`).join(', '),
                    },
                    {label: 'Responsibilities', value: r.partnership.responsibilities},
                  ])}
                />
              </div>
            </SurfaceCard>
          ))}
        </ClientPagedNodes>
      )}
    </div>
  );
}

/* ───────────────────────── Projects ───────────────────────── */

/** Sanctioned, released and what is left, the same three figures the district pages show. */
export function MoneyRow({money}: {money: ProjectMoney}) {
  if (money.sanctioned === 0 && money.released === 0) return null;
  const figures = [
    {label: 'Sanctioned', value: formatINRCompact(money.sanctioned)},
    {label: 'Released', value: formatINRCompact(money.released)},
    {label: 'Yet to release', value: formatINRDifference(money.sanctioned, money.released)},
  ];
  return (
    <dl className="grid min-w-0 grid-cols-3 divide-x divide-separator-border border border-border-button-default border-t-2 border-t-portal-panel-header bg-background-primary-default">
      {figures.map((f) => (
        <div key={f.label} className="flex min-w-0 flex-col gap-0.5 px-2.5 py-3 sm:px-4">
          <dt className="break-words text-caption-1-medium text-text-secondary sm:text-body-2-medium">{f.label}</dt>
          <dd className="break-words font-mono text-body-semibold text-portal-kpi-accent tabular-nums sm:text-title-2-semibold">{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export async function MonitoringView({
  actor,
  projectBase,
  title,
  description,
}: {
  actor: Actor;
  projectBase: string;
  title: string;
  description: string;
}) {
  const {projects} = await partnerMonitoring(actor);
  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5">
      <PageHeader title={title} description={description} />
      {projects.length === 0 ? (
        <EmptyStateCard
          title="No projects yet"
          description="A project appears here as soon as the district links it to you."
        />
      ) : (
        <ClientPagedNodes pageSize={8} className="flex flex-col gap-4">
          {projects.map((p) => (
            <SurfaceCard key={p.id}>
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-col gap-0.5">
                    <Link href={`${projectBase}/${p.id}`} className="text-headline-medium text-text-primary hover:text-text-brand hover:underline">
                      {p.title}
                    </Link>
                    <span className="text-caption-1-regular text-text-secondary">
                      {p.referenceNumber} · {SECTOR_META[p.sector].label} · {p.blockName} block
                      {p.startDate && p.expectedCompletionDate ? ` · ${formatDate(p.startDate)} – ${formatDate(p.expectedCompletionDate)}` : ''}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <ProjectStatusBadge status={p.status} />
                    <DemoTag isDemo={p.isDemo} compact />
                  </div>
                </div>

                <MoneyRow money={p.money} />

                <MetadataGrid
                  items={filledItems([
                    {label: 'Committed by companies', value: p.finance.commit > 0 && p.finance.commit !== p.money.sanctioned ? formatINR(p.finance.commit) : null},
                    {label: 'Spent (reported)', value: p.finance.reported > 0 ? formatINR(p.finance.reported) : null},
                    {label: 'Spent (checked by district)', value: p.finance.verified > 0 ? formatINR(p.finance.verified) : null},
                    {label: 'From other schemes', value: p.finance.other > 0 ? formatINR(p.finance.other) : null},
                  ])}
                />

                {p.milestones.length > 0 ? (
                  <div className="flex flex-col gap-3">
                    <ProgressBar label="Milestones completed" value={p.progress} showValue tone={p.status === 'DELAYED' ? 'warning' : 'accent'} />
                    <SimpleTable headers={['Milestone', 'Due', 'Progress', 'Status']} ariaLabel={`Milestones of ${p.title}`}>
                      {p.milestones.map((m) => (
                        <SimpleRow key={m.id}>
                          <SimpleCell>{m.title}</SimpleCell>
                          <SimpleCell>{formatDate(m.dueDate)}</SimpleCell>
                          <SimpleCell>{m.progressPercent}%</SimpleCell>
                          <SimpleCell>
                            <ToneChip tone={MILESTONE_LABEL[m.status].tone} label={MILESTONE_LABEL[m.status].label} />
                          </SimpleCell>
                        </SimpleRow>
                      ))}
                    </SimpleTable>
                  </div>
                ) : null}

                {p.indicators.length > 0 ? (
                  <div className="flex flex-col gap-2">
                    <h3 className="text-body-medium text-text-primary">Impact indicators</h3>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {p.indicators.map((i) => {
                        const latest = i.observations[0];
                        const target = Number(i.target ?? 0);
                        const actual = Number(latest?.actualValue ?? 0);
                        return (
                          <SurfaceCard key={i.id} tone="muted" padding="sm">
                            <div className="flex flex-col gap-1.5">
                              <span className="text-body-2-medium text-text-primary">{i.name}</span>
                              <span className="text-caption-1-regular text-text-secondary">{i.definition}</span>
                              <div className="text-title-2-semibold text-text-primary tabular-nums">
                                {latest ? formatNumber(actual) : '—'}{' '}
                                <span className="text-body-2-regular text-text-secondary">
                                  / {formatNumber(target)} {i.unit}
                                </span>
                              </div>
                              {target > 0 ? (
                                <ProgressBar
                                  label="Of target"
                                  value={Math.min(actual, target)}
                                  max={target}
                                  tone="success"
                                />
                              ) : null}
                              <span className="text-caption-1-regular text-text-secondary">
                                {latest
                                  ? `${formatDate(latest.periodStart)} – ${formatDate(latest.periodEnd)} · ${latest.reviewStatus === 'ACCEPTED' ? 'reviewed' : 'awaiting review'}`
                                  : 'No observation reported yet'}
                              </span>
                            </div>
                          </SurfaceCard>
                        );
                      })}
                    </div>
                  </div>
                ) : null}

                {p.updates.length > 0 ? (
                  <Accordion variant="divided">
                    <AccordionItem id={`upd-${p.id}`} title={`Progress reports (${p.updates.length})`}>
                      <div className="flex flex-col divide-y divide-separator-border">
                        {p.updates.map((u) => (
                          <div key={u.id} className="flex flex-wrap items-start justify-between gap-2 py-2.5">
                            <div className="min-w-0 flex-1">
                              <p className="text-body-2-medium text-text-primary">{u.narrative}</p>
                              <p className="text-caption-1-regular text-text-secondary">
                                {formatDate(u.periodStart)} – {formatDate(u.periodEnd)}
                                {u.physicalProgressValue ? ` · ${formatNumber(u.physicalProgressValue)} ${u.physicalProgressUnit ?? ''}` : ''}
                                {u.reviewComment ? ` · Reviewer: ${u.reviewComment}` : ''}
                              </p>
                            </div>
                            <ToneChip
                              tone={u.status === 'ACCEPTED' ? 'success' : u.status === 'SUBMITTED' ? 'info' : 'warning'}
                              label={u.status.charAt(0) + u.status.slice(1).toLowerCase()}
                            />
                          </div>
                        ))}
                      </div>
                    </AccordionItem>
                  </Accordion>
                ) : null}
              </div>
            </SurfaceCard>
          ))}
        </ClientPagedNodes>
      )}
    </div>
  );
}

/* ───────────────────────── Documents ───────────────────────── */

export async function OrgDocumentsView({actor}: {actor: Actor}) {
  const org = await getOwnOrganization(actor);
  const docs = await listOrganizationDocuments(actor, org.id);
  const isCorporate = org.kind === 'CORPORATE';
  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5">
      <PageHeader
        title="Documents"
        description={
          isCorporate
            ? 'Incorporation certificate, CSR policy and board resolution.'
            : 'Registration certificate, CSR-1, 12A/80G and audited accounts.'
        }
      />
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        {docs.length > 0 ? (
          <SurfaceCard title="Uploaded documents">
            <DocumentList
              documents={docs.map((d) => ({
                id: d.id,
                title: d.title,
                documentType: d.documentType,
                classification: d.classification,
                fileName: d.fileName,
                sizeBytes: d.sizeBytes,
                version: d.version,
                createdAt: d.createdAt,
                isDemo: d.isDemo,
              }))}
              emptyText="No documents uploaded yet."
            />
          </SurfaceCard>
        ) : null}
        <SurfaceCard
          title="Upload a document"
          subtitle="PDF, image or Office file up to 15 MB. Only you and the district can see it."
        >
          <DocumentUploader
            organizationId={org.id}
            allowedTypes={['REGISTRATION_CERTIFICATE', 'FINANCIAL_STATEMENT', 'MOU', 'IMPACT_REPORT', 'OTHER']}
            defaultType="REGISTRATION_CERTIFICATE"
            allowPublic={false}
            supersedes={docs.map((d) => ({id: d.id, title: `${d.title} (v${d.version})`}))}
          />
        </SurfaceCard>
      </div>
    </div>
  );
}

/* ───────────────────────── Profile ───────────────────────── */

export async function OrgProfileView({actor}: {actor: Actor}) {
  const org = await getOwnOrganization(actor);
  const blocks = await getDb()
    .select({name: schema.administrativeUnit.name})
    .from(schema.administrativeUnit)
    .where(eq(schema.administrativeUnit.unitType, 'BLOCK'));
  const v = VERIFICATION_LABEL[org.verificationStatus];
  const isCorporate = org.kind === 'CORPORATE';

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5">
      <PageHeader
        title={isCorporate ? 'Company profile' : 'Organization profile'}
        description="Keep your details up to date."
        eyebrow={
          <div className="flex flex-wrap items-center gap-1.5">
            <ToneChip tone={v.tone} label={v.label} />
            <DemoTag isDemo={org.isDemo} compact />
          </div>
        }
      />
      <MetadataGrid
        items={filledItems([
          {label: 'Verified on', value: org.verifiedAt ? formatDate(org.verifiedAt) : null},
          {label: 'Source checked', value: org.verificationSource},
          {label: 'District note', value: org.verificationNotes},
        ])}
      />
      <ProfileForm
        kind={org.kind}
        isVerified={org.verificationStatus === 'VERIFIED'}
        sectorOptions={Object.entries(SECTOR_META).map(([value, m]) => ({value, label: m.label}))}
        blockOptions={blocks.map((b) => b.name)}
        initial={{
          legalName: org.legalName,
          displayName: org.displayName ?? '',
          cin: org.cin ?? '',
          crn: org.crn ?? '',
          registrationReference: org.registrationReference ?? '',
          pan: org.pan ?? '',
          registeredAddress: org.registeredAddress ?? '',
          website: org.website ?? '',
          csrContactName: org.csrContactName ?? '',
          csrContactEmail: org.csrContactEmail ?? '',
          csrContactPhone: org.csrContactPhone ?? '',
          sectorsOfInterest: org.sectorsOfInterest,
          blockPreferences: org.blockPreferences,
          annualCsrProgramme: org.annualCsrProgramme ?? '',
          experienceSummary: org.experienceSummary ?? '',
          pastProjects: org.pastProjects ?? '',
          yearEstablished: org.yearEstablished,
        }}
      />
    </div>
  );
}

/* ───────────────────────── Settings ───────────────────────── */

export async function OrgSettingsView({actor, title}: {actor: Actor; title: string}) {
  const members = await listOrgMembers(actor);
  const me = members.find((m) => m.userId === actor.id);
  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5">
      <PageHeader title={title} description="Your team, email and password." />
      <MembersPanel
        canManage={me?.memberRole === 'ADMIN'}
        members={members.map((m) => ({
          id: m.id,
          name: m.name,
          email: m.email,
          designation: m.designation,
          memberRole: m.memberRole,
          isAuthorizedContact: m.isAuthorizedContact,
          isActive: m.isActive,
          lastLogin: m.lastLoginAt ? formatDateTime(m.lastLoginAt) : 'never',
        }))}
      />
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
        <EmailForm />
        <PasswordForm />
      </div>
    </div>
  );
}
