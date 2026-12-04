import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {Grid} from '@astryxdesign/core/Grid';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {Heading} from '@astryxdesign/core/Heading';
import {Card} from '@astryxdesign/core/Card';
import {Button} from '@astryxdesign/core/Button';
import {Banner} from '@astryxdesign/core/Banner';
import {Divider} from '@astryxdesign/core/Divider';
import {MetadataList, MetadataListItem} from '@astryxdesign/core/MetadataList';
import {Stepper, Step} from '@astryxdesign/core/Stepper';
import {ProgressBar} from '@/components/ui/progress';
import {List, ListItem} from '@astryxdesign/core/List';
import {Link} from '@astryxdesign/core/Link';
import {Badge} from '@astryxdesign/core/Badge';
import {getPublicProjectBySlug} from '@/server/services/public';
import {getActor} from '@/server/authz';
import {SECTOR_META, READINESS_LABEL, MILESTONE_LABEL, formatINR, formatINRCompact, formatNumber, formatDate, DEMO_LABEL} from '@/lib/format';
import {LIFECYCLE_STAGES, STATUS_META} from '@/server/workflow';
import {Band, SectorBadge, stageIndex} from '@/components/public/blocks';
import {ProjectStatusBadge, DemoTag, PageHeader} from '@/components/ui/common';
import {ShareButton} from '@/components/public/share-button';
import {DistrictMap} from '@/components/map/district-map';

export const dynamic = 'force-dynamic';

export async function generateMetadata({params}: {params: Promise<{slug: string}>}): Promise<Metadata> {
  const {slug} = await params;
  const data = await getPublicProjectBySlug(slug);
  return {title: data ? data.project.title : 'Project not found'};
}

const DOC_LABEL: Record<string, string> = {
  DPR: 'Detailed project report',
  TECHNICAL_ESTIMATE: 'Technical estimate',
  APPROVAL_ORDER: 'Approval order',
  MOU: 'Agreement / MoU',
  PROGRESS_EVIDENCE: 'Progress evidence',
  PHOTOGRAPH: 'Photograph',
  FINANCIAL_STATEMENT: 'Financial statement',
  REGISTRATION_CERTIFICATE: 'Registration certificate',
  IMPACT_REPORT: 'Impact report',
  OTHER: 'Document',
};

function Para({label, text}: {label: string; text: string | null}) {
  if (!text) return null;
  return (
    <VStack gap={1}>
      <Heading level={3}>{label}</Heading>
      <Text as="p" color="secondary" textWrap="pretty">
        {text}
      </Text>
    </VStack>
  );
}

