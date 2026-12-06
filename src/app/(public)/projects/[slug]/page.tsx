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
import {READINESS_LABEL, MILESTONE_LABEL, formatINR, formatINRCompact, formatNumber, formatDate, DEMO_LABEL} from '@/lib/format';
import {LIFECYCLE_STAGES, STATUS_META} from '@/server/workflow';
import {Band, SectorBadge, stageIndex} from '@/components/public/blocks';
import {ProjectStatusBadge, DemoTag, PageHeader} from '@/components/ui/common';
import {ShareButton} from '@/components/public/share-button';
import {DistrictMap} from '@/components/map/district-map';
import {fmt, getLocale, getLocaleOverride, getT} from '@/lib/i18n/server';
import {JsonLd} from '@/components/seo/json-ld';
import {breadcrumbJsonLd, buildPageMetadata, clip, projectPageJsonLd} from '@/lib/seo';

export const dynamic = 'force-dynamic';

/** One-line search description built from the project's own data. */
function projectDescription(t: Awaited<ReturnType<typeof getT>>, data: NonNullable<Awaited<ReturnType<typeof getPublicProjectBySlug>>>): string {
  const p = data.project;
  const place = [p.village, data.block?.name ? fmt(t.tax.blockSuffix, {name: data.block.name}) : null].filter(Boolean).join(', ');
  const text = fmt(t.seo.project.description, {
    title: p.title,
    sector: t.tax.sectors[p.sector].label,
    place: place || 'Ramgarh',
    cost: formatINRCompact(Number(p.estimatedBudget)),
    stage: t.tax.status[p.status],
  });
  return clip(text + (p.isDemo ? t.seo.project.demoSuffix : ''), 200);
}

