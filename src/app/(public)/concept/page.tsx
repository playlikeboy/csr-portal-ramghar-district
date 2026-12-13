import type {Metadata} from 'next';
import {ButtonLink} from '@/components/base/buttons/button';
import {Chip} from '@/components/base/badges/chip';
import {Band, SectionTitle} from '@/components/public/blocks';
import {AlertBanner, PageHeader, SurfaceCard} from '@/components/ui/common';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
import {getPublicStats} from '@/server/services/public';
import {formatNumber} from '@/lib/format';
import {fmt, getT} from '@/lib/i18n/server';
import {publicPageMetadata} from '@/lib/seo-server';
import {JsonLd} from '@/components/seo/json-ld';
import {breadcrumbJsonLd} from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata('concept', '/concept');
}
export const dynamic = 'force-dynamic';

const RETRIEVE_LINKS = ['/projects?block=Ramgarh', '/projects?sector=EDUCATION&budgetMax=5000000', '/impact?status=DELAYED', '/projects', '/reports'];

export default async function ConceptPage() {
  const [stats, t] = await Promise.all([getPublicStats(), getT()]);
  const c = t.pages.concept;
  return (
    <div className="flex flex-col">
      <Band>
        <JsonLd data={breadcrumbJsonLd([{name: t.common.home, path: '/'}, {name: c.crumb}])} />
        <PageHeader
          title={c.title}
          description={c.description}
          breadcrumbs={[{label: t.common.home, href: '/'}, {label: c.crumb}]}
          actions={
            <ButtonLink href="/projects" variant="primary" size="small">
              {c.tryIt}
            </ButtonLink>
          }
        />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <SurfaceCard>
            <div className="flex flex-col gap-2">
              <div><Chip color="orange" variant="caption">{c.problemBadge}</Chip></div>
              <p className="text-body-regular text-text-secondary">{c.problem}</p>
            </div>
          </SurfaceCard>
          <SurfaceCard>
            <div className="flex flex-col gap-2">
              <div><Chip color="cyan" variant="caption">{c.approachBadge}</Chip></div>
              <p className="text-body-regular text-text-secondary">{c.approach}</p>
            </div>
          </SurfaceCard>
          <SurfaceCard>
            <div className="flex flex-col gap-2">
              <div><Chip color="lime" variant="caption">{c.resultBadge}</Chip></div>
              <p className="text-body-regular text-text-secondary">{c.result}</p>
            </div>
          </SurfaceCard>
        </div>
      </Band>

      <Band variant="muted">
        <SectionTitle eyebrow={c.feedEyebrow} title={c.feedTitle} description={c.feedDescription} />
        <div className="flex flex-col gap-3">
          {c.feed.map((f, i) => (
            <SurfaceCard key={f.who}>
              <div className="grid grid-cols-1 items-center gap-4 md:grid-cols-12">
                <div className="flex items-center gap-3 md:col-span-4">
                  <Chip color="cyan" variant="caption">{String(i + 1)}</Chip>
                  <div>
                    <div className="text-body-medium font-semibold text-text-primary">{f.who}</div>
                    <div className="text-caption-1-regular text-text-tertiary">{f.what}</div>
                  </div>
                </div>
                <p className="text-body-2-regular text-text-secondary md:col-span-6">{f.how}</p>
                <div className="md:col-span-2 md:text-end">
                  <Chip color="neutral" variant="caption">{f.effort}</Chip>
                </div>
              </div>
            </SurfaceCard>
          ))}
        </div>
        <p className="text-caption-1-regular text-text-tertiary">{c.feedNote}</p>
      </Band>

      <Band>
        <SectionTitle eyebrow={c.retrieveEyebrow} title={c.retrieveTitle} description={c.retrieveDescription} />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {c.retrieve.map((r, i) => (
            <SurfaceCard key={r.q}>
              <div className="flex h-full flex-col gap-2">
                <span className="text-caption-1-regular text-text-tertiary">{fmt(c.asks, {who: r.who})}</span>
                <h3 className="text-headline-medium text-text-primary">“{r.q}”</h3>
                <p className="flex-1 text-body-2-regular text-text-secondary">{r.how}</p>
                <div>
                  <ButtonLink href={RETRIEVE_LINKS[i] ?? '/projects'} variant="ghost" size="small">
                    {c.tryButton}
                  </ButtonLink>
                </div>
              </div>
            </SurfaceCard>
          ))}
        </div>
      </Band>

      <Band variant="muted">
        <SectionTitle eyebrow={c.flowEyebrow} title={c.flowTitle} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {c.flow.map((s, i, arr) => (
            <SurfaceCard key={s.t} className={i === 2 ? 'border-accent-500' : undefined}>
              <div className="flex flex-col gap-1">
                <div className="text-body-medium font-semibold text-text-primary">
                  {i + 1}. {s.t}
                  {i < arr.length - 1 ? ' →' : ''}
                </div>
                <p className="text-body-2-regular text-text-secondary">{s.d}</p>
              </div>
            </SurfaceCard>
          ))}
        </div>
        <p className="border-t border-separator-border pt-4 text-body-2-regular text-text-secondary">
          {fmt(c.nowLine, {projects: formatNumber(stats.publishedProjects), blocks: stats.byBlock.length, demo: ''})}
        </p>
      </Band>

      <Band>
        <SectionTitle eyebrow={c.targetsEyebrow} title={c.targetsTitle} description={c.targetsDescription} />
        <AlertBanner tone="info" title={c.targetsBannerTitle} description={c.targetsBannerText} />
        <SimpleTable headers={[c.colMeasure, c.colTarget, c.colNote]}>
          {c.targets.map((row) => (
            <SimpleRow key={row.metric}>
              <SimpleCell><span className="font-medium">{row.metric}</span></SimpleCell>
              <SimpleCell><Chip color="neutral" variant="caption">{fmt(c.targetBadge, {value: row.target})}</Chip></SimpleCell>
              <SimpleCell><span className="text-text-secondary">{row.note}</span></SimpleCell>
            </SimpleRow>
          ))}
        </SimpleTable>
      </Band>
    </div>
  );
}
