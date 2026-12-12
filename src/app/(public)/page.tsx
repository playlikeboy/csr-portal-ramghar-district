import type {Metadata} from 'next';
import {VStack} from '@astryxdesign/core/Stack';
import {Button} from '@astryxdesign/core/Button';
import {Link} from '@astryxdesign/core/Link';
import {getPublicStats, getPublicProjectRows} from '@/server/services/public';
import {formatINRCompact, formatNumber} from '@/lib/format';
import {Band, SectionTitle, ProjectBoard} from '@/components/public/blocks';
import {DistrictMap} from '@/components/map/district-map';
import {toMapPoints} from '@/components/map/map-points';
import {localizePoints} from './projects/facets';
import {getLocale, getT} from '@/lib/i18n/server';
import {fmt} from '@/lib/i18n/config';
import {publicPageMetadata} from '@/lib/seo-server';
import {organizationJsonLd, websiteJsonLd} from '@/lib/seo';
import {JsonLd} from '@/components/seo/json-ld';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata('home', '/', {isAbsoluteTitle: true});
}

export default async function HomePage() {
  const [stats, rows, t, locale] = await Promise.all([getPublicStats(), getPublicProjectRows(), getT(), getLocale()]);
  const isHi = locale === 'hi';
  const h = t.explore.home;

  const seekingProjects = rows
    .filter((project) => project.funding.includes('SEEKING'))
    .sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))
  const boardProjects = seekingProjects.slice(0, 3);
  const seeking = seekingProjects.length;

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
              <p className="station-intro">{isHi ? 'रामगढ़ की स्थानीय परियोजनाएँ देखें और उनकी प्रगति जानें।' : 'Explore local projects and follow their progress across Ramgarh.'}</p>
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
                  <dt title={h.stats.promised.def}>{h.stats.promised.label}</dt>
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

      {/* The district map, framed as one plate. */}
      <Band variant="muted">
        <SectionTitle
          title={h.mapTitle}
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
              <p>{isHi ? 'स्थानीय परियोजना खोजें या साझेदार बनें।' : 'Find a local project or become a partner.'}</p>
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
