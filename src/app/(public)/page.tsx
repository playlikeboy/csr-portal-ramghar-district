import type {Metadata} from 'next';
import {VStack} from '@astryxdesign/core/Stack';
import {Button} from '@astryxdesign/core/Button';
import {Link} from '@astryxdesign/core/Link';
import {SECTORS} from '@/server/db/schema';
import {getPublicStats, getPublicProjectRows} from '@/server/services/public';
import {SECTOR_META, formatINRCompact, formatNumber} from '@/lib/format';
import {Band, SectionTitle, ProjectBoard, LifecycleLine, stageIndex} from '@/components/public/blocks';
import {MoneyFlow} from '@/components/public/home/money-flow';
import {DistrictMap} from '@/components/map/district-map';
import {toMapPoints} from '@/components/map/map-points';
import {localizePoints} from './projects/facets';
import {getLocale, getT} from '@/lib/i18n/server';
import {LIFECYCLE_STAGES} from '@/server/workflow';
import {fmt} from '@/lib/i18n/config';
import {publicPageMetadata} from '@/lib/seo-server';
import {organizationJsonLd, websiteJsonLd} from '@/lib/seo';
import {JsonLd} from '@/components/seo/json-ld';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata('home', '/', {isAbsoluteTitle: true});
}

/** Short operational codes for the sector lines. */
const SECTOR_CODE: Record<string, string> = {
  EDUCATION: 'EDU',
  HEALTHCARE: 'HLT',
  NUTRITION: 'NUT',
  WATER_SANITATION: 'WTR',
  ENVIRONMENT: 'ENV',
  LIVELIHOODS: 'LIV',
  WOMEN_EMPOWERMENT: 'WOM',
  SPORTS: 'SPT',
  RURAL_DEVELOPMENT: 'RUR',
};

