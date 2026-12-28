import type {Metadata} from 'next';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {ViewTabs} from '@/components/admin/view-tabs';
import {ButtonLink} from '@/components/base/buttons/button';
import {DocumentList} from '@/components/documents/document-list';
import {DocumentUploader} from '@/components/documents/document-uploader';
import {ProjectCoverEditor} from '@/components/projects/project-cover-editor';
import {AlertBanner, DemoTag, EmptyStateCard, KpiTile, MetadataGrid, PageHeader, ProjectStatusBadge, SurfaceCard, ToneChip} from '@/components/ui/common';
import {ProgressBar} from '@/components/ui/progress';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
import {LifecycleStepper, ReviewThread, StatusTimeline} from '@/components/workflow/history';
import {getDepartmentReviewers, getReviewThread, getStatusHistory, getTransitionOptions} from '@/components/workflow/options';
import {AssignReviewerForm, DepartmentReviewForm, InternalCommentForm} from '@/components/workflow/review-forms';
import {TransitionPanel} from '@/components/workflow/transition-panel';
import {FINANCIAL_CATEGORIES, INTEREST_LABEL, MILESTONE_LABEL, READINESS_LABEL, SECTOR_META, formatDate, formatDateTime, formatINR, formatINRCompact, formatNumber, todayIST} from '@/lib/format';
import {requirePageActor} from '@/server/authz';
import {can} from '@/server/rbac';
import {listProjectDocuments} from '@/server/services/documents';
import {loadProjectWorkItem} from './data';

export const metadata: Metadata = {title: 'Project work item'};

const TABS = [
  {value: 'overview', label: 'Overview'},
  {value: 'review', label: 'Review & decision'},
  {value: 'documents', label: 'Documents'},
  {value: 'milestones', label: 'Milestones & progress'},
  {value: 'partners', label: 'Partners'},
  {value: 'financials', label: 'Financials'},
  {value: 'impact', label: 'Impact'},
  {value: 'history', label: 'History'},
] as const;
type TabKey = (typeof TABS)[number]['value'];

const SUBMISSION_BADGE: Record<string, 'info' | 'success' | 'warning' | 'danger'> = {
  SUBMITTED: 'info',
  ACCEPTED: 'success',
  VERIFIED: 'success',
  RETURNED: 'warning',
  FLAGGED: 'danger',
};

function LongText({title, value}: {title: string; value: string | null | undefined}) {
  if (!value) return null;
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <h3 className="text-body-2-semibold text-text-primary">{title}</h3>
      <p className="break-words text-body-2-regular text-text-secondary whitespace-pre-line">{value}</p>
    </div>
  );
}

