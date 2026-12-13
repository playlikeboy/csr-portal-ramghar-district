import type {Metadata} from 'next';
import type {ReactNode} from 'react';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {ButtonLink} from '@/components/base/buttons/button';
import {Chip, type ChipColor} from '@/components/base/badges/chip';
import {ProgressBar} from '@/components/ui/progress';
import {getPublicProjectBySlug} from '@/server/services/public';
import {getActor} from '@/server/authz';
import {READINESS_LABEL, MILESTONE_LABEL, formatINR, formatINRCompact, formatNumber, formatDate} from '@/lib/format';
import {STATUS_META} from '@/server/workflow';
import {Band, SectorBadge, stageIndex, LifecycleLine} from '@/components/public/blocks';
import {PageHeader, ProjectStatusBadge, SurfaceCard} from '@/components/ui/common';
import {ShareButton} from '@/components/public/share-button';
import {DistrictMap} from '@/components/map/district-map';
import {fmt, getLocale, getLocaleOverride, getT} from '@/lib/i18n/server';
import {JsonLd} from '@/components/seo/json-ld';
import {breadcrumbJsonLd, buildPageMetadata, clip, projectPageJsonLd} from '@/lib/seo';

export const dynamic = 'force-dynamic';

const MILESTONE_CHIP: Record<string, ChipColor> = {
  neutral: 'neutral',
  info: 'blue',
  warning: 'orange',
  success: 'lime',
  error: 'rose',
};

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

function RecordPara({label, text}: {label: string; text: string | null}) {
  if (!text) return null;
  return (
    <div className="flex flex-col gap-1">
      <h3 className="text-caption-1-semibold uppercase tracking-wide text-text-tertiary">{label}</h3>
      <p className="text-body-regular leading-relaxed text-text-secondary">{text}</p>
    </div>
  );
}

