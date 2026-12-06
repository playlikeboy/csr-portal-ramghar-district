import {Grid} from '@astryxdesign/core/Grid';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {Heading} from '@astryxdesign/core/Heading';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {Badge} from '@astryxdesign/core/Badge';
import {Divider} from '@astryxdesign/core/Divider';
import {Link} from '@astryxdesign/core/Link';
import {SECTORS} from '@/server/db/schema';
import {getPublicStats, getPublicProjectRows, getSuccessStories} from '@/server/services/public';
import {SECTOR_META, DEMO_LABEL, formatINRCompact, formatNumber} from '@/lib/format';
import {Band, SectionTitle, ProjectCard, Stat} from '@/components/public/blocks';
import {DemoTag} from '@/components/ui/common';
import {DistrictMap} from '@/components/map/district-map';
import {toMapPoints} from '@/components/map/map-points';
import {localizePoints} from './projects/facets';

import {GalleryCarousel} from '@/components/public/home/gallery-carousel';
import {GALLERY_SLIDES} from '@/components/public/home/gallery-slides';
import {MoneyFlow} from '@/components/public/home/money-flow';
import {HomeFaq} from '@/components/public/home/home-faq';
import {fmt, getLocale, getT} from '@/lib/i18n/server';
import type {Metadata} from 'next';
import {preload} from 'react-dom';
import {publicPageMetadata} from '@/lib/seo-server';
import {organizationJsonLd, websiteJsonLd} from '@/lib/seo';
import {JsonLd} from '@/components/seo/json-ld';
import {DefinitionBlock} from '@/components/public/geo-blocks';
import {getPublicDataUpdatedAt} from '@/server/services/seo';
import {formatDate} from '@/lib/format';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata('home', '/', {isAbsoluteTitle: true});
}

/** Links for the "How you can take part" cards, in the same order as the dictionary entries. */
const AUDIENCE_LINKS = [
  {primary: '/projects?funding=SEEKING', secondary: '/register'},
  {primary: '/register', secondary: '/partners'},
  {primary: '/login', secondary: '/contact'},
];

