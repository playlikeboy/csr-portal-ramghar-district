import type {Metadata} from 'next';
import type {ReactNode} from 'react';
import {notFound} from 'next/navigation';
import {Grid} from '@astryxdesign/core/Grid';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {Button} from '@astryxdesign/core/Button';
import {Divider} from '@astryxdesign/core/Divider';
import {ProgressBar} from '@/components/ui/progress';
import {List, ListItem} from '@astryxdesign/core/List';
import {Link} from '@astryxdesign/core/Link';
import {Badge} from '@astryxdesign/core/Badge';
import {getPublicProjectBySlug} from '@/server/services/public';
import {getActor} from '@/server/authz';
import {READINESS_LABEL, MILESTONE_LABEL, formatINR, formatINRCompact, formatNumber, formatDate} from '@/lib/format';
import {STATUS_META} from '@/server/workflow';
import {Band, SectorBadge, stageIndex, LifecycleLine} from '@/components/public/blocks';
import {ProjectStatusBadge, PageHeader} from '@/components/ui/common';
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
  return clip(text, 200);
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

/** One prose block inside the record: a small operations label and the text. */
function RecordPara({label, text}: {label: string; text: string | null}) {
  if (!text) return null;
  return (
    <div>
      <h3>{label}</h3>
      <p>{text}</p>
    </div>
  );
}