export default async function AdminProjectDetail({
  params,
  searchParams,
}: {
  params: Promise<{id: string}>;
  searchParams: Promise<{tab?: string}>;
}) {
  const actor = await requirePageActor({workspace: 'admin', permission: 'project.view_internal'});
  const {id} = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const data = await loadProjectWorkItem(id);
  if (!data) notFound();
  const p = data.project;
  const tab: TabKey = (TABS.find((t) => t.value === sp.tab)?.value ?? 'overview') as TabKey;

  const [transitions, history, thread, reviewers, documents] = await Promise.all([
    getTransitionOptions(actor, {id: p.id, departmentId: p.departmentId, status: p.status}),
    tab === 'history' || tab === 'review' ? getStatusHistory(p.id) : Promise.resolve([]),
    tab === 'review' ? getReviewThread(actor, p.id) : Promise.resolve([]),
    tab === 'review' && can(actor.role, 'project.assign_reviewer') ? getDepartmentReviewers(p.departmentId) : Promise.resolve([]),
    tab === 'documents' ? listProjectDocuments(actor, p.id) : Promise.resolve([]),
  ]);

  const fin = data.financials;
  // Reports are cumulative to their period end (rows are newest first), so use the latest non-returned one.
  const latestFin = fin.find((r) => r.f.status !== 'RETURNED')?.f ?? null;
  const sumF = (k: 'csrCommitment' | 'fundsReleased' | 'expenditureReported' | 'expenditureVerified' | 'otherSchemeFunding') => {
    if (!latestFin) return 0;
    if (k === 'expenditureVerified' && latestFin.status !== 'VERIFIED') return 0;
    return Number(latestFin[k] ?? 0);
  };
  const moneyValue: Record<string, number | null> = {
    estimatedBudget: Number(p.estimatedBudget),
    approvedBudget: p.approvedBudget === null ? null : Number(p.approvedBudget),
    csrCommitment: sumF('csrCommitment'),
    fundsReleased: sumF('fundsReleased'),
    expenditureReported: sumF('expenditureReported'),
    expenditureVerified: sumF('expenditureVerified'),
    otherSchemeFunding: sumF('otherSchemeFunding'),
  };
  const counts: Partial<Record<TabKey, number>> = {
    milestones: data.milestones.length,
    partners: data.interests.length + data.partnerships.length,
    financials: fin.length,
    impact: data.indicators.length,
    documents: Object.keys(data.uploaderNames).length,
  };
  const msDone = data.milestones.length
    ? Math.round(data.milestones.reduce((a, m) => a + m.progressPercent, 0) / data.milestones.length)
    : null;

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5">
      <PageHeader
        eyebrow={
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-body-2-regular text-text-secondary tabular-nums">{p.referenceNumber}</span>
            <ProjectStatusBadge status={p.status} />
            <ToneChip tone={SECTOR_META[p.sector].color} label={SECTOR_META[p.sector].label} />
            {p.isDemo ? <DemoTag compact /> : null}
          </div>
        }
        title={p.title}
        description={`${data.departmentName} · ${data.blockName} block${p.panchayat ? ` · ${p.panchayat}` : ''}${p.village ? ` · ${p.village}` : ''}`}
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Projects', href: '/admin/projects'}, {label: p.referenceNumber}]}
        actions={
          ['PUBLISHED', 'INTEREST_RECEIVED', 'PARTNERSHIP_IN_PROGRESS', 'PARTNERSHIP_FORMALIZED', 'IMPLEMENTATION', 'DELAYED', 'COMPLETED', 'CLOSED'].includes(p.status) ? (
            <ButtonLink href={`/projects/${p.slug}`} variant="secondary">
              View public page
            </ButtonLink>
          ) : undefined
        }
      />

      <SurfaceCard tone="muted" padding="sm" className="min-w-0 overflow-x-auto">
        <LifecycleStepper status={p.status} />
      </SurfaceCard>

      <ViewTabs
        current={tab}
        views={TABS.map((t) => ({
          value: t.value,
          label: t.label,
          href: `/admin/projects/${p.id}${t.value === 'overview' ? '' : `?tab=${t.value}`}`,
          count: counts[t.value],
        }))}
      />

      {tab === 'overview' ? (
        <div className="grid min-w-0 grid-cols-1 items-start gap-4 lg:grid-cols-2">
          <SurfaceCard title="The need" className="min-w-0">
            <div className="flex flex-col gap-4">
              <LongText title="Need statement" value={p.needStatement} />
              <LongText title="Objectives" value={p.objectives} />
              <LongText title="Proposed intervention" value={p.proposedIntervention} />
              <LongText title="Description" value={p.description} />
              <LongText title="Expected outputs" value={p.expectedOutputs} />
              <LongText title="Expected outcomes" value={p.expectedOutcomes} />
              <LongText title="Operation & maintenance plan" value={p.operationMaintenancePlan} />
              <LongText title="Environmental considerations" value={p.environmentalConsiderations} />
              <LongText title="Scheme convergence" value={p.schemeConvergence} />
            </div>
          </SurfaceCard>
          <div className="flex min-w-0 flex-col gap-4">
            <SurfaceCard
              title="Project Photo (Optional)"
              className="min-w-0"
              subtitle="Shown on the public /projects showcase card and project detail header."
            >
              <ProjectCoverEditor projectId={p.id} initialUrl={p.coverImageUrl} />
            </SurfaceCard>
            <SurfaceCard title="Key facts">
              <MetadataGrid
                className="!grid-cols-1 sm:!grid-cols-2"
                items={[
                  {label: 'Reference', value: p.referenceNumber},
                  {label: 'Sector', value: `${SECTOR_META[p.sector].label}${p.subsector ? ` · ${p.subsector}` : ''}`},
                  {label: 'Department', value: data.departmentName},
                  {label: 'Readiness', value: READINESS_LABEL[p.readinessStatus] ?? p.readinessStatus},
                  {label: 'Location', value: [p.village, p.panchayat, `${data.blockName} block`, p.district].filter(Boolean).join(', ')},
                  {label: 'Location note', value: p.locationDescription ?? '—'},
                  {
                    label: 'Coordinates',
                    value:
                      p.latitude !== null && p.longitude !== null
                        ? `${p.latitude.toFixed(4)}, ${p.longitude.toFixed(4)}${p.isLocationSensitive ? ' (sensitive — not shown publicly)' : ''}`
                        : 'Not recorded',
                  },
                  {
                    label: 'Target beneficiaries',
                    value: `${formatNumber(p.targetBeneficiaries)}${p.beneficiaryDefinition ? ` — ${p.beneficiaryDefinition}` : ''}`,
                  },
                  {label: 'Beneficiary method', value: p.beneficiaryMethodology ?? '—'},
                  {
                    label: 'Estimated cost',
                    value: `${formatINR(p.estimatedBudget)}${p.estimateDate ? ` (estimate of ${formatDate(p.estimateDate)})` : ''}`,
                  },
                  {label: 'Approved cost', value: p.approvedBudget !== null ? formatINR(p.approvedBudget) : 'Not yet approved'},
                  {label: 'Duration', value: p.durationMonths ? `${p.durationMonths} months` : '—'},
                  {label: 'Start / completion', value: `${formatDate(p.startDate)} → ${formatDate(p.expectedCompletionDate)}`},
                ]}
              />
            </SurfaceCard>
            <SurfaceCard title="People & decisions">
              <MetadataGrid
                className="!grid-cols-1 sm:!grid-cols-2"
                items={[
                  {label: 'Department owner', value: data.ownerName ?? '—'},
                  {label: 'Assigned reviewer', value: data.reviewerName ?? 'Unassigned'},
                  {label: 'Decision reference', value: p.approvalReference ?? '—'},
                  {
                    label: 'Decided by',
                    value: data.approverName ? `${data.approverName}${p.approvedAt ? `, ${formatDate(p.approvedAt)}` : ''}` : '—',
                  },
                  {label: 'Published', value: p.publishedAt ? formatDateTime(p.publishedAt) : 'Not published'},
                  {label: 'Created', value: formatDateTime(p.createdAt)},
                  {label: 'Last updated', value: formatDateTime(p.updatedAt)},
                ]}
              />
            </SurfaceCard>
          </div>
        </div>
      ) : null}

      {tab === 'review' ? (
        <div className="grid min-w-0 grid-cols-1 items-start gap-4 lg:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-4">
            <SurfaceCard
              title="Next step"
              className="min-w-0"
              subtitle={`Only the moves your role may make from “${p.status.replaceAll('_', ' ').toLowerCase()}” are offered. Disabled moves explain what is missing.`}
            >
              <TransitionPanel projectId={p.id} transitions={transitions} emptyText="No workflow action is available to your role at this stage." />
            </SurfaceCard>
            {can(actor.role, 'project.assign_reviewer') ? (
              <SurfaceCard title="Department reviewer">
                {reviewers.length === 0 ? (
                  <AlertBanner
                    tone="warning"
                    title="This department has no active reviewer account"
                    description="Ask the administrator to create a Department reviewer user for this department."
                  />
                ) : (
                  <AssignReviewerForm
                    projectId={p.id}
                    reviewers={reviewers.map((r) => ({id: r.id, name: r.name}))}
                    currentReviewerId={p.reviewerUserId}
                  />
                )}
              </SurfaceCard>
            ) : null}
            {can(actor.role, 'project.review_department') && (actor.role !== 'DEPARTMENT_REVIEWER' || actor.departmentId === p.departmentId) ? (
              <SurfaceCard title="Department verification">
                <DepartmentReviewForm projectId={p.id} />
              </SurfaceCard>
            ) : null}
            {can(actor.role, 'project.comment_internal') ? (
              <SurfaceCard
                title="Internal note"
                subtitle="Visible to district officials and department reviewers only. Never shown to partners or the public."
              >
                <InternalCommentForm projectId={p.id} />
              </SurfaceCard>
            ) : null}
          </div>
          <div className="flex min-w-0 flex-col gap-4">
            <SurfaceCard title="Review comments" className="min-w-0">
              <ReviewThread rows={thread} />
            </SurfaceCard>
            <SurfaceCard title="Status timeline">
              <StatusTimeline rows={history} />
            </SurfaceCard>
          </div>
        </div>
      ) : null}

      {tab === 'documents' ? (
        <div className="flex flex-col gap-4">
          <SurfaceCard padding="none" className="min-w-0 overflow-x-auto">
            <DocumentList
              documents={documents.map((d) => ({
                id: d.id,
                title: d.title,
                documentType: d.documentType,
                classification: d.classification,
                fileName: d.fileName,
                sizeBytes: d.sizeBytes,
                version: d.version,
                createdAt: d.createdAt,
                uploaderName: data.uploaderNames[d.id] ?? null,
                isDemo: d.isDemo,
              }))}
            />
          </SurfaceCard>
          <SurfaceCard title="Upload a document">
            <DocumentUploader projectId={p.id} supersedes={documents.map((d) => ({id: d.id, title: `${d.title} (v${d.version})`}))} />
          </SurfaceCard>
        </div>
      ) : null}

      {tab === 'milestones' ? (
        <div className="flex flex-col gap-4">
          <SurfaceCard
            title="Milestones"
            action={
              <Link href={`/admin/monitoring?project=${p.id}`} className="text-body-2-medium text-text-brand hover:underline">
                Review progress in Monitoring →
              </Link>
            }
          >
            <div className="flex flex-col gap-3">
              {msDone !== null ? <ProgressBar label="Average milestone progress" value={msDone} showValue /> : null}
              {data.milestones.length === 0 ? (
                <EmptyStateCard title="No milestones yet" description="Milestones are agreed when a partnership is formalised." />
              ) : (
                <div className="min-w-0 overflow-x-auto">
                <SimpleTable headers={['Milestone', 'Due', 'Status', 'Progress']}>
                  {data.milestones.map((m) => {
                    const overdue = m.status !== 'COMPLETED' && m.dueDate && m.dueDate < todayIST();
                    return (
                      <SimpleRow key={m.id}>
                        <SimpleCell>
                          <div className="flex flex-col">
                            <span className="text-body-2-medium text-text-primary">{m.title}</span>
                            {m.deliverable ? <span className="text-caption-1-regular text-text-secondary">{m.deliverable}</span> : null}
                          </div>
                        </SimpleCell>
                        <SimpleCell>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span>{formatDate(m.dueDate)}</span>
                            {overdue ? <ToneChip tone="danger" label="Overdue" /> : null}
                          </div>
                        </SimpleCell>
                        <SimpleCell>
                          <ToneChip tone={MILESTONE_LABEL[m.status].tone} label={MILESTONE_LABEL[m.status].label} />
                        </SimpleCell>
                        <SimpleCell>
                          <div className="min-w-28">
                            <ProgressBar label={`${m.title} progress`} value={m.progressPercent} showValue />
                          </div>
                        </SimpleCell>
                      </SimpleRow>
                    );
                  })}
                </SimpleTable>
                </div>
              )}
            </div>
          </SurfaceCard>

          <SurfaceCard title="Progress reports">
            {data.updates.length === 0 ? (
              <EmptyStateCard title="No progress reports submitted" />
            ) : (
              <div className="flex flex-col divide-y divide-separator-border">
                {data.updates.map(({u, submitterName, orgName}) => (
                  <div key={u.id} className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0 flex-1">
                      <p className="text-body-2-medium text-text-primary">
                        {formatDate(u.periodStart)} – {formatDate(u.periodEnd)}
                        {u.milestoneProgressPercent !== null ? ` · ${u.milestoneProgressPercent}%` : ''}
                        {u.physicalProgressValue !== null ? ` · ${u.physicalProgressValue} ${u.physicalProgressUnit ?? ''}` : ''}
                      </p>
                      <p className="text-caption-1-regular text-text-secondary">
                        {u.narrative}
                        {orgName || submitterName ? ` — ${[orgName, submitterName].filter(Boolean).join(', ')}` : ''}
                        {u.reviewComment ? ` · District: ${u.reviewComment}` : ''}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                      <ToneChip tone={SUBMISSION_BADGE[u.status] ?? 'neutral'} label={u.status.charAt(0) + u.status.slice(1).toLowerCase()} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </SurfaceCard>
        </div>
      ) : null}

      {tab === 'partners' ? (
        <div className="grid min-w-0 grid-cols-1 items-start gap-4 lg:grid-cols-2">
          <SurfaceCard
            title="Partner interest"
            className="min-w-0"
            subtitle="An expression of interest is an enquiry, not a commitment of funds."
            action={
              <Link href="/admin/partner-interests" className="text-body-2-medium text-text-brand hover:underline">
                All enquiries →
              </Link>
            }
          >
            {data.interests.length === 0 ? (
              <EmptyStateCard title="No interest received yet" />
            ) : (
              <div className="flex flex-col divide-y divide-separator-border">
                {data.interests.map(({i, orgName, legalName, contactName}) => (
                  <div key={i.id} className="flex flex-wrap items-start justify-between gap-2 py-3 first:pt-0 last:pb-0">
                    <div className="min-w-0 flex-1">
                      <p className="text-body-medium text-text-primary">{orgName ?? legalName}</p>
                      <p className="text-caption-1-regular text-text-secondary">
                        {[
                          i.interestScope,
                          i.proposedSupport,
                          i.indicativeAmount ? `Indicative ${formatINRCompact(i.indicativeAmount)} (not a commitment)` : null,
                          contactName ? `Contact: ${contactName}` : null,
                          i.nextAction ? `Next: ${i.nextAction}${i.nextActionDue ? ` by ${formatDate(i.nextActionDue)}` : ''}` : null,
                        ]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <ToneChip
                        tone={i.status === 'CONVERTED' ? 'success' : i.status === 'CLOSED' ? 'neutral' : 'info'}
                        label={INTEREST_LABEL[i.status] ?? i.status}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </SurfaceCard>

          <SurfaceCard
            title="Partnerships"
            className="min-w-0"
            action={
              <Link href="/admin/partnerships" className="text-body-2-medium text-text-brand hover:underline">
                All partnerships →
              </Link>
            }
          >
            {data.partnerships.length === 0 ? (
              <EmptyStateCard title="No partnership recorded" />
            ) : (
              <div className="flex flex-col gap-3">
                {data.partnerships.map((ps) => (
                  <SurfaceCard key={ps.id} tone="muted" padding="sm">
                    <div className="flex flex-col gap-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="min-w-0 break-words text-body-medium text-text-primary">{ps.agreementReference ?? 'Agreement reference pending'}</span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <ToneChip
                            tone={ps.status === 'ACTIVE' ? 'success' : ps.status === 'TERMINATED' ? 'danger' : 'neutral'}
                            label={ps.status.charAt(0) + ps.status.slice(1).toLowerCase()}
                          />
                        </div>
                      </div>
                      <MetadataGrid
                        className="!grid-cols-1"
                        items={[
                          {
                            label: 'Parties',
                            value: ps.parties
                              .map((x) => `${x.orgName ?? x.legalName} (${x.partyRole === 'CSR_FUNDER' ? 'CSR funder' : 'Implementing agency'})`)
                              .join('; '),
                          },
                          {label: 'Effective', value: `${formatDate(ps.effectiveDate)} → ${formatDate(ps.endDate)}`},
                          {label: 'Responsibilities', value: ps.responsibilities ?? '—'},
                          {label: 'Reporting', value: ps.reportingSchedule ?? '—'},
                        ]}
                      />
                    </div>
                  </SurfaceCard>
                ))}
              </div>
            )}
          </SurfaceCard>
        </div>
      ) : null}

      {tab === 'financials' ? (
        <div className="flex flex-col gap-4">
          <AlertBanner
            tone="info"
            title="Each figure is a separate category and is never added to another"
            description="The portal records amounts as reported or verified. It does not receive, hold or transfer any money."
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {FINANCIAL_CATEGORIES.map((c) => (
              <KpiTile
                key={c.key}
                label={c.label}
                value={moneyValue[c.key] === null ? '—' : formatINRCompact(moneyValue[c.key])}
                definition={c.help}
              />
            ))}
          </div>
          <SurfaceCard padding="none" className="min-w-0 overflow-hidden">
            {fin.length === 0 ? (
              <div className="p-4">
                <EmptyStateCard title="No financial reports yet" description="Implementing partners submit periodic reports from their workspace." />
              </div>
            ) : (
              <div className="min-w-0 overflow-x-auto">
              <SimpleTable headers={['Period', 'Reported by', 'CSR commitment', 'Released', 'Exp. reported', 'Exp. verified', 'Other scheme', 'Status']}>
                {fin.map(({f, orgName}) => (
                  <SimpleRow key={f.id}>
                    <SimpleCell>{`${formatDate(f.periodStart)} – ${formatDate(f.periodEnd)}`}</SimpleCell>
                    <SimpleCell>{orgName ?? '—'}</SimpleCell>
                    <SimpleCell className="tabular-nums">{formatINRCompact(f.csrCommitment)}</SimpleCell>
                    <SimpleCell className="tabular-nums">{formatINRCompact(f.fundsReleased)}</SimpleCell>
                    <SimpleCell className="tabular-nums">{formatINRCompact(f.expenditureReported)}</SimpleCell>
                    <SimpleCell className="tabular-nums">{formatINRCompact(f.expenditureVerified)}</SimpleCell>
                    <SimpleCell className="tabular-nums">
                      {f.otherSchemeFunding ? `${formatINRCompact(f.otherSchemeFunding)}${f.otherSchemeName ? ` (${f.otherSchemeName})` : ''}` : '—'}
                    </SimpleCell>
                    <SimpleCell>
                      <div className="flex items-center gap-1.5">
                        <ToneChip tone={SUBMISSION_BADGE[f.status] ?? 'neutral'} label={f.status.charAt(0) + f.status.slice(1).toLowerCase()} />
                      </div>
                    </SimpleCell>
                  </SimpleRow>
                ))}
              </SimpleTable>
              </div>
            )}
          </SurfaceCard>
        </div>
      ) : null}

      {tab === 'impact' ? (
        <SurfaceCard title="Impact indicators" padding="none" className="min-w-0 overflow-hidden">
          {data.indicators.length === 0 ? (
            <div className="p-4">
              <EmptyStateCard
                title="No impact indicators defined"
                description="Indicators with baseline and target are agreed during partnership formalisation."
              />
            </div>
          ) : (
            <div className="min-w-0 overflow-x-auto">
            <SimpleTable headers={['Indicator', 'Baseline', 'Target', 'Latest actual', 'Towards target']}>
              {data.indicators.map((ind) => {
                const latest = ind.observations[0];
                const base = Number(ind.baseline ?? 0);
                const target = Number(ind.target ?? 0);
                const actual = latest ? Number(latest.actualValue) : null;
                const pct =
                  actual !== null && target !== base ? Math.max(0, Math.min(100, Math.round(((actual - base) / (target - base)) * 100))) : null;
                return (
                  <SimpleRow key={ind.id}>
                    <SimpleCell>
                      <div className="flex flex-col">
                        <span className="text-body-2-medium text-text-primary">{ind.name}</span>
                        <span className="text-caption-1-regular text-text-secondary">
                          {[ind.definition, ind.unit ? `Unit: ${ind.unit}` : null, ind.frequency ? `Measured ${ind.frequency.toLowerCase()}` : null]
                            .filter(Boolean)
                            .join(' · ')}
                        </span>
                      </div>
                    </SimpleCell>
                    <SimpleCell>{ind.baseline ?? '—'}</SimpleCell>
                    <SimpleCell>{ind.target ?? '—'}</SimpleCell>
                    <SimpleCell>
                      {latest ? (
                        <div className="flex flex-col">
                          <span className="tabular-nums">{latest.actualValue}</span>
                          <span className="text-caption-1-regular text-text-secondary">
                            {formatDate(latest.periodEnd)} · {latest.reviewStatus.charAt(0) + latest.reviewStatus.slice(1).toLowerCase()}
                          </span>
                        </div>
                      ) : (
                        <span className="text-caption-1-regular text-text-secondary">No observation yet</span>
                      )}
                    </SimpleCell>
                    <SimpleCell>
                      {pct !== null ? (
                        <div className="min-w-28">
                          <ProgressBar label={`${ind.name} towards target`} value={pct} showValue />
                        </div>
                      ) : (
                        '—'
                      )}
                    </SimpleCell>
                  </SimpleRow>
                );
              })}
            </SimpleTable>
            </div>
          )}
        </SurfaceCard>
      ) : null}

      {tab === 'history' ? (
        <div className="grid min-w-0 grid-cols-1 items-start gap-4 lg:grid-cols-2">
          <SurfaceCard title="Status history" className="min-w-0">
            <StatusTimeline rows={history} />
          </SurfaceCard>
          <SurfaceCard
            title="Audit trail"
            className="min-w-0"
            action={
              can(actor.role, 'audit.view') ? (
                <Link href={`/admin/audit?target=${p.id}`} className="text-body-2-medium text-text-brand hover:underline">
                  Full audit log →
                </Link>
              ) : undefined
            }
          >
            {data.audits.length === 0 ? (
              <EmptyStateCard title="No audit events recorded" />
            ) : (
              <div className="flex flex-col divide-y divide-separator-border">
                {data.audits.map(({a, actorName}) => (
                  <div key={a.id} className="flex flex-col gap-0.5 py-2.5 first:pt-0 last:pb-0">
                    <span className="text-body-2-medium text-text-primary">{a.summary ?? a.action}</span>
                    <span className="text-caption-1-regular text-text-secondary">
                      {a.action} · {actorName ?? 'System'}
                      {a.actorRole ? ` (${a.actorRole.replaceAll('_', ' ').toLowerCase()})` : ''} · {formatDateTime(a.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </SurfaceCard>
        </div>
      ) : null}
    </div>
  );
}