export default async function ProjectDetailPage({params}: {params: Promise<{slug: string}>}) {
  const {slug} = await params;
  const [data, actor] = await Promise.all([getPublicProjectBySlug(slug), getActor()]);
  if (!data) notFound();
  const {project: p, department, block, milestones, history, documents, partners, indicators, isApproxLocation} = data;
  const stage = stageIndex(p.status);
  const stageDates = new Map<string, Date>();
  for (const h of history) {
    const st = STATUS_META[h.toStatus].stage;
    if (!stageDates.has(st)) stageDates.set(st, h.createdAt);
  }
  const msDone = milestones.filter((m) => m.status === 'COMPLETED').length;
  const msAvg = milestones.length ? Math.round(milestones.reduce((s, m) => s + m.progressPercent, 0) / milestones.length) : 0;
  const interestHref =
    actor?.role === 'IMPLEMENTING_AGENCY_USER'
      ? `/agency/discover?q=${encodeURIComponent(p.referenceNumber)}`
      : actor?.role === 'CORPORATE_USER'
        ? `/corporate/projects/${p.id}`
        : `/login?next=${encodeURIComponent(`/corporate/projects/${p.id}`)}`;
  const openForInterest = p.status === 'PUBLISHED' || p.status === 'INTEREST_RECEIVED' || p.status === 'PARTNERSHIP_IN_PROGRESS';

  return (
    <VStack gap={0}>
      <Band padding={6}>
        <PageHeader
          breadcrumbs={[
            {label: 'Home', href: '/'},
            {label: 'Projects', href: '/projects'},
            {label: `${block?.name ?? ''} block`, href: `/projects?block=${encodeURIComponent(block?.name ?? '')}`},
            {label: p.referenceNumber},
          ]}
          eyebrow={
            <HStack gap={1.5} wrap="wrap">
              <SectorBadge sector={p.sector} />
              <ProjectStatusBadge status={p.status} />
              <Badge variant="neutral" label={READINESS_LABEL[p.readinessStatus] ?? p.readinessStatus} />
              <DemoTag isDemo={p.isDemo} compact />
            </HStack>
          }
          title={p.title}
          description={`${p.referenceNumber} · ${department?.name ?? ''} · ${[p.village, p.panchayat, block?.name ? `${block.name} block` : null].filter(Boolean).join(', ')}`}
          actions={
            <>
              <ShareButton />
              {openForInterest ? <Button label="Express interest" variant="primary" href={interestHref} /> : null}
            </>
          }
        />
        {p.isDemo ? <Banner status="warning" title={DEMO_LABEL} description="Every figure on this page is illustrative and generated for demonstration." /> : null}

        <Card padding={5}>
          <VStack gap={2}>
            <Text weight="semibold">Lifecycle</Text>
            <Stepper activeStep={stage} label="Project lifecycle" density="compact" horizontalOptions={{minimumStepWidth: 110, collapsedVariant: 'withLabel'}}>
              {LIFECYCLE_STAGES.map((s, i) => (
                <Step key={s} step={i} label={s} description={stageDates.get(s) ? formatDate(stageDates.get(s)!) : undefined} status={i === stage && p.status === 'DELAYED' ? 'warning' : undefined} />
              ))}
            </Stepper>
          </VStack>
        </Card>

        <Grid columns={{minWidth: 340, repeat: 'fit'}} gap={6} align="start">
          <VStack gap={5}>
            <Card padding={6}>
              <VStack gap={5}>
                <Para label="The need" text={p.needStatement} />
                <Para label="Objectives" text={p.objectives} />
                <Para label="Proposed intervention" text={p.proposedIntervention} />
                <Para label="Description" text={p.description} />
                <Para label="Expected outputs" text={p.expectedOutputs} />
                <Para label="Expected outcomes" text={p.expectedOutcomes} />
                <Para label="Operation & maintenance after handover" text={p.operationMaintenancePlan} />
                <Para label="Environmental considerations" text={p.environmentalConsiderations} />
                <Para label="Convergence with government schemes" text={p.schemeConvergence} />
              </VStack>
            </Card>

            {milestones.length > 0 ? (
              <Card padding={6}>
                <VStack gap={3}>
                  <HStack hAlign="between" vAlign="center" wrap="wrap">
                    <Heading level={2}>Implementation progress</Heading>
                    <Text type="supporting">
                      {msDone} of {milestones.length} milestones completed
                    </Text>
                  </HStack>
                  <ProgressBar label="Average milestone progress" value={msAvg} hasValueLabel variant={p.status === 'DELAYED' ? 'warning' : 'accent'} />
                  <List hasDividers>
                    {milestones.map((m) => (
                      <ListItem
                        key={m.id}
                        label={m.title}
                        description={`Due ${formatDate(m.dueDate)}${m.completedAt ? ` · completed ${formatDate(m.completedAt)}` : ''}`}
                        endContent={<Badge variant={MILESTONE_LABEL[m.status].tone} label={`${MILESTONE_LABEL[m.status].label} · ${m.progressPercent}%`} />}
                      />
                    ))}
                  </List>
                </VStack>
              </Card>
            ) : null}

            {indicators.length > 0 ? (
              <Card padding={6}>
                <VStack gap={3}>
                  <Heading level={2}>Results so far</Heading>
                  <Text type="supporting" as="p">
                    Reviewed observations only. Each indicator states its definition, method and source; results describe outputs, not proven causal impact.
                  </Text>
                  {indicators.map((i) => (
                    <VStack key={i.id} gap={1}>
                      <HStack hAlign="between" wrap="wrap" gap={2}>
                        <Text weight="semibold">{i.name}</Text>
                        <Text hasTabularNumbers>
                          {formatNumber(i.actual)} / {formatNumber(i.target)} {i.unit}
                        </Text>
                      </HStack>
                      <ProgressBar label={i.name} isLabelHidden value={Math.min(i.actual ?? 0, i.target ?? 0)} max={i.target || 1} variant="success" />
                      <Text type="supporting" size="xsm">
                        {i.definition} · Baseline {formatNumber(i.baseline)} · Period {formatDate(i.periodStart)}–{formatDate(i.periodEnd)} · Method: {i.methodology} · Source: {i.evidenceSource ?? i.source ?? '—'}
                      </Text>
                    </VStack>
                  ))}
                </VStack>
              </Card>
            ) : null}
          </VStack>

          <VStack gap={5}>
            <Card padding={5}>
              <VStack gap={3}>
                <Heading level={2}>Key facts</Heading>
                <MetadataList>
                  <MetadataListItem label="Sector">
                    {SECTOR_META[p.sector].label}
                    {p.subsector ? ` · ${p.subsector}` : ''}
                  </MetadataListItem>
                  <MetadataListItem label="Department">{department?.name ?? '—'}</MetadataListItem>
                  <MetadataListItem label="Location">
                    {[p.village, p.panchayat, block?.name ? `${block.name} block` : null, 'Ramgarh'].filter(Boolean).join(', ')}
                  </MetadataListItem>
                  <MetadataListItem label="Target beneficiaries">{formatNumber(p.targetBeneficiaries)}</MetadataListItem>
                  <MetadataListItem label="Who counts">{p.beneficiaryDefinition ?? '—'}</MetadataListItem>
                  <MetadataListItem label="Estimation method">{p.beneficiaryMethodology ?? '—'}</MetadataListItem>
                  <MetadataListItem label="Duration">{p.durationMonths ? `${p.durationMonths} months` : '—'}</MetadataListItem>
                  <MetadataListItem label="Start / expected completion">
                    {formatDate(p.startDate)} – {formatDate(p.expectedCompletionDate)}
                  </MetadataListItem>
                  <MetadataListItem label="Approval reference">{p.approvalReference ?? '—'}</MetadataListItem>
                  <MetadataListItem label="Published">{formatDate(p.publishedAt)}</MetadataListItem>
                </MetadataList>
              </VStack>
            </Card>

            <Card padding={5}>
              <VStack gap={3}>
                <Heading level={2}>Cost categories</Heading>
                <Text type="supporting" size="sm" as="p">
                  Shown separately — these are different things and are never added together.
                </Text>
                <MetadataList>
                  <MetadataListItem label="Estimated project cost">
                    {formatINR(p.estimatedBudget)} {p.estimateDate ? `(as of ${formatDate(p.estimateDate)})` : ''}
                  </MetadataListItem>
                  <MetadataListItem label="Approved project cost">{formatINR(p.approvedBudget)}</MetadataListItem>
                </MetadataList>
                <Text type="supporting" size="xsm" as="p">
                  CSR commitments and expenditure are reported per partnership and shown on the impact dashboard. The portal does not collect or transfer funds.
                </Text>
              </VStack>
            </Card>

            {partners.length > 0 ? (
              <Card padding={5}>
                <VStack gap={2}>
                  <Heading level={2}>Partners</Heading>
                  <List>
                    {partners.map((x) => (
                      <ListItem key={`${x.id}-${x.name}`} label={x.name} description={`${x.partyRole === 'CSR_FUNDER' ? 'CSR partner' : 'Implementing agency'} · since ${formatDate(x.effectiveDate)}`} />
                    ))}
                  </List>
                </VStack>
              </Card>
            ) : null}

            <Card padding={5}>
              <VStack gap={2}>
                <Heading level={2}>Documents</Heading>
                {documents.length === 0 ? (
                  <Text type="supporting" as="p">
                    No public documents yet. Verified partners can request the DPR and technical estimates through the District CSR Cell.
                  </Text>
                ) : (
                  <List hasDividers>
                    {documents.map((d) => (
                      <ListItem key={d.id} label={d.title} description={`${DOC_LABEL[d.documentType] ?? d.documentType} · v${d.version} · ${Math.max(1, Math.round(d.sizeBytes / 1024))} KB`} href={`/api/documents/${d.id}`} />
                    ))}
                  </List>
                )}
              </VStack>
            </Card>

            {p.latitude != null && p.longitude != null ? (
              <VStack gap={2}>
                <Heading level={2}>Location</Heading>
                {isApproxLocation ? <Text type="supporting" size="sm">Shown at block level to protect a sensitive site.</Text> : null}
                <DistrictMap
                  height={280}
                  points={[
                    {
                      id: p.id,
                      title: p.title,
                      href: `/projects/${p.slug}`,
                      lat: p.latitude,
                      lng: p.longitude,
                      sector: p.sector,
                      status: p.status,
                      block: block?.name ?? '',
                      approx: isApproxLocation,
                      sectorLabel: SECTOR_META[p.sector].label,
                      statusLabel: STATUS_META[p.status].label,
                    },
                  ]}
                />
              </VStack>
            ) : null}

            {openForInterest ? (
              <Card padding={5} variant="teal">
                <VStack gap={2}>
                  <Heading level={2}>Interested in supporting this project?</Heading>
                  <Text as="p" color="secondary">
                    Registered companies and implementing agencies can express interest. An expression of interest is not a commitment; your organization
                    remains responsible for its own CSR approvals.
                  </Text>
                  <HStack gap={2} wrap="wrap">
                    <Button label="Express interest" variant="primary" href={interestHref} />
                    {!actor ? <Button label="Register your organization" href="/register" /> : null}
                  </HStack>
                  <Divider />
                  <Link href={`/projects?block=${encodeURIComponent(block?.name ?? '')}&sector=${p.sector}`}>
                    More {SECTOR_META[p.sector].label.toLowerCase()} projects in {block?.name} block →
                  </Link>
                  <Text type="supporting" size="xsm">
                    Estimated cost {formatINRCompact(p.estimatedBudget)}
                  </Text>
                </VStack>
              </Card>
            ) : null}
          </VStack>
        </Grid>
      </Band>
    </VStack>
  );
}