function Fact({label, children}: {label: string; children: ReactNode}) {
  return (
    <div className="fact-row">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

export default async function ProjectDetailPage({params}: {params: Promise<{slug: string}>}) {
  const {slug} = await params;
  const [data, actor, t, locale] = await Promise.all([getPublicProjectBySlug(slug), getActor(), getT(), getLocale()]);
  if (!data) notFound();
  const d = t.explore.detail;
  const tx = t.tax;
  const blockLabel = (name: string) => fmt(tx.blockSuffix, {name});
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

        <section className="record-section">
          <LifecycleLine active={stage} dates={stageDates} t={t} ariaLabel={d.lifecycle} />
          <Text type="supporting" size="sm" as="p">
            {fmt(t.seo.projectUpdated, {date: formatDate(p.updatedAt)})}
          </Text>
        </section>

        <Grid columns={{minWidth: 340, repeat: 'fit'}} gap={6} align="start">
          <VStack gap={0}>
            <section className="record-section">
              <h2>{d.recordTitle}</h2>
              <div className="record-prose">
                <RecordPara label={d.sections.need} text={p.needStatement} />
                <RecordPara label={d.sections.objectives} text={p.objectives} />
                <RecordPara label={d.sections.intervention} text={p.proposedIntervention} />
                <RecordPara label={d.sections.description} text={p.description} />
                <RecordPara label={d.sections.outputs} text={p.expectedOutputs} />
                <RecordPara label={d.sections.outcomes} text={p.expectedOutcomes} />
                <RecordPara label={d.sections.maintenance} text={p.operationMaintenancePlan} />
                <RecordPara label={d.sections.environment} text={p.environmentalConsiderations} />
                <RecordPara label={d.sections.convergence} text={p.schemeConvergence} />
              </div>
            </section>

            {milestones.length > 0 ? (
              <section className="record-section">
                <VStack gap={3}>
                  <HStack hAlign="between" vAlign="center" wrap="wrap">
                    <h2>{d.progressTitle}</h2>
                    <Text type="supporting">{fmt(d.milestonesDone, {done: msDone, total: milestones.length})}</Text>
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
              </section>
            ) : null}

            {indicators.length > 0 ? (
              <section className="record-section">
                <h2>{d.resultsTitle}</h2>
                <p>{d.resultsText}</p>
                <VStack gap={4}>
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
              </section>
            ) : null}
          </VStack>

          <VStack gap={0}>
            <section className="record-section">
              <h2>{d.factsTitle}</h2>
              <dl className="fact-ledger">
                <Fact label={d.facts.sector}>
                  {sectorName}
                  {p.subsector ? ` · ${p.subsector}` : ''}
                </Fact>
                <Fact label={d.facts.department}>{department?.name ?? '—'}</Fact>
                <Fact label={d.facts.location}>
                  {[p.village, p.panchayat, block?.name ? blockLabel(block.name) : null, locale === 'hi' ? 'रामगढ़' : 'Ramgarh'].filter(Boolean).join(', ')}
                </Fact>
                <Fact label={d.facts.beneficiaries}>{formatNumber(p.targetBeneficiaries)}</Fact>
                <Fact label={d.facts.whoCounts}>{p.beneficiaryDefinition ?? '—'}</Fact>
                <Fact label={d.facts.method}>{p.beneficiaryMethodology ?? '—'}</Fact>
                <Fact label={d.facts.duration}>{p.durationMonths ? fmt(d.facts.durationMonths, {n: p.durationMonths}) : '—'}</Fact>
                <Fact label={d.facts.dates}>
                  {formatDate(p.startDate)} – {formatDate(p.expectedCompletionDate)}
                </Fact>
                <Fact label={d.facts.approvalRef}>{p.approvalReference ?? '—'}</Fact>
                <Fact label={d.facts.published}>{formatDate(p.publishedAt)}</Fact>
              </dl>
            </section>

            <section className="record-section">
              <h2>{d.costTitle}</h2>
              <p>{d.costText}</p>
              <dl className="fact-ledger">
                <Fact label={d.estimated}>
                  {formatINR(p.estimatedBudget)} {p.estimateDate ? fmt(d.asOf, {date: formatDate(p.estimateDate)}) : ''}
                </Fact>
                <Fact label={d.approved}>{formatINR(p.approvedBudget)}</Fact>
              </dl>
              <Text type="supporting" size="xsm" as="p">
                {d.costNote}
              </Text>
            </section>

            {partners.length > 0 ? (
              <section className="record-section">
                <h2>{d.partnersTitle}</h2>
                <List>
                  {partners.map((x) => (
                    <ListItem key={`${x.id}-${x.name}`} label={x.name} description={`${x.partyRole === 'CSR_FUNDER' ? d.csrPartner : d.agency} · ${fmt(d.since, {date: formatDate(x.effectiveDate)})}`} />
                  ))}
                </List>
              </section>
            ) : null}

            <section className="record-section">
              <h2>{d.documentsTitle}</h2>
              {documents.length === 0 ? (
                <p>{d.noDocuments}</p>
              ) : (
                <List hasDividers>
                  {documents.map((doc) => (
                    <ListItem key={doc.id} label={doc.title} description={`${(tx.documents as Record<string, string>)[doc.documentType] ?? doc.documentType} · v${doc.version} · ${Math.max(1, Math.round(doc.sizeBytes / 1024))} KB`} href={`/api/documents/${doc.id}`} />
                  ))}
                </List>
              )}
            </section>

            {p.latitude != null && p.longitude != null ? (
              <section className="record-section">
                <h2>{d.locationTitle}</h2>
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
              </section>
            ) : null}

            {openForInterest ? (
              <section className="interest-panel">
                <h2>{d.interestTitle}</h2>
                <p>{d.interestText}</p>
                <HStack gap={2} wrap="wrap">
                  <Button label={d.expressInterest} variant="secondary" href={interestHref} />
                  {!actor ? <Button label={d.register} href="/register" /> : null}
                </HStack>
                <Divider />
                <Link href={`/projects?block=${encodeURIComponent(block?.name ?? '')}&sector=${p.sector}`}>
                  {fmt(d.more, {sector: locale === 'hi' ? sectorName : sectorName.toLowerCase(), block: block?.name ?? ''})}
                </Link>
                <Text type="supporting" size="xsm">
                  {fmt(d.costLine, {cost: formatINRCompact(p.estimatedBudget)})}
                </Text>
              </section>
            ) : null}
          </VStack>
        </Grid>
      </Band>
    </VStack>
  );
}
