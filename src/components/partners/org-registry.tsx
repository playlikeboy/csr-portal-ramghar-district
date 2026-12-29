import 'server-only';
import Link from 'next/link';
import {RankedBars} from '@/components/monitoring/charts';
import {DemoTag, EmptyStateCard, KpiTile, PageHeader, SurfaceCard, ToneChip} from '@/components/ui/common';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
import {SECTOR_META, VERIFICATION_LABEL, formatDate} from '@/lib/format';
import {ORG_TYPE_LABEL, ORG_TYPES_BY_KIND, toEditableOrganization} from '@/lib/org-types';
import type {Actor} from '@/server/authz';
import type {Sector} from '@/server/db/schema';
import {can} from '@/server/rbac';
import {listBlocks} from '@/server/services/department';
import {listOrganizationsWithStats, type OrgKind} from '@/server/services/org-admin';
import {FilterBar} from './filter-bar';
import {AddOrganizationButton, OrganizationActions} from './org-record-form';
import {Paginator} from './paginator';
import {facetCounts, getMany, getOne, getPage, matchesAny, overlaps, paginate, PAGE_SIZE, textMatch, withParams, type SearchParams} from './params';

/** Organization registry with deep URL filters, facet counts, KPIs and drill-down. Shared by corporates and agencies. */
export async function OrgRegistry({actor, kind, sp}: {actor: Actor; kind: OrgKind; sp: SearchParams}) {
  const base = kind === 'CORPORATE' ? '/admin/corporates' : '/admin/implementing-agencies';
  const [all, blockRows] = await Promise.all([listOrganizationsWithStats(kind), listBlocks()]);
  const blocks = blockRows.map((b) => b.name);
  const canManage = can(actor.role, 'org.manage');
  const f = {
    q: getOne(sp, 'q'),
    verification: getMany(sp, 'verification'),
    type: getMany(sp, 'type'),
    sector: getMany(sp, 'sector'),
    block: getMany(sp, 'block'),
    engagement: getMany(sp, 'engagement'),
  };
  const engagementOf = (o: (typeof all)[number]) =>
    [
      o.projectCount > 0 ? 'ACTIVE_PARTNER' : o.partnershipCount > 0 ? 'PAST_PARTNER' : null,
      o.openInterestCount > 0 ? 'OPEN_INTEREST' : null,
      o.projectCount === 0 && o.interestCount === 0 && o.partnershipCount === 0 ? 'NOT_ENGAGED' : null,
    ].filter(Boolean) as string[];

  const pass = (o: (typeof all)[number], skip?: keyof typeof f) =>
    (skip === 'q' || textMatch(f.q, o.legalName, o.displayName, o.cin, o.crn, o.csrContactName)) &&
    (skip === 'verification' || matchesAny(o.verificationStatus, f.verification)) &&
    (skip === 'type' || matchesAny(o.organizationType, f.type)) &&
    (skip === 'sector' || overlaps(o.sectorsOfInterest, f.sector)) &&
    (skip === 'block' || overlaps(o.blockPreferences, f.block)) &&
    (skip === 'engagement' || overlaps(engagementOf(o), f.engagement));

  const rows = all.filter((o) => pass(o));
  const fc = (key: keyof typeof f, pick: (o: (typeof all)[number]) => string | string[] | null) =>
    facetCounts(
      all.filter((o) => pass(o, key)),
      pick,
    );
  const vCounts = fc('verification', (o) => o.verificationStatus);
  const tCounts = fc('type', (o) => o.organizationType);
  const sCounts = fc('sector', (o) => o.sectorsOfInterest);
  const bCounts = fc('block', (o) => o.blockPreferences);
  const eCounts = fc('engagement', engagementOf);
  const {items, page, totalItems} = paginate(rows, getPage(sp));

  const verified = rows.filter((o) => o.verificationStatus === 'VERIFIED').length;
  const pending = rows.filter((o) => o.verificationStatus === 'PENDING' || o.verificationStatus === 'IN_REVIEW').length;
  const engaged = rows.filter((o) => o.projectCount + o.interestCount + o.partnershipCount > 0).length;
  const sectorDemand = Object.entries(facetCounts(rows, (o) => o.sectorsOfInterest))
    .sort((a, b) => b[1] - a[1])
    .map(([k, v]) => ({label: SECTOR_META[k as Sector]?.label ?? k, value: v, href: withParams(base, sp, {sector: k})}));

  const noun = kind === 'CORPORATE' ? 'companies' : 'implementing agencies';
  const filtersActive = Boolean(f.q || f.verification.length || f.type.length || f.sector.length || f.block.length || f.engagement.length);

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5">
      <PageHeader
        title={kind === 'CORPORATE' ? 'Corporate partners' : 'Implementing agencies'}
        description={kind === 'CORPORATE' ? 'Companies, PSUs and foundations that give CSR.' : 'NGOs, trusts and Section 8 companies that carry out CSR projects.'}
        actions={canManage ? <AddOrganizationButton kind={kind} blocks={blocks} /> : undefined}
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: kind === 'CORPORATE' ? 'Corporates' : 'Implementing agencies'}]}
      />

      <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiTile label={`Registered ${noun}`} value={rows.length} definition="Matching the current filters." />
        <KpiTile label="Verified" value={verified} definition="Due diligence recorded with a source by the district team." />
        <KpiTile label="Pending / under review" value={pending} definition="Awaiting a verification decision." />
        <KpiTile label="Engaged" value={engaged} definition="With a project, an interest or a partnership." />
      </div>

      <FilterBar
        resultCount={rows.length}
        searchLabel="Search name, CIN, CRN or contact"
        facets={[
          {
            key: 'verification',
            label: 'Verification',
            options: Object.entries(VERIFICATION_LABEL).map(([value, m]) => ({value, label: m.label, count: vCounts[value] ?? 0})),
          },
          {
            key: 'type',
            label: 'Organization type',
            options: Object.entries(ORG_TYPE_LABEL)
              .filter(([k]) => (ORG_TYPES_BY_KIND[kind] as readonly string[]).includes(k))
              .map(([value, label]) => ({value, label, count: tCounts[value] ?? 0})),
          },
          {
            key: 'sector',
            label: 'Sector interest',
            options: Object.entries(SECTOR_META).map(([value, m]) => ({value, label: m.label, count: sCounts[value] ?? 0})),
          },
          {
            key: 'block',
            label: 'Block preference',
            options: blocks.map((b) => ({value: b, label: b, count: bCounts[b] ?? 0})),
          },
          {
            key: 'engagement',
            label: 'Engagement',
            options: [
              {value: 'ACTIVE_PARTNER', label: 'Has projects', count: eCounts.ACTIVE_PARTNER ?? 0},
              {value: 'PAST_PARTNER', label: 'Past partner', count: eCounts.PAST_PARTNER ?? 0},
              {value: 'OPEN_INTEREST', label: 'Open interest', count: eCounts.OPEN_INTEREST ?? 0},
              {value: 'NOT_ENGAGED', label: 'Not yet engaged', count: eCounts.NOT_ENGAGED ?? 0},
            ],
          },
        ]}
      />

      <SurfaceCard padding="none" className="min-w-0">
        {items.length === 0 ? (
          <div className="p-4">
            <EmptyStateCard
              title={all.length === 0 ? `No ${noun} registered yet` : `No ${noun} match these filters`}
              description={
                all.length === 0
                  ? 'They appear here once they register or are added.'
                  : filtersActive
                    ? 'Clear a filter to see more organizations.'
                    : 'Try another page of results.'
              }
            />
          </div>
        ) : (
          <div className="w-full min-w-0 overflow-x-auto">
          <SimpleTable headers={['Organization', 'Projects', 'Verification', 'Sectors', 'Interests', 'Partnerships', ...(canManage ? ['Actions'] : [])]}>
            {items.map((o) => {
              const v = VERIFICATION_LABEL[o.verificationStatus];
              return (
                <SimpleRow key={o.id}>
                  <SimpleCell>
                    <div className="flex max-w-44 flex-col gap-0.5 sm:max-w-none">
                      <Link href={`${base}/${o.id}`} className="text-body-medium text-text-brand hover:underline">
                        {o.legalName}
                      </Link>
                      <span className="text-caption-1-regular text-text-secondary">
                        {ORG_TYPE_LABEL[o.organizationType]}
                        {o.cin ? ` · CIN ${o.cin}` : ''}
                        {o.crn ? ` · CRN ${o.crn}` : ''}
                      </span>
                      {o.isDemo ? <DemoTag compact /> : null}
                    </div>
                  </SimpleCell>
                  <SimpleCell>
                    <Link href={`${base}/${o.id}`} className="text-body-2-medium text-text-brand hover:underline">
                      {o.projectCount}
                    </Link>
                  </SimpleCell>
                  <SimpleCell>
                    <div className="flex flex-col items-start gap-1">
                      <ToneChip tone={v.tone} label={v.label} />
                      {o.verifiedAt ? <span className="text-caption-1-regular text-text-secondary">{formatDate(o.verifiedAt)}</span> : null}
                    </div>
                  </SimpleCell>
                  <SimpleCell>
                    <div className="flex flex-wrap items-center gap-1">
                      {o.sectorsOfInterest.slice(0, 3).map((s) => (
                        <ToneChip
                          key={s}
                          tone={SECTOR_META[s as Sector]?.color ?? 'neutral'}
                          label={SECTOR_META[s as Sector]?.label ?? s}
                        />
                      ))}
                      {o.sectorsOfInterest.length > 3 ? (
                        <span className="text-caption-1-regular text-text-secondary">+{o.sectorsOfInterest.length - 3}</span>
                      ) : null}
                    </div>
                  </SimpleCell>
                  <SimpleCell>
                    <Link href={`/admin/partner-interests?org=${o.id}`} className="text-body-2-medium text-text-brand hover:underline">
                      {o.interestCount} ({o.openInterestCount} open)
                    </Link>
                  </SimpleCell>
                  <SimpleCell>
                    <Link href={`/admin/partnerships?org=${o.id}`} className="text-body-2-medium text-text-brand hover:underline">
                      {o.partnershipCount} ({o.activePartnershipCount} active)
                    </Link>
                  </SimpleCell>
                  {canManage ? (
                    <SimpleCell>
                      <OrganizationActions kind={kind} org={toEditableOrganization(o)} blocks={blocks} isCompact />
                    </SimpleCell>
                  ) : null}
                </SimpleRow>
              );
            })}
          </SimpleTable>
          </div>
        )}
      </SurfaceCard>

      {rows.length > 0 ? (
        <SurfaceCard className="min-w-0" title="Sector interest" subtitle={`Count of matching ${noun} interested in each sector. Click a bar to filter.`}>
          <RankedBars data={sectorDemand} />
        </SurfaceCard>
      ) : null}

      <Paginator page={page} totalItems={totalItems} pageSize={PAGE_SIZE} />
    </div>
  );
}
