import type {Metadata} from 'next';
import Link from 'next/link';
import {asc, count, isNull} from 'drizzle-orm';
import {DeleteUnitButton, UnitEditor, type UnitValue} from '@/components/reports/master-data';
import {AlertBanner, PageHeader, SurfaceCard, ToneChip} from '@/components/ui/common';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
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

  return (
    <div className="mx-auto flex max-w-7xl flex-col gap-5 p-4 sm:p-6">
      <PageHeader
        title="Blocks, panchayats and villages"
        description="Administrative geography used for project location, filters and the district map. Each record shows whether it has been verified against an official source."
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Blocks'}]}
        actions={<UnitEditor defaults={{unitType: 'BLOCK'}} parents={[]} triggerLabel="Add block" triggerVariant="primary" />}
      />

      {unverified ? (
        <AlertBanner
          tone="warning"
          title={`${unverified} of ${blocks.length} blocks are not yet verified`}
          description="Check names, codes and centroids against the LGD directory or district records, then mark them verified with the source."
        />
      ) : null}

      {blocks.map((b) => {
        const ps = panchayats.filter((p) => p.parentId === b.id);
        return (
          <SurfaceCard key={b.id}>
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-headline-medium text-text-primary">
                    {b.name}
                    {b.nameHi ? ` · ${b.nameHi}` : ''}
                  </h2>
                  <VerifiedBadge u={b} />
                  <Link href={`/admin/analytics?dim=block&path=${encodeURIComponent(b.name)}`} className="text-body-2-medium text-text-brand hover:underline">
                    {pc.get(b.id) ?? 0} projects
                  </Link>
                </div>
                <div className="flex items-center gap-2">
                  <UnitEditor value={toValue(b)} parents={[]} />
                  <UnitEditor
                    defaults={{unitType: 'PANCHAYAT', parentId: b.id}}
                    parents={blockOpts}
                    triggerLabel="Add panchayat"
                    triggerVariant="secondary"
                  />
                </div>
              </div>
              <p className="text-caption-1-regular text-text-secondary">
                {b.officialCode ? `Code ${b.officialCode} · ` : ''}
                {b.centroidLat && b.centroidLng ? `Centroid ${b.centroidLat.toFixed(4)}, ${b.centroidLng.toFixed(4)} · ` : ''}
                Source: {b.source ?? 'not recorded'}
              </p>
              {ps.length ? (
                <SimpleTable headers={['Panchayat', 'Villages', 'Record', 'Actions']}>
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
                </SimpleTable>
              ) : (
                <p className="text-body-2-regular text-text-secondary">
                  No panchayats recorded yet. Projects still record panchayat and village as text.
                </p>
              )}
            </div>
          </SurfaceCard>
        );
      })}
    </div>
  );
}