export default async function HomePage() {
  const [stats, rows, t] = await Promise.all([getPublicStats(), getPublicProjectRows(), getT()]);
  const isHi = (await getLocale()) === 'hi';
  const h = t.explore.home;
  const sec = t.tax.sectors;

  const boardProjects = [...rows]
    .sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))
    .slice(0, 6);
  const seeking = rows.filter((project) => project.funding.includes('SEEKING')).length;
  const sectorCounts = new Map(stats.bySector.map((item) => [item.sector, item]));
  const stageCounts: Record<string, number> = {};
  for (const row of rows) {
    const stage = LIFECYCLE_STAGES[stageIndex(row.status)];
    stageCounts[stage] = (stageCounts[stage] ?? 0) + 1;
  }
  const verifiedShare = stats.finance.csrCommitment > 0 ? Math.round((stats.finance.expenditureVerified / stats.finance.csrCommitment) * 100) : 0;

  return (
    <VStack gap={0}>
      <JsonLd data={[organizationJsonLd(t.seo.definition), websiteJsonLd(t.seo.home.description)]} />

      {/* Station hall: the district at a glance, with the live board alongside. */}
      <section className="station-hall">
        <div className="page-wrap">
          <div className="station-hall-inner">
            <div className="station-copy">
              <div className="station-meta">
                <strong>{t.common.brand}</strong>
                <span>{t.header.subheading}</span>
                <span>{h.badgeDistrict}</span>
              </div>
              <h1 className="station-title">{h.headline}</h1>
              <p className="station-intro">{h.intro}</p>
              <div className="station-actions">
                <Button label={h.explore} variant="secondary" size="lg" href="/projects" />
                <Link className="station-link" href="/register">
                  {h.becomePartner} <span aria-hidden="true">→</span>
                </Link>
              </div>
              <dl className="station-facts">
                <div>
                  <dt>{h.stats.listed.label}</dt>
                  <dd>{formatNumber(stats.publishedProjects)}</dd>
                </div>
                <div>
                  <dt>{h.stats.seeking.label}</dt>
                  <dd>{formatNumber(seeking)}</dd>
                </div>
                <div>
                  <dt>{h.stats.promised.label}</dt>
                  <dd>{formatINRCompact(stats.finance.csrCommitment)}</dd>
                </div>
                <div>
                  <dt>{h.stats.people.label}</dt>
                  <dd>{formatNumber(stats.targetBeneficiaries)}</dd>
                </div>
              </dl>
            </div>

            <div className="station-board">
              <div className="board-top">
                <span className="board-kicker">
                  <span className="live-dot" aria-hidden="true" />
                  {h.boardTitle}
                </span>
                <span>{fmt(h.boardCount, {n: formatNumber(stats.publishedProjects)})}</span>
              </div>
              <ProjectBoard projects={boardProjects} t={t} isOnDark />
              <Link className="board-all" href="/projects">
                <span>{h.boardAll}</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Where the money went: four separate measures, never summed. */}
      <Band>
        <SectionTitle
          title={h.moneyTitle}
          description={h.moneyText}
          action={<Link href="/impact">{h.moneyLink}</Link>}
        />
        <div className="money-layout">
          <MoneyFlow
            commit={stats.finance.csrCommitment}
            released={stats.finance.fundsReleased}
            reported={stats.finance.expenditureReported}
            verified={stats.finance.expenditureVerified}
            t={t}
          />
          <div className="money-stamp">
            <span className="money-stamp-label">{h.moneyChecked}</span>
            <span className="money-stamp-value">{formatINRCompact(stats.finance.expenditureVerified)}</span>
            <span className="money-stamp-note">{h.moneyCheckedNote}</span>
            <Link className="money-stamp-link" href="/impact">
              {fmt(h.moneyOfCommit, {amount: formatINRCompact(stats.finance.csrCommitment)})}
            </Link>
          </div>
        </div>
      </Band>

      {/* Lifecycle as one line of stations. */}
      <Band variant="muted">
        <SectionTitle
          title={h.stepsTitle}
          description={h.stepsText}
          action={<Button label={h.stepsLink} href="/guide" />}
        />
        <LifecycleLine counts={stageCounts} t={t} onMuted />
      </Band>

      {/* Sector lines: one row per sector, like a route index. */}
      <Band>
        <SectionTitle
          title={h.sectorsTitle}
          description={h.sectorsText}
          action={<Button label={h.latestAll} href="/projects" />}
        />
        <div className="sector-list" role="list" aria-label={h.sectorLineAria}>
          {SECTORS.map((sector) => {
            const row = sectorCounts.get(sector);
            return (
              <Link key={sector} className="sector-row" href={`/projects?sector=${sector}`} role="listitem">
                <span className="sector-code" aria-hidden="true">
                  {SECTOR_CODE[sector]}
                </span>
                <span className="sector-name">
                  {sec[sector].label}
                  <small>{isHi ? SECTOR_META[sector].label : SECTOR_META[sector].hi}</small>
                </span>
                <span className="sector-count">
                  {formatNumber(row?.projects ?? 0)} {h.projects}
                </span>
                <span className="sector-cost">{formatINRCompact(row?.estimated ?? 0)}</span>
                <span className="sector-arrow" aria-hidden="true">
                  →
                </span>
              </Link>
            );
          })}
        </div>
      </Band>

      {/* The district map, framed as one plate. */}
      <Band variant="muted">
        <SectionTitle
          title={h.mapTitle}
          description={h.mapText}
          action={<Button label={h.mapOpen} href="/map" />}
        />
        <figure className="home-map">
          <DistrictMap
            points={localizePoints(toMapPoints(rows), t)}
            blocks={stats.byBlock.map((block) => ({
              name: block.name,
              nameHi: block.nameHi,
              lat: block.lat,
              lng: block.lng,
              count: block.projects,
            }))}
            height={380}
          />
        </figure>
      </Band>

      {/* Closing hall: one clear next step for each audience. */}
      <section className="closing-hall">
        <div className="page-wrap">
          <div className="closing-inner">
            <div>
              <h2>{h.finishTitle}</h2>
              <p>{h.finishText}</p>
            </div>
            <div className="closing-actions">
              <Button label={h.becomePartner} variant="secondary" href="/register" />
              <Link className="closing-link" href="/guide">
                {t.footer.initiative.guide}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </VStack>
  );
}
