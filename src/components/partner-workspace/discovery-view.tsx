import 'server-only';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Grid} from '@astryxdesign/core/Grid';
import {Card} from '@astryxdesign/core/Card';
import {Text} from '@astryxdesign/core/Text';
import {Link} from '@astryxdesign/core/Link';
import {Badge} from '@astryxdesign/core/Badge';
import {ProgressBar} from '@/components/ui/progress';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Button} from '@astryxdesign/core/Button';
import {Banner} from '@astryxdesign/core/Banner';
import {Section} from '@astryxdesign/core/Section';
import type {Actor} from '@/server/authz';
import {discoverProjects, parseDiscoveryFilters, type DiscoveryRow} from '@/server/services/partner';
import {PageHeader, ProjectStatusBadge, DemoTag} from '@/components/ui/common';
import {FilterBar} from '@/components/partners/filter-bar';
import {Paginator} from '@/components/partners/paginator';
import {DiscoveryControls} from './discovery-controls';
import {BookmarkButton} from './bookmark-button';
import {SECTOR_META, READINESS_LABEL, INTEREST_LABEL, formatINRCompact, formatNumber} from '@/lib/format';
import {STATUS_META} from '@/server/workflow';

function ProjectCard({row, basePath, canBookmark}: {row: DiscoveryRow; basePath: string; canBookmark: boolean}) {
  const cpb = row.targetBeneficiaries ? Number(row.estimatedBudget) / row.targetBeneficiaries : null;
  return (
    <Card>
      <VStack gap={3}>
        <HStack hAlign="between" vAlign="start" gap={2}>
          <HStack gap={1} wrap="wrap">
            <Badge variant={SECTOR_META[row.sector].color} label={SECTOR_META[row.sector].label} />
            <ProjectStatusBadge status={row.status} />
          </HStack>
          {canBookmark ? <BookmarkButton projectId={row.id} isSaved={row.isBookmarked} /> : null}
        </HStack>
        <VStack gap={1}>
          <Link href={`${basePath}/${row.id}`} isStandalone>
            <Text weight="semibold" size="lg">
              {row.title}
            </Text>
          </Link>
          <Text type="supporting" size="sm">
            {row.referenceNumber} · {row.village ? `${row.village}, ` : ''}
            {row.blockName} block · {row.departmentName}
          </Text>
        </VStack>
        <Text type="supporting" as="p" maxLines={3}>
          {row.needStatement}
        </Text>
        <Grid columns={3} gap={2}>
          <VStack gap={0}>
            <Text type="supporting" size="sm">
              Estimated cost
            </Text>
            <Text weight="semibold" hasTabularNumbers>
              {formatINRCompact(row.estimatedBudget)}
            </Text>
          </VStack>
          <VStack gap={0}>
            <Text type="supporting" size="sm">
              Beneficiaries
            </Text>
            <Text weight="semibold" hasTabularNumbers>
              {formatNumber(row.targetBeneficiaries)}
            </Text>
          </VStack>
          <VStack gap={0}>
            <Text type="supporting" size="sm">
              Cost / beneficiary
            </Text>
            <Text weight="semibold" hasTabularNumbers>
              {cpb ? formatINRCompact(cpb) : '—'}
            </Text>
          </VStack>
        </Grid>
        <ProgressBar
          label={`Match score: ${row.match.score} of 100`}
          value={row.match.score}
          hasValueLabel
          variant={row.match.score >= 70 ? 'success' : row.match.score >= 50 ? 'accent' : 'neutral'}
        />
        {row.match.reasons.length ? (
          <Text type="supporting" size="sm">
            {row.match.reasons.join(' · ')}
          </Text>
        ) : null}
        <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
          <HStack gap={1} wrap="wrap">
            <Badge label={READINESS_LABEL[row.readinessStatus] ?? row.readinessStatus} variant="neutral" />
            {row.ownInterestStatus ? <Badge variant="teal" label={`Your interest: ${INTEREST_LABEL[row.ownInterestStatus] ?? row.ownInterestStatus}`} /> : null}
            <DemoTag isDemo={row.isDemo} compact />
          </HStack>
          <Button size="sm" label="View details" href={`${basePath}/${row.id}`} />
        </HStack>
      </VStack>
    </Card>
  );
}