function Fact({label, children}: {label: string; children: ReactNode}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-separator-border py-2.5 last:border-b-0">
      <dt className="text-body-2-regular text-text-tertiary">{label}</dt>
      <dd className="text-end text-body-2-medium text-text-primary">{children}</dd>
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
    <Band>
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

      <PageHeader
        breadcrumbs={[
          {label: t.common.home, href: '/'},
          {label: t.explore.projects.crumb, href: '/projects'},
          {label: blockLabel(block?.name ?? ''), href: `/projects?block=${encodeURIComponent(block?.name ?? '')}`},
          {label: p.referenceNumber},
        ]}
        eyebrow={
          <div className="flex flex-wrap items-center gap-1.5 pb-1">
            <SectorBadge sector={p.sector} t={t} />
            <ProjectStatusBadge status={p.status} label={tx.status[p.status]} />
            <Chip variant="caption" color="neutral">
              {(tx.readiness as Record<string, string>)[p.readinessStatus] ?? READINESS_LABEL[p.readinessStatus] ?? p.readinessStatus}
            </Chip>
          </div>
        }
        title={p.title}
        description={`${p.referenceNumber} · ${department?.name ?? ''} · ${[p.village, p.panchayat, block?.name ? blockLabel(block.name) : null].filter(Boolean).join(', ')}`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <ShareButton />
            {openForInterest ? (
              <ButtonLink href={interestHref} variant="primary" size="small">
                {d.expressInterest}
              </ButtonLink>
            ) : null}
          </div>
        }
      />

      <div className="flex flex-col gap-2">
        <LifecycleLine active={stage} dates={stageDates} t={t} ariaLabel={d.lifecycle} />
        <p className="text-caption-1-regular text-text-tertiary">{fmt(t.seo.projectUpdated, {date: formatDate(p.updatedAt)})}</p>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div className="flex flex-col gap-6 lg:col-span-7">
          <SurfaceCard>
            <div className="flex flex-col gap-4">
              <h2 className="text-title-3-semibold text-text-primary">{d.recordTitle}</h2>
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
          </SurfaceCard>

          {milestones.length > 0 ? (
            <SurfaceCard>
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-title-3-semibold text-text-primary">{d.progressTitle}</h2>
                  <span className="text-body-2-regular text-text-secondary">{fmt(d.milestonesDone, {done: msDone, total: milestones.length})}</span>
                </div>
                <ProgressBar label={d.avgProgress} value={msAvg} hasValueLabel />
                <ul className="divide-y divide-separator-border">
                  {milestones.map((m) => (
                    <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                      <div className="flex flex-col">
                        <span className="text-body-medium text-text-primary">{m.title}</span>
                        <span className="text-caption-1-regular text-text-tertiary">
                          {fmt(d.due, {date: formatDate(m.dueDate)})}
                          {m.completedAt ? fmt(d.completedOn, {date: formatDate(m.completedAt)}) : ''}
                        </span>
                      </div>
                      <Chip variant="caption" color={MILESTONE_CHIP[MILESTONE_LABEL[m.status].tone] ?? 'neutral'}>
                        {(tx.milestone as Record<string, string>)[m.status] ?? MILESTONE_LABEL[m.status].label} · {m.progressPercent}%
                      </Chip>
                    </li>
                  ))}
                </ul>
              </div>
            </SurfaceCard>
          ) : null}

          {indicators.length > 0 ? (
            <SurfaceCard>
              <div className="flex flex-col gap-4">
                <div>
                  <h2 className="text-title-3-semibold text-text-primary">{d.resultsTitle}</h2>
                  <p className="text-body-2-regular text-text-secondary">{d.resultsText}</p>
                </div>
                <div className="flex flex-col gap-4">
                  {indicators.map((i) => (
                    <div key={i.id} className="flex flex-col gap-1.5 border-b border-separator-border pb-3 last:border-b-0 last:pb-0">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-body-medium font-semibold text-text-primary">{i.name}</span>
                        <span className="font-mono text-body-2-medium text-text-primary tabular-nums">
                          {formatNumber(i.actual)} / {formatNumber(i.target)} {i.unit}
                        </span>
                      </div>
                      <ProgressBar label={i.name} isLabelHidden value={Math.min(i.actual ?? 0, i.target ?? 0)} max={i.target || 1} />
                      <p className="text-caption-1-regular text-text-tertiary">
                        {fmt(d.indicatorLine, {
                          definition: i.definition ?? '',
                          baseline: formatNumber(i.baseline),
                          from: formatDate(i.periodStart),
                          to: formatDate(i.periodEnd),
                          method: i.methodology ?? '—',
                          source: i.evidenceSource ?? i.source ?? '—',
                        })}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </SurfaceCard>
          ) : null}
        </div>

        <div className="flex flex-col gap-6 lg:col-span-5">
          <SurfaceCard>
            <h2 className="mb-2 text-title-3-semibold text-text-primary">{d.factsTitle}</h2>
            <dl>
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
          </SurfaceCard>

          <SurfaceCard>
            <h2 className="text-title-3-semibold text-text-primary">{d.costTitle}</h2>
            <p className="mt-1 text-body-2-regular text-text-secondary">{d.costText}</p>
            <dl className="mt-2">
              <Fact label={d.estimated}>
                {formatINR(p.estimatedBudget)} {p.estimateDate ? fmt(d.asOf, {date: formatDate(p.estimateDate)}) : ''}
              </Fact>
              <Fact label={d.approved}>{formatINR(p.approvedBudget)}</Fact>
            </dl>
            <p className="mt-2 text-caption-1-regular text-text-tertiary">{d.costNote}</p>
          </SurfaceCard>

          {partners.length > 0 ? (
            <SurfaceCard>
              <h2 className="mb-2 text-title-3-semibold text-text-primary">{d.partnersTitle}</h2>
              <ul className="divide-y divide-separator-border">
                {partners.map((x) => (
                  <li key={`${x.id}-${x.name}`} className="py-2.5">
                    <div className="text-body-medium text-text-primary">{x.name}</div>
                    <div className="text-caption-1-regular text-text-tertiary">
                      {x.partyRole === 'CSR_FUNDER' ? d.csrPartner : d.agency} · {fmt(d.since, {date: formatDate(x.effectiveDate)})}
                    </div>
                  </li>
                ))}
              </ul>
            </SurfaceCard>
          ) : null}

          <SurfaceCard>
            <h2 className="mb-2 text-title-3-semibold text-text-primary">{d.documentsTitle}</h2>
            {documents.length === 0 ? (
              <p className="text-body-2-regular text-text-secondary">{d.noDocuments}</p>
            ) : (
              <ul className="divide-y divide-separator-border">
                {documents.map((doc) => (
                  <li key={doc.id} className="py-2.5">
                    <a href={`/api/documents/${doc.id}`} className="font-medium text-accent-600 hover:underline">
                      {doc.title}
                    </a>
                    <div className="text-caption-1-regular text-text-tertiary">
                      {(tx.documents as Record<string, string>)[doc.documentType] ?? doc.documentType} · v{doc.version} · {Math.max(1, Math.round(doc.sizeBytes / 1024))} KB
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </SurfaceCard>

          {p.latitude != null && p.longitude != null ? (
            <SurfaceCard>
              <h2 className="mb-2 text-title-3-semibold text-text-primary">{d.locationTitle}</h2>
              {isApproxLocation ? <p className="mb-2 text-caption-1-regular text-text-tertiary">{d.approxNote}</p> : null}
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
            </SurfaceCard>
          ) : null}

          {openForInterest ? (
            <SurfaceCard tone="muted">
              <div className="flex flex-col gap-3">
                <h2 className="text-title-3-semibold text-text-primary">{d.interestTitle}</h2>
                <p className="text-body-2-regular text-text-secondary">{d.interestText}</p>
                <div className="flex flex-wrap gap-2">
                  <ButtonLink href={interestHref} variant="primary" size="small">
                    {d.expressInterest}
                  </ButtonLink>
                  {!actor ? (
                    <ButtonLink href="/register" variant="secondary" size="small">
                      {d.register}
                    </ButtonLink>
                  ) : null}
                </div>
                <div className="border-t border-separator-border pt-2">
                  <Link href={`/projects?block=${encodeURIComponent(block?.name ?? '')}&sector=${p.sector}`} className="text-body-2-medium text-accent-600 hover:underline">
                    {fmt(d.more, {sector: locale === 'hi' ? sectorName : sectorName.toLowerCase(), block: block?.name ?? ''})}
                  </Link>
                  <p className="mt-1 text-caption-1-regular text-text-tertiary">{fmt(d.costLine, {cost: formatINRCompact(p.estimatedBudget)})}</p>
                </div>
              </div>
            </SurfaceCard>
          ) : null}
        </div>
      </div>
    </Band>
  );
}
