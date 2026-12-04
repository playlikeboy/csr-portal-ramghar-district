import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Card} from '@astryxdesign/core/Card';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Badge} from '@astryxdesign/core/Badge';
import {Banner} from '@astryxdesign/core/Banner';
import {Link} from '@astryxdesign/core/Link';
import {Button} from '@astryxdesign/core/Button';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {ProgressBar} from '@/components/ui/progress';
import {MetadataList, MetadataListItem} from '@astryxdesign/core/MetadataList';
import {List, ListItem} from '@astryxdesign/core/List';
import {Table, TableHeader, TableBody, TableRow, TableCell, TableHeaderCell} from '@astryxdesign/core/Table';
import {requirePageActor} from '@/server/authz';
import {can} from '@/server/rbac';
import {listProjectDocuments} from '@/server/services/documents';
import {FINANCIAL_CATEGORIES, formatDate, formatDateTime, formatINR, formatINRCompact, formatNumber, INTEREST_LABEL, MILESTONE_LABEL, READINESS_LABEL, SECTOR_META} from '@/lib/format';
import {DemoTag, PageHeader, ProjectStatusBadge} from '@/components/ui/common';
import {ViewTabs} from '@/components/admin/view-tabs';
import {TransitionPanel} from '@/components/workflow/transition-panel';
import {AssignReviewerForm, DepartmentReviewForm, InternalCommentForm} from '@/components/workflow/review-forms';
import {LifecycleStepper, ReviewThread, StatusTimeline} from '@/components/workflow/history';
import {getDepartmentReviewers, getReviewThread, getStatusHistory, getTransitionOptions} from '@/components/workflow/options';
import {DocumentList} from '@/components/documents/document-list';
import {DocumentUploader} from '@/components/documents/document-uploader';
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

const TONE_BADGE = {neutral: 'neutral', info: 'info', success: 'success', warning: 'warning', error: 'error'} as const;
const SUBMISSION_BADGE: Record<string, 'info' | 'success' | 'warning' | 'error'> = {SUBMITTED: 'info', ACCEPTED: 'success', VERIFIED: 'success', RETURNED: 'warning', FLAGGED: 'error'};

function Field({label, value}: {label: string; value: string | null | undefined}) {
  return (
    <MetadataListItem label={label}>
      <Text>{value && value.trim() ? value : '—'}</Text>
    </MetadataListItem>
  );
}

function LongText({title, value}: {title: string; value: string | null | undefined}) {
  if (!value) return null;
  return (
    <VStack gap={1}>
      <Text weight="semibold" size="sm">
        {title}
      </Text>
      <Text>{value}</Text>
    </VStack>
  );
}

