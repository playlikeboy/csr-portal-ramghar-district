import {Grid} from '@astryxdesign/core/Grid';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {Heading} from '@astryxdesign/core/Heading';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {Badge} from '@astryxdesign/core/Badge';
import {SECTORS} from '@/server/db/schema';
import {getPublicStats, getPublicProjectRows} from '@/server/services/public';
import {SECTOR_META, formatINRCompact, formatNumber} from '@/lib/format';
import {Band, SectionTitle} from '@/components/public/blocks';
import {DemoTag} from '@/components/ui/common';
import {DistrictMap} from '@/components/map/district-map';
import {toMapPoints} from '@/components/map/map-points';
import {localizePoints} from './projects/facets';
import {GALLERY_SLIDES} from '@/components/public/home/gallery-slides';
import {getLocale, getT} from '@/lib/i18n/server';
import type {Metadata} from 'next';
import {preload} from 'react-dom';
import {publicPageMetadata} from '@/lib/seo-server';
import {organizationJsonLd, websiteJsonLd} from '@/lib/seo';
import {JsonLd} from '@/components/seo/json-ld';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata('home', '/', {isAbsoluteTitle: true});
}

export default async function HomePage() {
  const [stats, rows, t] = await Promise.all([
    getPublicStats(),
    getPublicProjectRows(),
    getT(),
  ]);

  const heroSlide = GALLERY_SLIDES[0];
  if (heroSlide) preload(heroSlide.src, {as: 'image', fetchPriority: 'high'});

  const isHi = (await getLocale()) === 'hi';
  const h = t.explore.home;
  const sec = t.tax.sectors;
  const seeking = rows
    .filter((project) => project.funding.includes('SEEKING'))
    .sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''));
  const featuredProjects = (seeking.length ? seeking : rows).slice(0, 3);
  const sectorCounts = new Map(stats.bySector.map((item) => [item.sector, item.projects]));

  return (
    <VStack gap={0}>
      <JsonLd data={[organizationJsonLd(t.seo.definition), websiteJsonLd(t.seo.home.description)]} />

      <Band padding={8}>
        <Grid columns={{minWidth: 320, repeat: 'fit'}} gap={8} align="center">
          <VStack gap={4}>
            <HStack gap={2} wrap="wrap">
              <Badge variant="teal" label={h.badgeDistrict} />
              <Badge variant="neutral" label={h.badgeOther} />
              {stats.anyDemo ? <DemoTag /> : null}
            </HStack>
            <Heading level={1} type="display-1" textWrap="balance">
              {isHi ? 'स्थानीय ज़रूरतें। साझा प्रगति।' : 'Local needs. Shared progress.'}
            </Heading>
            <Text type="large" color="secondary" as="p" textWrap="pretty">
              {isHi
                ? 'रामगढ़ की विकास परियोजनाएँ देखें, भागीदार बनें और ज़मीनी प्रगति जानें।'
                : 'Explore development projects, connect with partners and follow progress across Ramgarh.'}
            </Text>
            <HStack gap={3} wrap="wrap">
              <Button label={h.explore} variant="primary" size="lg" href="/projects" />
              <Button label={h.becomePartner} size="lg" href="/register" />
            </HStack>
          </VStack>

          {heroSlide ? (
            <figure className="home-hero-visual">
              {/* eslint-disable-next-line @next/next/no-img-element -- local curated image with fixed dimensions */}
              <img
                src={heroSlide.src}
                width={heroSlide.width}
                height={heroSlide.height}
                alt={heroSlide.alt}
                fetchPriority="high"
              />
              <figcaption>
                <span>{heroSlide.place}</span>
                <span aria-hidden="true">·</span>
                <a href={heroSlide.sourceUrl} target="_blank" rel="noopener noreferrer">Photo source</a>
                <span aria-hidden="true">·</span>
                <a href={heroSlide.licenseUrl} target="_blank" rel="noopener noreferrer license">{heroSlide.license}</a>
              </figcaption>
            </figure>
          ) : null}
        </Grid>
      </Band>

      <Band variant="muted" padding={6}>
        <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
          <Heading level={2}>{h.keyNumbers}</Heading>
          {stats.anyDemo ? <DemoTag /> : null}
        </HStack>
        <Grid columns={{minWidth: 190, repeat: 'fit'}} gap={3}>
          <Card padding={5} height="100%">
            <VStack gap={1}>
              <Text type="supporting">{h.stats.listed.label}</Text>
              <Text size="3xl" weight="bold" hasTabularNumbers>{formatNumber(stats.publishedProjects)}</Text>
            </VStack>
          </Card>
          <Card padding={5} height="100%">
            <VStack gap={1}>
              <Text type="supporting">{h.stats.seeking.label}</Text>
              <Text size="3xl" weight="bold" hasTabularNumbers>{formatNumber(seeking.length)}</Text>
            </VStack>
          </Card>
          <Card padding={5} height="100%">
            <VStack gap={1}>
              <Text type="supporting">{h.stats.people.label}</Text>
              <Text size="3xl" weight="bold" hasTabularNumbers>{formatNumber(stats.targetBeneficiaries)}</Text>
            </VStack>
          </Card>
          <Card padding={5} height="100%">
            <VStack gap={1}>
              <Text type="supporting">{h.stats.promised.label}</Text>
              <Text size="3xl" weight="bold" hasTabularNumbers>{formatINRCompact(stats.finance.csrCommitment)}</Text>
            </VStack>
          </Card>
        </Grid>
      </Band>

      <Band>
        <SectionTitle
          title={h.latestTitle}
          action={<Button label={h.latestAll} variant="primary" href="/projects" />}
        />
        <Grid columns={{minWidth: 280, repeat: 'fill'}} gap={3}>
          {featuredProjects.map((project) => (
            <ClickableCard
              key={project.id}
              href={`/projects/${project.slug}`}
              label={project.title}
              padding={5}
              height="100%"
            >
              <VStack gap={3} height="100%">
                <HStack gap={2} wrap="wrap">
                  <Badge variant={SECTOR_META[project.sector].color} label={sec[project.sector].label} />
                  <Badge variant="neutral" label={project.blockName} />
                </HStack>
                <Text weight="semibold" size="lg" maxLines={2}>{project.title}</Text>
                <HStack hAlign="between" vAlign="end" gap={3}>
                  <VStack gap={0}>
                    <Text type="supporting" size="xsm">{h.totalCost}</Text>
                    <Text weight="semibold" hasTabularNumbers>{formatINRCompact(project.estimatedBudget)}</Text>
                  </VStack>
                  {project.targetBeneficiaries ? (
                    <VStack gap={0}>
                      <Text type="supporting" size="xsm">{h.stats.people.label}</Text>
                      <Text weight="semibold" hasTabularNumbers>{formatNumber(project.targetBeneficiaries)}</Text>
                    </VStack>
                  ) : null}
                </HStack>
              </VStack>
            </ClickableCard>
          ))}
        </Grid>
      </Band>

      <Band variant="muted">
        <SectionTitle
          title={h.sectorsTitle}
          action={<Button label={h.latestAll} href="/projects" />}
        />
        <Grid columns={{minWidth: 190, repeat: 'fill'}} gap={3}>
          {SECTORS.map((sector) => (
            <ClickableCard
              key={sector}
              href={`/projects?sector=${sector}`}
              label={sec[sector].label}
              padding={4}
            >
              <HStack hAlign="between" vAlign="center" gap={3}>
                <VStack gap={1}>
                  <Text weight="semibold">{sec[sector].label}</Text>
                  <Text type="supporting" size="sm">
                    {isHi ? SECTOR_META[sector].label : SECTOR_META[sector].hi}
                  </Text>
                </VStack>
                <Text size="xl" weight="bold" hasTabularNumbers>
                  {formatNumber(sectorCounts.get(sector) ?? 0)}
                </Text>
              </HStack>
            </ClickableCard>
          ))}
        </Grid>
      </Band>

      <Band>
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
            height={360}
          />
        </figure>
      </Band>

      <Band variant="muted" padding={6}>
        <Card variant="teal" padding={6}>
          <Grid columns={{minWidth: 280, repeat: 'fit'}} gap={5} align="center">
            <VStack gap={2}>
              <Heading level={2}>
                {isHi ? 'किसी स्थानीय परियोजना को आगे बढ़ाएँ।' : 'Help move a local project forward.'}
              </Heading>
              <Text color="secondary" as="p">
                {isHi
                  ? 'सही परियोजना खोजें या रामगढ़ के विकास में भागीदार बनें।'
                  : 'Find a project to support or become a partner in Ramgarh’s development.'}
              </Text>
            </VStack>
            <HStack gap={3} wrap="wrap">
              <Button label={h.becomePartner} variant="primary" href="/register" />
              <Button label={h.explore} href="/projects" />
            </HStack>
          </Grid>
        </Card>
      </Band>
    </VStack>
  );
}