/** Shared project discovery for corporate users and implementing agencies. */
export async function DiscoveryView({
  actor,
  searchParams,
  basePath,
  title,
  description,
  forceSaved,
}: {
  actor: Actor;
  searchParams: Record<string, string | string[] | undefined>;
  basePath: string;
  title: string;
  description: string;
  forceSaved?: boolean;
}) {
  const f = parseDiscoveryFilters(searchParams);
  if (forceSaved) f.savedOnly = true;
  const res = await discoverProjects(actor, f);
  const canBookmark = actor.role === 'CORPORATE_USER' || actor.role === 'IMPLEMENTING_AGENCY_USER';
  const prefsSet = res.org.sectorsOfInterest.length > 0 || res.org.blockPreferences.length > 0;

  return (
    <Section variant="transparent" padding={6}>
      <VStack gap={5}>
        <PageHeader title={title} description={description} />
        {!prefsSet ? (
          <Banner
            status="info"
            title="Set your sectors and blocks to get better matches"
            description="Match scores use your sectors of interest, preferred blocks, project readiness and your typical contribution size."
            endContent={<Button size="sm" label="Update preferences" href={basePath.startsWith('/agency') ? '/agency/profile' : '/corporate/profile'} />}
          />
        ) : null}
        <Card variant="muted">
          <VStack gap={3}>
            <FilterBar
              searchLabel="Search projects"
              resultCount={res.total}
              facets={[
                {key: 'sector', label: 'Sector', options: res.facets.sector.map((x) => ({value: x.value, label: SECTOR_META[x.value as keyof typeof SECTOR_META]?.label ?? x.value, count: x.count}))},
                {key: 'block', label: 'Block', options: res.facets.block.map((x) => ({value: x.value, label: x.value, count: x.count}))},
                {key: 'readiness', label: 'Readiness', options: res.facets.readiness.map((x) => ({value: x.value, label: READINESS_LABEL[x.value] ?? x.value, count: x.count}))},
                {key: 'status', label: 'Stage', options: res.facets.status.map((x) => ({value: x.value, label: STATUS_META[x.value as keyof typeof STATUS_META]?.label ?? x.value, count: x.count}))},
              ]}
            />
            <DiscoveryControls showSaved={!forceSaved} />
          </VStack>
        </Card>
        <HStack gap={6} wrap="wrap">
          <Text type="supporting">
            Showing <Text weight="semibold">{res.total}</Text> of {res.totalAll} listed projects
          </Text>
          <Text type="supporting">
            Combined estimated cost <Text weight="semibold">{formatINRCompact(res.totals.estimatedBudget)}</Text>
          </Text>
          <Text type="supporting">
            Target beneficiaries <Text weight="semibold">{formatNumber(res.totals.beneficiaries)}</Text>
          </Text>
        </HStack>
        {res.rows.length === 0 ? (
          <EmptyState
            title={forceSaved ? 'No saved projects yet' : 'No projects match these filters'}
            description={forceSaved ? 'Use “Save” on any project to build a shortlist for your CSR committee.' : 'Try removing a filter or widening the cost range.'}
            actions={<Button label={forceSaved ? 'Discover projects' : 'Clear all filters'} href={basePath} variant="primary" />}
          />
        ) : (
          <Grid columns={{minWidth: 340, repeat: 'fill'}} gap={4}>
            {res.rows.map((r) => (
              <ProjectCard key={r.id} row={r} basePath={basePath} canBookmark={canBookmark} />
            ))}
          </Grid>
        )}
        <Paginator page={res.page} totalItems={res.total} pageSize={f.pageSize} />
        <Text type="supporting" size="sm" as="p">
          Listings are approved for discovery by the competent authority. A listing is not a confirmed partnership. Figures marked as demo are illustrative.
        </Text>
      </VStack>
    </Section>
  );
}