export async function generateMetadata({params}: {params: Promise<{slug: string}>}): Promise<Metadata> {
  const {slug} = await params;
  const [data, t, locale, override] = await Promise.all([getPublicProjectBySlug(slug), getT(), getLocale(), getLocaleOverride()]);
  if (!data) return {title: t.explore.detail.notFound};
  return buildPageMetadata({
    path: `/projects/${data.project.slug}`,
    title: data.project.title,
    description: projectDescription(t, data),
    locale,
    isLangFromQuery: override !== null,
    ogType: 'article',
  });
}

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
  const [data, actor, t, locale] = await Promise.all([getPublicProjectBySlug(slug), getActor(), getT(), getLocale()]);
  if (!data) notFound();
  const d = t.explore.detail;
  const tx = t.tax;
  const blockLabel = (name: string) => fmt(tx.blockSuffix, {name});
  const stageLabel = (s: string) => (tx.stages as Record<string, string>)[s] ?? s;
  const sectorName = tx.sectors[data.project.sector].label;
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
      <JsonLd
        data={[
          projectPageJsonLd({
            slug: p.slug,
            title: p.title,
            description: projectDescription(t, data),
            inLanguage: locale === 'hi' ? 'hi-IN' : 'en-IN',
            dateModified: p.updatedAt,
            datePublished: p.publishedAt,
            village: p.village,
            blockName: block?.name,
            lat: isApproxLocation ? null : p.latitude,
            lng: isApproxLocation ? null : p.longitude,
            sector: sectorName,
          }),
          breadcrumbJsonLd([{name: t.common.home, path: '/'}, {name: t.explore.projects.crumb, path: '/projects'}, {name: p.title}]),
        ]}
      />
      <Band padding={6}>
        <PageHeader
          breadcrumbs={[
            {label: t.common.home, href: '/'},
            {label: t.explore.projects.crumb, href: '/projects'},
            {label: blockLabel(block?.name ?? ''), href: `/projects?block=${encodeURIComponent(block?.name ?? '')}`},
            {label: p.referenceNumber},
          ]}
          eyebrow={
            <HStack gap={1.5} wrap="wrap">
              <SectorBadge sector={p.sector} t={t} />
              <ProjectStatusBadge status={p.status} label={tx.status[p.status]} />
              <Badge variant="neutral" label={(tx.readiness as Record<string, string>)[p.readinessStatus] ?? READINESS_LABEL[p.readinessStatus] ?? p.readinessStatus} />
              <DemoTag isDemo={p.isDemo} compact />
            </HStack>
          }
          title={p.title}
          description={`${p.referenceNumber} · ${department?.name ?? ''} · ${[p.village, p.panchayat, block?.name ? blockLabel(block.name) : null].filter(Boolean).join(', ')}`}
          actions={
            <>
              <ShareButton />
              {openForInterest ? <Button label={d.expressInterest} variant="primary" href={interestHref} /> : null}
            </>
          }
        />
        {p.isDemo ? <Banner status="warning" title={DEMO_LABEL} description={d.demoBanner} /> : null}
        <Text type="supporting" size="sm" as="p">
          {fmt(t.seo.projectUpdated, {date: formatDate(p.updatedAt)})}
        </Text>

        <Card padding={5}>
          <VStack gap={2}>
            <Text weight="semibold">{d.lifecycle}</Text>
            <Stepper activeStep={stage} label={d.lifecycle} density="compact" horizontalOptions={{minimumStepWidth: 110, collapsedVariant: 'withLabel'}}>
              {LIFECYCLE_STAGES.map((s, i) => (
                <Step key={s} step={i} label={stageLabel(s)} description={stageDates.get(s) ? formatDate(stageDates.get(s)!) : undefined} status={i === stage && p.status === 'DELAYED' ? 'warning' : undefined} />
              ))}
            </Stepper>
          </VStack>
        </Card>

        <Grid columns={{minWidth: 340, repeat: 'fit'}} gap={6} align="start">
          <VStack gap={5}>
            <Card padding={6}>
              <VStack gap={5}>
                <Para label={d.sections.need} text={p.needStatement} />
                <Para label={d.sections.objectives} text={p.objectives} />
                <Para label={d.sections.intervention} text={p.proposedIntervention} />
                <Para label={d.sections.description} text={p.description} />
                <Para label={d.sections.outputs} text={p.expectedOutputs} />
                <Para label={d.sections.outcomes} text={p.expectedOutcomes} />
                <Para label={d.sections.maintenance} text={p.operationMaintenancePlan} />
                <Para label={d.sections.environment} text={p.environmentalConsiderations} />
                <Para label={d.sections.convergence} text={p.schemeConvergence} />
              </VStack>
            </Card>

            {milestones.length > 0 ? (
              <Card padding={6}>
                <VStack gap={3}>
                  <HStack hAlign="between" vAlign="center" wrap="wrap">
                    <Heading level={2}>{d.progressTitle}</Heading>
                    <Text type="supporting">
                      {fmt(d.milestonesDone, {done: msDone, total: milestones.length})}
                    </Text>
                  </HStack>
                  <ProgressBar label={d.avgProgress} value={msAvg} hasValueLabel variant={p.status === 'DELAYED' ? 'warning' : 'accent'} />
                  <List hasDividers>
                    {milestones.map((m) => (
                      <ListItem
                        key={m.id}
                        label={m.title}
                        description={`${fmt(d.due, {date: formatDate(m.dueDate)})}${m.completedAt ? fmt(d.completedOn, {date: formatDate(m.completedAt)}) : ''}`}
                        endContent={<Badge variant={MILESTONE_LABEL[m.status].tone} label={`${(tx.milestone as Record<string, string>)[m.status] ?? MILESTONE_LABEL[m.status].label} · ${m.progressPercent}%`} />}
                      />
                    ))}
                  </List>
                </VStack>
              </Card>
            ) : null}

            {indicators.length > 0 ? (
              <Card padding={6}>
                <VStack gap={3}>
                  <Heading level={2}>{d.resultsTitle}</Heading>
                  <Text type="supporting" as="p">
                    {d.resultsText}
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
                        {fmt(d.indicatorLine, {
                          definition: i.definition ?? '',
                          baseline: formatNumber(i.baseline),
                          from: formatDate(i.periodStart),
                          to: formatDate(i.periodEnd),
                          method: i.methodology ?? '—',
                          source: i.evidenceSource ?? i.source ?? '—',
                        })}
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
                <Heading level={2}>{d.factsTitle}</Heading>
                <MetadataList>
                  <MetadataListItem label={d.facts.sector}>
                    {sectorName}
                    {p.subsector ? ` · ${p.subsector}` : ''}
                  </MetadataListItem>
                  <MetadataListItem label={d.facts.department}>{department?.name ?? '—'}</MetadataListItem>
                  <MetadataListItem label={d.facts.location}>
                    {[p.village, p.panchayat, block?.name ? blockLabel(block.name) : null, locale === 'hi' ? 'रामगढ़' : 'Ramgarh'].filter(Boolean).join(', ')}
                  </MetadataListItem>
                  <MetadataListItem label={d.facts.beneficiaries}>{formatNumber(p.targetBeneficiaries)}</MetadataListItem>
                  <MetadataListItem label={d.facts.whoCounts}>{p.beneficiaryDefinition ?? '—'}</MetadataListItem>
                  <MetadataListItem label={d.facts.method}>{p.beneficiaryMethodology ?? '—'}</MetadataListItem>
                  <MetadataListItem label={d.facts.duration}>{p.durationMonths ? fmt(d.facts.durationMonths, {n: p.durationMonths}) : '—'}</MetadataListItem>
                  <MetadataListItem label={d.facts.dates}>
                    {formatDate(p.startDate)} – {formatDate(p.expectedCompletionDate)}
                  </MetadataListItem>
                  <MetadataListItem label={d.facts.approvalRef}>{p.approvalReference ?? '—'}</MetadataListItem>
                  <MetadataListItem label={d.facts.published}>{formatDate(p.publishedAt)}</MetadataListItem>
                </MetadataList>
              </VStack>
            </Card>

            <Card padding={5}>
              <VStack gap={3}>
                <Heading level={2}>{d.costTitle}</Heading>
                <Text type="supporting" size="sm" as="p">
                  {d.costText}
                </Text>
                <MetadataList>
                  <MetadataListItem label={d.estimated}>
                    {formatINR(p.estimatedBudget)} {p.estimateDate ? fmt(d.asOf, {date: formatDate(p.estimateDate)}) : ''}
                  </MetadataListItem>
                  <MetadataListItem label={d.approved}>{formatINR(p.approvedBudget)}</MetadataListItem>
                </MetadataList>
                <Text type="supporting" size="xsm" as="p">
                  {d.costNote}
                </Text>
              </VStack>
            </Card>

            {partners.length > 0 ? (
              <Card padding={5}>
                <VStack gap={2}>
                  <Heading level={2}>{d.partnersTitle}</Heading>
                  <List>
                    {partners.map((x) => (
                      <ListItem key={`${x.id}-${x.name}`} label={x.name} description={`${x.partyRole === 'CSR_FUNDER' ? d.csrPartner : d.agency} · ${fmt(d.since, {date: formatDate(x.effectiveDate)})}`} />
                    ))}
                  </List>
                </VStack>
              </Card>
            ) : null}

            <Card padding={5}>
              <VStack gap={2}>
                <Heading level={2}>{d.documentsTitle}</Heading>
                {documents.length === 0 ? (
                  <Text type="supporting" as="p">
                    {d.noDocuments}
                  </Text>
                ) : (
                  <List hasDividers>
                    {documents.map((doc) => (
                      <ListItem key={doc.id} label={doc.title} description={`${(tx.documents as Record<string, string>)[doc.documentType] ?? doc.documentType} · v${doc.version} · ${Math.max(1, Math.round(doc.sizeBytes / 1024))} KB`} href={`/api/documents/${doc.id}`} />
                    ))}
                  </List>
                )}
              </VStack>
            </Card>

            {p.latitude != null && p.longitude != null ? (
              <VStack gap={2}>
                <Heading level={2}>{d.locationTitle}</Heading>
                {isApproxLocation ? <Text type="supporting" size="sm">{d.approxNote}</Text> : null}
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
                      sectorLabel: sectorName,
                      statusLabel: tx.status[p.status] ?? STATUS_META[p.status].label,
                    },
                  ]}
                />
              </VStack>
            ) : null}

            {openForInterest ? (
              <Card padding={5} variant="teal">
                <VStack gap={2}>
                  <Heading level={2}>{d.interestTitle}</Heading>
                  <Text as="p" color="secondary">
                    {d.interestText}
                  </Text>
                  <HStack gap={2} wrap="wrap">
                    <Button label={d.expressInterest} variant="primary" href={interestHref} />
                    {!actor ? <Button label={d.register} href="/register" /> : null}
                  </HStack>
                  <Divider />
                  <Link href={`/projects?block=${encodeURIComponent(block?.name ?? '')}&sector=${p.sector}`}>
                    {fmt(d.more, {sector: locale === 'hi' ? sectorName : sectorName.toLowerCase(), block: block?.name ?? ''})}
                  </Link>
                  <Text type="supporting" size="xsm">
                    {fmt(d.costLine, {cost: formatINRCompact(p.estimatedBudget)})}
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
