import type {Metadata} from 'next';
import {Grid} from '@astryxdesign/core/Grid';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Badge} from '@astryxdesign/core/Badge';
import {Button} from '@astryxdesign/core/Button';
import {Banner} from '@astryxdesign/core/Banner';
import {Divider} from '@astryxdesign/core/Divider';
import {Table, TableHeader, TableBody, TableRow, TableCell, TableHeaderCell} from '@astryxdesign/core/Table';
import {Band, SectionTitle} from '@/components/public/blocks';
import {PageHeader} from '@/components/ui/common';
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

/** Links for each "retrieving data" example, in the same order as the dictionary entries. */
const RETRIEVE_LINKS = ['/projects?block=Ramgarh', '/projects?sector=EDUCATION&budgetMax=5000000', '/impact?status=DELAYED', '/projects', '/reports'];

export default async function ConceptPage() {
  const [stats, t] = await Promise.all([getPublicStats(), getT()]);
  const c = t.pages.concept;
  return (
    <VStack gap={0}>
      <Band padding={6}>
        <JsonLd data={breadcrumbJsonLd([{name: t.common.home, path: '/'}, {name: c.crumb}])} />
        <PageHeader
          title={c.title}
          description={c.description}
          breadcrumbs={[{label: t.common.home, href: '/'}, {label: c.crumb}]}
          actions={<Button label={c.tryIt} variant="primary" href="/projects" />}
        />
        <Grid columns={{minWidth: 260, repeat: 'fit'}} gap={4}>
          <Card padding={5}>
            <VStack gap={1}>
              <Badge variant="orange" label={c.problemBadge} />
              <Text as="p" color="secondary">
                {c.problem}
              </Text>
            </VStack>
          </Card>
          <Card padding={5}>
            <VStack gap={1}>
              <Badge variant="teal" label={c.approachBadge} />
              <Text as="p" color="secondary">
                {c.approach}
              </Text>
            </VStack>
          </Card>
          <Card padding={5}>
            <VStack gap={1}>
              <Badge variant="green" label={c.resultBadge} />
              <Text as="p" color="secondary">
                {c.result}
              </Text>
            </VStack>
          </Card>
        </Grid>
      </Band>

      <Band variant="muted">
        <SectionTitle eyebrow={c.feedEyebrow} title={c.feedTitle} description={c.feedDescription} />
        <VStack gap={3}>
          {c.feed.map((f, i) => (
            <Card key={f.who} padding={5}>
              <Grid columns={{minWidth: 200, repeat: 'fit'}} gap={4} align="center">
                <HStack gap={3} vAlign="center">
                  <Badge variant="teal" label={String(i + 1)} />
                  <VStack gap={0}>
                    <Text weight="semibold">{f.who}</Text>
                    <Text type="supporting" size="sm">
                      {f.what}
                    </Text>
                  </VStack>
                </HStack>
                <Text as="p" color="secondary">
                  {f.how}
                </Text>
                <Badge variant="neutral" label={f.effort} />
              </Grid>
            </Card>
          ))}
        </VStack>
        <Text type="supporting" size="sm">
          {c.feedNote}
        </Text>
      </Band>

      <Band>
        <SectionTitle eyebrow={c.retrieveEyebrow} title={c.retrieveTitle} description={c.retrieveDescription} />
        <Grid columns={{minWidth: 300, repeat: 'fill'}} gap={4}>
          {c.retrieve.map((r, i) => (
            <Card key={r.q} padding={5}>
              <VStack gap={2}>
                <Text type="supporting" size="sm">
                  {fmt(c.asks, {who: r.who})}
                </Text>
                <Heading level={3}>“{r.q}”</Heading>
                <Text as="p" color="secondary">
                  {r.how}
                </Text>
                <Button label={c.tryButton} variant="ghost" href={RETRIEVE_LINKS[i] ?? '/projects'} />
              </VStack>
            </Card>
          ))}
        </Grid>
      </Band>

      <Band variant="muted">
        <SectionTitle eyebrow={c.flowEyebrow} title={c.flowTitle} />
        <Grid columns={{minWidth: 200, repeat: 'fit'}} gap={3} align="stretch">
          {c.flow.map((s, i, arr) => (
            <Card key={s.t} padding={5} variant={i === 2 ? 'teal' : undefined}>
              <VStack gap={1}>
                <Text weight="bold">
                  {i + 1}. {s.t}
                  {i < arr.length - 1 ? '  →' : ''}
                </Text>
                <Text type="supporting" as="p">
                  {s.d}
                </Text>
              </VStack>
            </Card>
          ))}
        </Grid>
        <Divider />
        <Text type="supporting" as="p">
          {fmt(c.nowLine, {projects: formatNumber(stats.publishedProjects), blocks: stats.byBlock.length, demo: stats.anyDemo ? c.demoSuffix : ''})}
        </Text>
      </Band>

      <Band>
        <SectionTitle eyebrow={c.targetsEyebrow} title={c.targetsTitle} description={c.targetsDescription} />
        <Banner status="info" title={c.targetsBannerTitle} description={c.targetsBannerText} />
        <Card padding={0}>
          <Table density="balanced">
            <TableHeader>
              <TableRow>
                <TableHeaderCell>{c.colMeasure}</TableHeaderCell>
                <TableHeaderCell>{c.colTarget}</TableHeaderCell>
                <TableHeaderCell>{c.colNote}</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {c.targets.map((row) => (
                <TableRow key={row.metric}>
                  <TableCell>{row.metric}</TableCell>
                  <TableCell>
                    <Badge variant="neutral" label={fmt(c.targetBadge, {value: row.target})} />
                  </TableCell>
                  <TableCell>
                    <Text type="supporting" size="sm">
                      {row.note}
                    </Text>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </Band>
    </VStack>
  );
}