export default async function HomePage() {
  const [stats, rows, stories, t, updatedAt] = await Promise.all([
    getPublicStats(),
    getPublicProjectRows(),
    getSuccessStories(),
    getT(),
    getPublicDataUpdatedAt().catch(() => null),
  ]);
  // The first slide is the largest image above the fold (LCP): start downloading it with the HTML.
  if (GALLERY_SLIDES[0]) preload(GALLERY_SLIDES[0].src, {as: 'image', fetchPriority: 'high'});
  const isHi = (await getLocale()) === 'hi';
  const h = t.explore.home;
  const sec = t.tax.sectors;
  const latest = [...rows]
    .filter((r) => r.funding.includes('SEEKING'))
    .sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))
    .slice(0, 3);
  const latestFill = latest.length < 3 ? [...latest, ...rows.filter((r) => !latest.includes(r)).slice(0, 3 - latest.length)] : latest;
  const sectorCount = new Map(stats.bySector.map((s) => [s.sector, s]));
  const spotlight = [...stats.bySector].sort((a, b) => b.projects - a.projects || b.estimated - a.estimated)[0];
  const spotlightOpen = rows.filter((r) => r.sector === spotlight?.sector && r.funding.includes('SEEKING')).length;
  const seeking = rows.filter((r) => r.funding.includes('SEEKING')).length;

  return (
    <VStack gap={0}>
      <JsonLd data={[organizationJsonLd(t.seo.definition), websiteJsonLd(t.seo.home.description)]} />
      {/* Hero with photo slideshow */}
      <Band padding={8}>
        <Grid columns={{minWidth: 340, repeat: 'fit'}} gap={8} align="center">
          <VStack gap={5}>
            <HStack gap={2} wrap="wrap">
              <Badge variant="teal" label={h.badgeDistrict} />
              <Badge variant="neutral" label={h.badgeOther} />
            </HStack>
            <Heading level={1} type="display-1" textWrap="balance">
              {h.headline}
            </Heading>
            <Text type="large" color="secondary" as="p" textWrap="pretty">
              {h.intro}
            </Text>
            <HStack gap={3} wrap="wrap">
              <Button label={h.explore} variant="primary" size="lg" href="/projects" />
              <Button label={h.becomePartner} size="lg" href="/register" />
            </HStack>
            <Text type="supporting" size="sm" as="p">
              {h.demoNote}
            </Text>
          </VStack>
          <GalleryCarousel slides={GALLERY_SLIDES} />
        </Grid>
      </Band>

      {/* Quotable definition (server-rendered for search and AI answers) */}
      <Band padding={6}>
        <DefinitionBlock t={t} footnote={updatedAt ? fmt(t.seo.dataUpdated, {date: formatDate(updatedAt)}) : undefined} />
      </Band>

      {/* Key numbers */}
      <Band variant="muted" padding={6}>
        <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
          <Heading level={2}>{h.keyNumbers}</Heading>
          {stats.anyDemo ? <DemoTag /> : null}
        </HStack>
        <Grid columns={{minWidth: 150, repeat: 'fit'}} gap={3}>
          <Stat t={t} label={h.stats.listed.label} value={formatNumber(stats.publishedProjects)} definition={h.stats.listed.def} href="/projects" />
          <Stat t={t} label={h.stats.seeking.label} value={formatNumber(seeking)} definition={h.stats.seeking.def} href="/projects?funding=SEEKING" />
          <Stat t={t} label={h.stats.ongoing.label} value={formatNumber(stats.underImplementation)} definition={h.stats.ongoing.def} href="/projects?status=IMPLEMENTATION,DELAYED" />
          <Stat t={t} label={h.stats.completed.label} value={formatNumber(stats.completed)} definition={h.stats.completed.def} href="/projects?status=COMPLETED" />
          <Stat t={t} label={h.stats.people.label} value={formatNumber(stats.targetBeneficiaries)} definition={h.stats.people.def} href="/impact" />
          <Stat t={t} label={h.stats.promised.label} value={formatINRCompact(stats.finance.csrCommitment)} definition={h.stats.promised.def} href="/impact" />
        </Grid>
      </Band>

      {/* Map */}
      <Band>
        <SectionTitle
          title={h.mapTitle}
          description={h.mapText}
          action={<Button label={h.mapOpen} href="/map" />}
        />
        <Grid columns={{minWidth: 300, repeat: 'fit'}} gap={4} align="start">
          <VStack gap={2}>
            <DistrictMap
              points={localizePoints(toMapPoints(rows), t)}
              blocks={stats.byBlock.map((b) => ({name: b.name, nameHi: b.nameHi, lat: b.lat, lng: b.lng, count: b.projects}))}
              height={420}
            />
          </VStack>
          <Grid columns={{minWidth: 150, repeat: 'fill'}} gap={3}>
            {stats.byBlock.map((b) => (
              <ClickableCard key={b.id} href={`/projects?block=${encodeURIComponent(b.name)}`} label={fmt(h.blockCardLabel, {name: b.name, n: b.projects})} padding={4}>
                <VStack gap={1}>
                  <HStack hAlign="between" vAlign="center" gap={2}>
                    <Text weight="bold">{b.name}</Text>
                    <Text type="supporting" size="sm">
                      {b.nameHi}
                    </Text>
                  </HStack>
                  <Text size="2xl" weight="semibold" hasTabularNumbers>
                    {b.projects}
                  </Text>
                  <Text type="supporting" size="xsm">
                    {fmt(h.blockCounts, {open: b.open, going: b.implementing, done: b.completed})}
                  </Text>
                </VStack>
              </ClickableCard>
            ))}
          </Grid>
        </Grid>
      </Band>

      {/* Latest projects */}
      <Band variant="muted">
        <SectionTitle
          title={h.latestTitle}
          description={h.latestText}
          action={<Button label={h.latestAll} variant="primary" href="/projects?funding=SEEKING" />}
        />
        <Grid columns={{minWidth: 300, repeat: 'fill'}} gap={4}>
          {latestFill.map((p) => (
            <ProjectCard key={p.id} p={p} t={t} />
          ))}
        </Grid>
      </Band>

      {/* How CSR money is tracked */}
      <Band>
        <SectionTitle
          title={h.moneyTitle}
          description={h.moneyText}
          action={<Button label={h.moneyLink} href="/impact" />}
        />
        {stats.anyDemo ? (
          <HStack gap={2} vAlign="center" wrap="wrap">
            <DemoTag />
            <Text type="supporting" size="sm">
              {h.moneyDemo}
            </Text>
          </HStack>
        ) : null}
        <MoneyFlow commit={stats.finance.csrCommitment} released={stats.finance.fundsReleased} reported={stats.finance.expenditureReported} verified={stats.finance.expenditureVerified} t={t} />
      </Band>

      {/* Sector spotlight */}
      <Band variant="muted">
        <SectionTitle title={h.sectorsTitle} description={h.sectorsText} />
        {spotlight && spotlight.projects > 0 ? (
          <Card padding={6} variant="teal">
            <Grid columns={{minWidth: 280, repeat: 'fit'}} gap={4} align="center">
              <VStack gap={2}>
                <Text type="supporting" size="sm" weight="semibold">
                  {h.spotlight}
                </Text>
                <Heading level={3}>
                  {sec[spotlight.sector].label} · {isHi ? SECTOR_META[spotlight.sector].label : SECTOR_META[spotlight.sector].hi}
                </Heading>
                <Text as="p" color="secondary">
                  {sec[spotlight.sector].description} {h.spotlightMost}
                </Text>
              </VStack>
              <HStack gap={6} wrap="wrap" vAlign="center" hAlign="end">
                <VStack gap={0}>
                  <Text type="supporting" size="sm">
                    {h.projects}
                  </Text>
                  <Text size="2xl" weight="bold" hasTabularNumbers>
                    {spotlight.projects}
                  </Text>
                </VStack>
                <VStack gap={0}>
                  <Text type="supporting" size="sm">
                    {h.needFunds}
                  </Text>
                  <Text size="2xl" weight="bold" hasTabularNumbers>
                    {spotlightOpen}
                  </Text>
                </VStack>
                <VStack gap={0}>
                  <Text type="supporting" size="sm">
                    {h.totalCost}
                  </Text>
                  <Text size="2xl" weight="bold" hasTabularNumbers>
                    {formatINRCompact(spotlight.estimated)}
                  </Text>
                </VStack>
                <Button label={fmt(h.seeSector, {sector: isHi ? sec[spotlight.sector].label : sec[spotlight.sector].label.toLowerCase()})} variant="primary" href={`/projects?sector=${spotlight.sector}`} />
              </HStack>
            </Grid>
          </Card>
        ) : null}
        <Grid columns={{minWidth: 200, repeat: 'fill'}} gap={3}>
          {SECTORS.map((s) => (
            <ClickableCard key={s} href={`/projects?sector=${s}`} label={fmt(h.sectorCardLabel, {sector: sec[s].label, n: sectorCount.get(s)?.projects ?? 0})} padding={4}>
              <HStack hAlign="between" vAlign="center" gap={2}>
                <VStack gap={0}>
                  <Text weight="semibold">{sec[s].label}</Text>
                  <Text type="supporting" size="sm">
                    {isHi ? SECTOR_META[s].label : SECTOR_META[s].hi}
                  </Text>
                </VStack>
                <Badge variant={SECTOR_META[s].color} label={String(sectorCount.get(s)?.projects ?? 0)} />
              </HStack>
            </ClickableCard>
          ))}
        </Grid>
      </Band>

      {/* How it works */}
      <Band>
        <SectionTitle
          title={h.stepsTitle}
          description={h.stepsText}
          action={<Button label={h.stepsLink} href="/concept" />}
        />
        <ol className="lifecycle" aria-label={h.stepsAria}>
          {h.steps.map((s) => (
            <li key={s.label}>
              <div>
                <h3>{s.label}</h3>
                <p>{s.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </Band>

      {/* Success stories */}
      {stories.length > 0 ? (
        <Band variant="muted">
          <SectionTitle title={h.storiesTitle} description={h.storiesText} />
          <Grid columns={{minWidth: 320, repeat: 'fill'}} gap={4}>
            {stories.map((s) => (
              <Card key={s.id} padding={6}>
                <VStack gap={3}>
                  <DemoTag isDemo={s.isDemo} />
                  <Heading level={3}>{s.title}</Heading>
                  <Text type="supporting">
                    {fmt(h.storyPlace, {village: s.village ?? '', block: s.blockName, dept: s.departmentName})}
                  </Text>
                  <Divider />
                  {s.indicators.map((i) => (
                    <HStack key={i.id} hAlign="between" vAlign="center" gap={3}>
                      <VStack gap={0}>
                        <Text weight="semibold">{i.name}</Text>
                        <Text type="supporting" size="xsm">
                          {i.definition}
                        </Text>
                      </VStack>
                      <Text size="xl" weight="bold" hasTabularNumbers>
                        {formatNumber(i.actual)} {i.unit === 'percent' ? '%' : ''}
                      </Text>
                    </HStack>
                  ))}
                  <Button label={h.storyRead} variant="ghost" href={`/projects/${s.slug}`} />
                </VStack>
              </Card>
            ))}
          </Grid>
        </Band>
      ) : null}

      {/* Calls to action */}
      <Band>
        <SectionTitle title={h.joinTitle} description={h.joinText} />
        <Grid columns={{minWidth: 280, repeat: 'fit'}} gap={4}>
          {h.audiences.map((a, i) => (
            <Card key={a.title} padding={6} height="100%">
              <VStack gap={3} height="100%">
                <Heading level={3}>{a.title}</Heading>
                <Text as="p" color="secondary">
                  {a.text}
                </Text>
                <HStack gap={2} wrap="wrap">
                  <Button label={a.primary} variant="primary" href={AUDIENCE_LINKS[i]?.primary ?? '/'} />
                  <Button label={a.secondary} variant="ghost" href={AUDIENCE_LINKS[i]?.secondary ?? '/'} />
                </HStack>
              </VStack>
            </Card>
          ))}
        </Grid>
      </Band>

      {/* FAQ + photo credits */}
      <Band variant="muted">
        <Grid columns={{minWidth: 320, repeat: 'fit'}} gap={8} align="start">
          <VStack gap={4}>
            <SectionTitle title={h.faqTitle} />
            <HomeFaq t={t} />
          </VStack>
          <VStack gap={3}>
            <Heading level={3}>{h.photosTitle}</Heading>
            <Text as="p" color="secondary">
              {h.photosText}
            </Text>
            <VStack gap={1}>
              {GALLERY_SLIDES.map((s, i) => (
                <Text key={s.src} as="p" size="sm" type="supporting">
                  {fmt(h.photoCreditBefore, {place: t.explore.gallery.slides[i]?.place ?? s.place, author: s.author})}
                  <Link href={s.licenseUrl} target="_blank" rel="noopener noreferrer license">
                    {s.license}
                  </Link>
                  {h.photoCreditVia}
                  <Link href={s.sourceUrl} target="_blank" rel="noopener noreferrer">
                    Wikimedia Commons
                  </Link>
                  {h.photoCreditAfter}
                </Text>
              ))}
            </VStack>
            <Text type="supporting" size="sm" as="p">
              {fmt(h.allDemo, {label: DEMO_LABEL})}
            </Text>
          </VStack>
        </Grid>
      </Band>
    </VStack>
  );
}
