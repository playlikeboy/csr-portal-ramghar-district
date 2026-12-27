import type {Metadata} from 'next';
import Link from 'next/link';
import {asc, count, isNull} from 'drizzle-orm';
import {DeleteUnitButton, UnitEditor, type UnitValue} from '@/components/reports/master-data';
import {AlertBanner, PageHeader, SurfaceCard, ToneChip} from '@/components/ui/common';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
import {PagedTable} from '@/components/ui/list-pagination';
import {requirePageActor} from '@/server/authz';
import {getDb, schema} from '@/server/db';

export const metadata: Metadata = {title: 'Blocks and villages'};

type Unit = typeof schema.administrativeUnit.$inferSelect;
const toValue = (u: Unit): UnitValue => ({
  id: u.id,
  unitType: u.unitType as UnitValue['unitType'],
  parentId: u.parentId,
  name: u.name,
  nameHi: u.nameHi,
  officialCode: u.officialCode,
  centroidLat: u.centroidLat,
  centroidLng: u.centroidLng,
  isVerified: u.isVerified,
  source: u.source,
});

function VerifiedBadge({u}: {u: Unit}) {
  return u.isVerified ? <ToneChip label="Verified" tone="green" /> : <ToneChip label="Unverified" tone="orange" />;
}

export default async function BlocksPage() {
  await requirePageActor({workspace: 'admin', permission: 'master.manage', next: '/admin/blocks'});
  const db = getDb();
  const [units, projectCounts] = await Promise.all([
    db.select().from(schema.administrativeUnit).orderBy(asc(schema.administrativeUnit.name)),
    db.select({id: schema.project.blockId, n: count()}).from(schema.project).where(isNull(schema.project.deletedAt)).groupBy(schema.project.blockId),
  ]);
  const pc = new Map(projectCounts.map((p) => [p.id, p.n]));
  const blocks = units.filter((u) => u.unitType === 'BLOCK');
  const panchayats = units.filter((u) => u.unitType === 'PANCHAYAT');
  const villages = units.filter((u) => u.unitType === 'VILLAGE');
  const unverified = blocks.filter((b) => !b.isVerified).length;
  const blockOpts = blocks.map((b) => ({value: b.id, label: b.name}));
  const blocksWithPanchayats = blocks.filter((b) => panchayats.some((p) => p.parentId === b.id));

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-7xl flex-col gap-5">
      <PageHeader
        title="Blocks, panchayats and villages"
        description="Administrative geography used for project location, filters and the district map."
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Blocks'}]}
        actions={
          <div className="flex max-w-full flex-wrap gap-2">
            <UnitEditor defaults={{unitType: 'BLOCK'}} parents={[]} triggerLabel="Add block" triggerVariant="primary" />
          </div>
        }
      />

      {unverified ? (
        <AlertBanner
          tone="warning"
          title={`${unverified} of ${blocks.length} blocks are not yet verified`}
          description="Check names, codes and centroids against the LGD directory or district records, then mark them verified with the source."
        />
      ) : null}

      <SurfaceCard padding="none" className="min-w-0">
        <div className="w-full min-w-0 overflow-x-auto">
        <SimpleTable headers={['Block', 'Projects', 'Panchayats', 'Record', 'Actions']}>
          {blocks.map((b) => {
            const ps = panchayats.filter((p) => p.parentId === b.id);
            return (
              <SimpleRow key={b.id}>
                <SimpleCell>
                  <div className="flex flex-col">
                    <span className="text-body-medium text-text-primary">
                      {b.name}
                      {b.nameHi ? ` · ${b.nameHi}` : ''}
                    </span>
                    <span className="text-caption-1-regular text-text-secondary">
                      {b.officialCode ? `Code ${b.officialCode} · ` : ''}
                      {b.centroidLat && b.centroidLng ? `Centroid ${b.centroidLat.toFixed(4)}, ${b.centroidLng.toFixed(4)}` : 'Centroid not recorded'}
                    </span>
                  </div>
                </SimpleCell>
                <SimpleCell className="tabular-nums">
                  <Link href={`/admin/analytics?dim=block&path=${encodeURIComponent(b.name)}`} className="text-text-brand hover:underline">
                    {pc.get(b.id) ?? 0}
                  </Link>
                </SimpleCell>
                <SimpleCell className="tabular-nums">{ps.length}</SimpleCell>
                <SimpleCell>
                  <VerifiedBadge u={b} />
                </SimpleCell>
                <SimpleCell align="end">
                  <div className="flex flex-wrap items-center justify-end gap-1.5">
                    <UnitEditor value={toValue(b)} parents={[]} />
                    <UnitEditor
                      defaults={{unitType: 'PANCHAYAT', parentId: b.id}}
                      parents={blockOpts}
                      triggerLabel="Add panchayat"
                      triggerVariant="secondary"
                    />
                  </div>
                </SimpleCell>
              </SimpleRow>
            );
          })}
        </SimpleTable>
        </div>
      </SurfaceCard>

      {blocksWithPanchayats.length === 0 ? (
        <p className="text-body-2-regular text-text-secondary">
          No panchayats are recorded yet. Projects can still store panchayat and village as text. Use Add panchayat on a block when the official list is ready.
        </p>
      ) : (
        blocksWithPanchayats.map((b) => {
          const ps = panchayats.filter((p) => p.parentId === b.id);
          return (
            <SurfaceCard key={b.id} title={`${b.name} panchayats`} className="min-w-0">
              <div className="w-full min-w-0 overflow-x-auto">
              <PagedTable headers={['Panchayat', 'Villages', 'Record', 'Actions']} pageSize={20}>
                {ps.map((p) => {
                  const vs = villages.filter((v) => v.parentId === p.id);
                  return (
                    <SimpleRow key={p.id}>
                      <SimpleCell>{p.name}</SimpleCell>
                      <SimpleCell className="text-body-2-regular text-text-secondary">
                        {vs.map((v) => v.name).join(', ') || '—'}
                      </SimpleCell>
                      <SimpleCell>
                        <VerifiedBadge u={p} />
                      </SimpleCell>
                      <SimpleCell align="end">
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <UnitEditor
                            defaults={{unitType: 'VILLAGE', parentId: p.id}}
                            parents={ps.map((x) => ({value: x.id, label: x.name}))}
                            triggerLabel="Add village"
                          />
                          <UnitEditor value={toValue(p)} parents={blockOpts} />
                          {vs.length === 0 ? <DeleteUnitButton id={p.id} name={p.name} /> : null}
                        </div>
                      </SimpleCell>
                    </SimpleRow>
                  );
                })}
              </PagedTable>
              </div>
            </SurfaceCard>
          );
        })
      )}
    </div>
  );
}