export default async function AdminProjectDetail({params, searchParams}: {params: Promise<{id: string}>; searchParams: Promise<{tab?: string}>}) {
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
  const sumF = (k: 'csrCommitment' | 'fundsReleased' | 'expenditureReported' | 'expenditureVerified' | 'otherSchemeFunding') => fin.reduce((a, r) => a + Number(r.f[k] ?? 0), 0);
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
  const msDone = data.milestones.length ? Math.round(data.milestones.reduce((a, m) => a + m.progressPercent, 0) / data.milestones.length) : null;

  return (
    <VStack gap={5} padding={6}>
      <PageHeader
        eyebrow={
          <HStack gap={2} vAlign="center">
            <Text type="supporting" size="sm" hasTabularNumbers>
              {p.referenceNumber}
            </Text>
            <ProjectStatusBadge status={p.status} />
            <Badge variant={SECTOR_META[p.sector].color} label={SECTOR_META[p.sector].label} />
            {p.isDemo ? <DemoTag compact /> : null}
          </HStack>
        }
        title={p.title}
        description={`${data.departmentName} · ${data.blockName} block${p.panchayat ? ` · ${p.panchayat}` : ''}${p.village ? ` · ${p.village}` : ''}`}
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Projects', href: '/admin/projects'}, {label: p.referenceNumber}]}
        actions={
          ['PUBLISHED', 'INTEREST_RECEIVED', 'PARTNERSHIP_IN_PROGRESS', 'PARTNERSHIP_FORMALIZED', 'IMPLEMENTATION', 'DELAYED', 'COMPLETED', 'CLOSED'].includes(p.status) ? (
            <Button label="View public page" href={`/projects/${p.slug}`} variant="secondary" />
          ) : undefined
        }
      />
      <Card variant="muted">
        <LifecycleStepper status={p.status} />
      </Card>
      <ViewTabs
        current={tab}
        views={TABS.map((t) => ({value: t.value, label: t.label, href: `/admin/projects/${p.id}${t.value === 'overview' ? '' : `?tab=${t.value}`}`, count: counts[t.value]}))}
      />

      {tab === 'overview' ? (
        <Grid columns={{minWidth: 360, repeat: 'fit'}} gap={4}>
          <Card>
            <VStack gap={4}>
              <Heading level={2}>The need</Heading>
              <LongText title="Need statement" value={p.needStatement} />
              <LongText title="Objectives" value={p.objectives} />
              <LongText title="Proposed intervention" value={p.proposedIntervention} />
              <LongText title="Description" value={p.description} />
              <LongText title="Expected outputs" value={p.expectedOutputs} />
              <LongText title="Expected outcomes" value={p.expectedOutcomes} />
              <LongText title="Operation & maintenance plan" value={p.operationMaintenancePlan} />
              <LongText title="Environmental considerations" value={p.environmentalConsiderations} />
              <LongText title="Scheme convergence" value={p.schemeConvergence} />
            </VStack>
          </Card>
          <VStack gap={4}>
            <Card>
              <VStack gap={3}>
                <Heading level={2}>Key facts</Heading>
                <MetadataList>
                  <Field label="Reference" value={p.referenceNumber} />
                  <Field label="Sector" value={`${SECTOR_META[p.sector].label}${p.subsector ? ` · ${p.subsector}` : ''}`} />
                  <Field label="Department" value={data.departmentName} />
                  <Field label="Readiness" value={READINESS_LABEL[p.readinessStatus] ?? p.readinessStatus} />
                  <Field label="Location" value={[p.village, p.panchayat, `${data.blockName} block`, p.district].filter(Boolean).join(', ')} />
                  <Field label="Location note" value={p.locationDescription} />
                  <Field label="Coordinates" value={p.latitude !== null && p.longitude !== null ? `${p.latitude.toFixed(4)}, ${p.longitude.toFixed(4)}${p.isLocationSensitive ? ' (sensitive — not shown publicly)' : ''}` : 'Not recorded'} />
                  <Field label="Target beneficiaries" value={`${formatNumber(p.targetBeneficiaries)}${p.beneficiaryDefinition ? ` — ${p.beneficiaryDefinition}` : ''}`} />
                  <Field label="Beneficiary method" value={p.beneficiaryMethodology} />
                  <Field label="Estimated cost" value={`${formatINR(p.estimatedBudget)}${p.estimateDate ? ` (estimate of ${formatDate(p.estimateDate)})` : ''}`} />
                  <Field label="Approved cost" value={p.approvedBudget !== null ? formatINR(p.approvedBudget) : 'Not yet approved'} />
                  <Field label="Duration" value={p.durationMonths ? `${p.durationMonths} months` : null} />
                  <Field label="Start / completion" value={`${formatDate(p.startDate)} → ${formatDate(p.expectedCompletionDate)}`} />
                </MetadataList>
              </VStack>
            </Card>
            <Card>
              <VStack gap={3}>
                <Heading level={2}>People & decisions</Heading>
                <MetadataList>
                  <Field label="Department owner" value={data.ownerName} />
                  <Field label="Assigned reviewer" value={data.reviewerName ?? 'Unassigned'} />
                  <Field label="Decision reference" value={p.approvalReference} />
                  <Field label="Decided by" value={data.approverName ? `${data.approverName}${p.approvedAt ? `, ${formatDate(p.approvedAt)}` : ''}` : null} />
                  <Field label="Published" value={p.publishedAt ? formatDateTime(p.publishedAt) : 'Not published'} />
                  <Field label="Created" value={formatDateTime(p.createdAt)} />
                  <Field label="Last updated" value={formatDateTime(p.updatedAt)} />
                </MetadataList>
              </VStack>
            </Card>
          </VStack>
        </Grid>
      ) : null}

      {tab === 'review' ? (
        <Grid columns={{minWidth: 380, repeat: 'fit'}} gap={4}>
          <VStack gap={4}>
            <Card>
              <VStack gap={3}>
                <Heading level={2}>Next step</Heading>
                <Text type="supporting" size="sm">
                  Only the moves your role may make from “{p.status.replaceAll('_', ' ').toLowerCase()}” are offered. Greyed-out moves explain what is missing.
                </Text>
                <TransitionPanel projectId={p.id} transitions={transitions} emptyText="No workflow action is available to your role at this stage." />
              </VStack>
            </Card>
            {can(actor.role, 'project.assign_reviewer') ? (
              <Card>
                <VStack gap={3}>
                  <Heading level={3}>Department reviewer</Heading>
                  {reviewers.length === 0 ? (
                    <Banner status="warning" title="This department has no active reviewer account" description="Ask the administrator to create a Department reviewer user for this department." />
                  ) : (
                    <AssignReviewerForm projectId={p.id} reviewers={reviewers.map((r) => ({id: r.id, name: r.name}))} currentReviewerId={p.reviewerUserId} />
                  )}
                </VStack>
              </Card>
            ) : null}
            {can(actor.role, 'project.review_department') && (actor.role !== 'DEPARTMENT_REVIEWER' || actor.departmentId === p.departmentId) ? (
              <Card>
                <VStack gap={3}>
                  <Heading level={3}>Department verification</Heading>
                  <DepartmentReviewForm projectId={p.id} />
                </VStack>
              </Card>
            ) : null}
            {can(actor.role, 'project.comment_internal') ? (
              <Card>
                <VStack gap={3}>
                  <Heading level={3}>Internal note</Heading>
                  <Text type="supporting" size="sm">
                    Visible to district officials and department reviewers only. Never shown to partners or the public.
                  </Text>
                  <InternalCommentForm projectId={p.id} />
                </VStack>
              </Card>
            ) : null}
          </VStack>
          <VStack gap={4}>
            <Card>
              <VStack gap={3}>
                <Heading level={2}>Review comments</Heading>
                <ReviewThread rows={thread} />
              </VStack>
            </Card>
            <Card>
              <VStack gap={3}>
                <Heading level={2}>Status timeline</Heading>
                <StatusTimeline rows={history} />
              </VStack>
            </Card>
          </VStack>
        </Grid>
      ) : null}

      {tab === 'documents' ? (
        <VStack gap={4}>
          <Card padding={0}>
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
          </Card>
          <Card>
            <VStack gap={3}>
              <Heading level={2}>Upload a document</Heading>
              <DocumentUploader projectId={p.id} supersedes={documents.map((d) => ({id: d.id, title: `${d.title} (v${d.version})`}))} />
            </VStack>
          </Card>
        </VStack>
      ) : null}

      {tab === 'milestones' ? (
        <VStack gap={4}>
          <Card>
            <VStack gap={3}>
              <HStack gap={2} hAlign="between" vAlign="center" wrap="wrap">
                <Heading level={2}>Milestones</Heading>
                <Link href={`/admin/monitoring?project=${p.id}`}>Review progress in Monitoring →</Link>
              </HStack>
              {msDone !== null ? <ProgressBar label="Average milestone progress" value={msDone} hasValueLabel /> : null}
              {data.milestones.length === 0 ? (
                <EmptyState isCompact title="No milestones yet" description="Milestones are agreed when a partnership is formalised." />
              ) : (
                <Table density="compact">
                  <TableHeader>
                    <TableRow>
                      <TableHeaderCell>Milestone</TableHeaderCell>
                      <TableHeaderCell>Due</TableHeaderCell>
                      <TableHeaderCell>Status</TableHeaderCell>
                      <TableHeaderCell>Progress</TableHeaderCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.milestones.map((m) => {
                      const overdue = m.status !== 'COMPLETED' && m.dueDate && m.dueDate < new Date().toISOString().slice(0, 10);
                      return (
                        <TableRow key={m.id}>
                          <TableCell>
                            <VStack gap={0.5}>
                              <Text weight="semibold">{m.title}</Text>
                              {m.deliverable ? (
                                <Text type="supporting" size="sm">
                                  {m.deliverable}
                                </Text>
                              ) : null}
                            </VStack>
                          </TableCell>
                          <TableCell>
                            <HStack gap={1} vAlign="center">
                              <Text>{formatDate(m.dueDate)}</Text>
                              {overdue ? <Badge variant="error" label="Overdue" /> : null}
                            </HStack>
                          </TableCell>
                          <TableCell>
                            <Badge variant={TONE_BADGE[MILESTONE_LABEL[m.status].tone]} label={MILESTONE_LABEL[m.status].label} />
                          </TableCell>
                          <TableCell>
                            <ProgressBar label={`${m.title} progress`} isLabelHidden value={m.progressPercent} hasValueLabel />
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </VStack>
          </Card>
          <Card>
            <VStack gap={3}>
              <Heading level={2}>Progress reports</Heading>
              {data.updates.length === 0 ? (
                <EmptyState isCompact title="No progress reports submitted" />
              ) : (
                <List hasDividers>
                  {data.updates.map(({u, submitterName, orgName}) => (
                    <ListItem
                      key={u.id}
                      label={`${formatDate(u.periodStart)} – ${formatDate(u.periodEnd)}${u.milestoneProgressPercent !== null ? ` · ${u.milestoneProgressPercent}%` : ''}${u.physicalProgressValue !== null ? ` · ${u.physicalProgressValue} ${u.physicalProgressUnit ?? ''}` : ''}`}
                      description={`${u.narrative}${orgName || submitterName ? ` — ${[orgName, submitterName].filter(Boolean).join(', ')}` : ''}${u.reviewComment ? ` · District: ${u.reviewComment}` : ''}`}
                      endContent={
                        <HStack gap={1}>
                          {u.isDemo ? <Badge variant="orange" label="Demo" /> : null}
                          <Badge variant={SUBMISSION_BADGE[u.status] ?? 'neutral'} label={u.status.charAt(0) + u.status.slice(1).toLowerCase()} />
                        </HStack>
                      }
                    />
                  ))}
                </List>
              )}
            </VStack>
          </Card>
        </VStack>
      ) : null}

      {tab === 'partners' ? (
        <Grid columns={{minWidth: 380, repeat: 'fit'}} gap={4}>
          <Card>
            <VStack gap={3}>
              <HStack gap={2} hAlign="between" vAlign="center">
                <Heading level={2}>Partner interest</Heading>
                <Link href="/admin/partner-interests">All enquiries →</Link>
              </HStack>
              <Text type="supporting" size="sm">
                An expression of interest is an enquiry, not a commitment of funds.
              </Text>
              {data.interests.length === 0 ? (
                <EmptyState isCompact title="No interest received yet" />
              ) : (
                <List hasDividers>
                  {data.interests.map(({i, orgName, legalName, contactName}) => (
                    <ListItem
                      key={i.id}
                      label={orgName ?? legalName}
                      description={[i.interestScope, i.proposedSupport, i.indicativeAmount ? `Indicative ${formatINRCompact(i.indicativeAmount)} (not a commitment)` : null, contactName ? `Contact: ${contactName}` : null, i.nextAction ? `Next: ${i.nextAction}${i.nextActionDue ? ` by ${formatDate(i.nextActionDue)}` : ''}` : null]
                        .filter(Boolean)
                        .join(' · ')}
                      endContent={
                        <HStack gap={1}>
                          {i.isDemo ? <Badge variant="orange" label="Demo" /> : null}
                          <Badge variant={i.status === 'CONVERTED' ? 'success' : i.status === 'CLOSED' ? 'neutral' : 'info'} label={INTEREST_LABEL[i.status] ?? i.status} />
                        </HStack>
                      }
                    />
                  ))}
                </List>
              )}
            </VStack>
          </Card>
          <Card>
            <VStack gap={3}>
              <HStack gap={2} hAlign="between" vAlign="center">
                <Heading level={2}>Partnerships</Heading>
                <Link href="/admin/partnerships">All partnerships →</Link>
              </HStack>
              {data.partnerships.length === 0 ? (
                <EmptyState isCompact title="No partnership recorded" />
              ) : (
                <VStack gap={3}>
                  {data.partnerships.map((ps) => (
                    <Card key={ps.id} variant="muted">
                      <VStack gap={2}>
                        <HStack gap={2} hAlign="between" vAlign="center">
                          <Text weight="semibold">{ps.agreementReference ?? 'Agreement reference pending'}</Text>
                          <HStack gap={1}>
                            {ps.isDemo ? <Badge variant="orange" label="Demo" /> : null}
                            <Badge variant={ps.status === 'ACTIVE' ? 'success' : ps.status === 'TERMINATED' ? 'error' : 'neutral'} label={ps.status.charAt(0) + ps.status.slice(1).toLowerCase()} />
                          </HStack>
                        </HStack>
                        <MetadataList>
                          <Field label="Parties" value={ps.parties.map((x) => `${x.orgName ?? x.legalName} (${x.partyRole === 'CSR_FUNDER' ? 'CSR funder' : 'Implementing agency'})`).join('; ')} />
                          <Field label="Effective" value={`${formatDate(ps.effectiveDate)} → ${formatDate(ps.endDate)}`} />
                          <Field label="Responsibilities" value={ps.responsibilities} />
                          <Field label="Reporting" value={ps.reportingSchedule} />
                        </MetadataList>
                      </VStack>
                    </Card>
                  ))}
                </VStack>
              )}
            </VStack>
          </Card>
        </Grid>
      ) : null}

      {tab === 'financials' ? (
        <VStack gap={4}>
          <Banner status="info" title="Each figure is a separate category and is never added to another" description="The portal records amounts as reported or verified. It does not receive, hold or transfer any money." />
          <Grid columns={{minWidth: 170, repeat: 'fill'}} gap={3}>
            {FINANCIAL_CATEGORIES.map((c) => (
              <Card key={c.key}>
                <VStack gap={1}>
                  <Text type="supporting" size="sm">
                    {c.label}
                  </Text>
                  <Text size="xl" weight="semibold" hasTabularNumbers>
                    {moneyValue[c.key] === null ? '—' : formatINRCompact(moneyValue[c.key])}
                  </Text>
                  <Text type="supporting" size="xsm">
                    {c.help}
                  </Text>
                </VStack>
              </Card>
            ))}
          </Grid>
          <Card padding={0}>
            {fin.length === 0 ? (
              <EmptyState isCompact title="No financial reports yet" description="Implementing partners submit periodic reports from their workspace." />
            ) : (
              <Table density="compact">
                <TableHeader>
                  <TableRow>
                    <TableHeaderCell>Period</TableHeaderCell>
                    <TableHeaderCell>Reported by</TableHeaderCell>
                    <TableHeaderCell>CSR commitment</TableHeaderCell>
                    <TableHeaderCell>Released</TableHeaderCell>
                    <TableHeaderCell>Exp. reported</TableHeaderCell>
                    <TableHeaderCell>Exp. verified</TableHeaderCell>
                    <TableHeaderCell>Other scheme</TableHeaderCell>
                    <TableHeaderCell>Status</TableHeaderCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {fin.map(({f, orgName}) => (
                    <TableRow key={f.id}>
                      <TableCell>
                        {formatDate(f.periodStart)} – {formatDate(f.periodEnd)}
                      </TableCell>
                      <TableCell>{orgName ?? '—'}</TableCell>
                      <TableCell>{formatINRCompact(f.csrCommitment)}</TableCell>
                      <TableCell>{formatINRCompact(f.fundsReleased)}</TableCell>
                      <TableCell>{formatINRCompact(f.expenditureReported)}</TableCell>
                      <TableCell>{formatINRCompact(f.expenditureVerified)}</TableCell>
                      <TableCell>{f.otherSchemeFunding ? `${formatINRCompact(f.otherSchemeFunding)}${f.otherSchemeName ? ` (${f.otherSchemeName})` : ''}` : '—'}</TableCell>
                      <TableCell>
                        <HStack gap={1}>
                          {f.isDemo ? <Badge variant="orange" label="Demo" /> : null}
                          <Badge variant={SUBMISSION_BADGE[f.status] ?? 'neutral'} label={f.status.charAt(0) + f.status.slice(1).toLowerCase()} />
                        </HStack>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </Card>
        </VStack>
      ) : null}

      {tab === 'impact' ? (
        <Card>
          <VStack gap={3}>
            <Heading level={2}>Impact indicators</Heading>
            {data.indicators.length === 0 ? (
              <EmptyState isCompact title="No impact indicators defined" description="Indicators with baseline and target are agreed during partnership formalisation." />
            ) : (
              <Table density="compact">
                <TableHeader>
                  <TableRow>
                    <TableHeaderCell>Indicator</TableHeaderCell>
                    <TableHeaderCell>Baseline</TableHeaderCell>
                    <TableHeaderCell>Target</TableHeaderCell>
                    <TableHeaderCell>Latest actual</TableHeaderCell>
                    <TableHeaderCell>Towards target</TableHeaderCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.indicators.map((ind) => {
                    const latest = ind.observations[0];
                    const base = Number(ind.baseline ?? 0);
                    const target = Number(ind.target ?? 0);
                    const actual = latest ? Number(latest.actualValue) : null;
                    const pct = actual !== null && target !== base ? Math.max(0, Math.min(100, Math.round(((actual - base) / (target - base)) * 100))) : null;
                    return (
                      <TableRow key={ind.id}>
                        <TableCell>
                          <VStack gap={0.5}>
                            <Text weight="semibold">{ind.name}</Text>
                            <Text type="supporting" size="sm">
                              {[ind.definition, ind.unit ? `Unit: ${ind.unit}` : null, ind.frequency ? `Measured ${ind.frequency.toLowerCase()}` : null].filter(Boolean).join(' · ')}
                            </Text>
                          </VStack>
                        </TableCell>
                        <TableCell>{ind.baseline ?? '—'}</TableCell>
                        <TableCell>{ind.target ?? '—'}</TableCell>
                        <TableCell>
                          {latest ? (
                            <VStack gap={0.5}>
                              <Text>{latest.actualValue}</Text>
                              <Text type="supporting" size="sm">
                                {formatDate(latest.periodEnd)} · {latest.reviewStatus.charAt(0) + latest.reviewStatus.slice(1).toLowerCase()}
                                {latest.isDemo ? ' · demo' : ''}
                              </Text>
                            </VStack>
                          ) : (
                            <Text type="supporting">No observation yet</Text>
                          )}
                        </TableCell>
                        <TableCell>{pct !== null ? <ProgressBar label={`${ind.name} towards target`} isLabelHidden value={pct} hasValueLabel /> : '—'}</TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </VStack>
        </Card>
      ) : null}

      {tab === 'history' ? (
        <Grid columns={{minWidth: 380, repeat: 'fit'}} gap={4}>
          <Card>
            <VStack gap={3}>
              <Heading level={2}>Status history</Heading>
              <StatusTimeline rows={history} />
            </VStack>
          </Card>
          <Card>
            <VStack gap={3}>
              <HStack gap={2} hAlign="between" vAlign="center">
                <Heading level={2}>Audit trail</Heading>
                {can(actor.role, 'audit.view') ? <Link href={`/admin/audit?target=${p.id}`}>Full audit log →</Link> : null}
              </HStack>
              {data.audits.length === 0 ? (
                <EmptyState isCompact title="No audit events recorded" />
              ) : (
                <List hasDividers density="compact">
                  {data.audits.map(({a, actorName}) => (
                    <ListItem key={a.id} label={a.summary ?? a.action} description={`${a.action} · ${actorName ?? 'System'}${a.actorRole ? ` (${a.actorRole.replaceAll('_', ' ').toLowerCase()})` : ''} · ${formatDateTime(a.createdAt)}`} />
                  ))}
                </List>
              )}
            </VStack>
          </Card>
        </Grid>
      ) : null}
    </VStack>
  );
}
