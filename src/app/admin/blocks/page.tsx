import type {Metadata} from 'next';
import {asc, count, isNull} from 'drizzle-orm';
import {Layout, LayoutContent} from '@astryxdesign/core/Layout';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Card} from '@astryxdesign/core/Card';
import {Text} from '@astryxdesign/core/Text';
import {Heading} from '@astryxdesign/core/Heading';
import {Badge} from '@astryxdesign/core/Badge';
import {Link} from '@astryxdesign/core/Link';
import {Banner} from '@astryxdesign/core/Banner';
import {Table, TableHeader, TableBody, TableRow, TableCell, TableHeaderCell} from '@astryxdesign/core/Table';
import {requirePageActor} from '@/server/authz';
import {getDb, schema} from '@/server/db';
import {PageHeader} from '@/components/ui/common';
import {DeleteUnitButton, UnitEditor, type UnitValue} from '@/components/reports/master-data';

export const metadata: Metadata = {title: 'Blocks and villages'};

type Unit = typeof schema.administrativeUnit.$inferSelect;
const toValue = (u: Unit): UnitValue => ({id: u.id, unitType: u.unitType as UnitValue['unitType'], parentId: u.parentId, name: u.name, nameHi: u.nameHi, officialCode: u.officialCode, centroidLat: u.centroidLat, centroidLng: u.centroidLng, isVerified: u.isVerified, source: u.source});

function VerifiedBadge({u}: {u: Unit}) {
  return u.isVerified ? <Badge label="Verified" variant="green" /> : <Badge label="Unverified" variant="orange" />;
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
    <Layout
      height="auto"
      contentWidth={1280}
      content={
        <LayoutContent padding={6}>
          <VStack gap={5}>
            <PageHeader
              title="Blocks, panchayats and villages"
              description="Administrative geography used for project location, filters and the district map. Each record shows whether it has been verified against an official source."
              breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Blocks'}]}
              actions={<UnitEditor defaults={{unitType: 'BLOCK'}} parents={[]} triggerLabel="Add block" triggerVariant="primary" />}
            />
            {unverified ? <Banner status="warning" title={`${unverified} of ${blocks.length} blocks are not yet verified`} description="Check names, codes and centroids against the LGD directory or district records, then mark them verified with the source." /> : null}
            {blocks.map((b) => {
              const ps = panchayats.filter((p) => p.parentId === b.id);
              return (
                <Card key={b.id}>
                  <VStack gap={3}>
                    <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
                      <HStack gap={2} vAlign="center">
                        <Heading level={3}>
                          {b.name}
                          {b.nameHi ? ` · ${b.nameHi}` : ''}
                        </Heading>
                        <VerifiedBadge u={b} />
                        <Link href={`/admin/analytics?dim=block&path=${encodeURIComponent(b.name)}`}>{pc.get(b.id) ?? 0} projects</Link>
                      </HStack>
                      <HStack gap={1}>
                        <UnitEditor value={toValue(b)} parents={[]} />
                        <UnitEditor defaults={{unitType: 'PANCHAYAT', parentId: b.id}} parents={blockOpts} triggerLabel="Add panchayat" triggerVariant="secondary" />
                      </HStack>
                    </HStack>
                    <Text size="sm" type="supporting">
                      {b.officialCode ? `Code ${b.officialCode} · ` : ''}
                      {b.centroidLat && b.centroidLng ? `Centroid ${b.centroidLat.toFixed(4)}, ${b.centroidLng.toFixed(4)} · ` : ''}
                      Source: {b.source ?? 'not recorded'}
                    </Text>
                    {ps.length ? (
                      <Table density="compact">
                        <TableHeader>
                          <TableRow>
                            <TableHeaderCell>Panchayat</TableHeaderCell>
                            <TableHeaderCell>Villages</TableHeaderCell>
                            <TableHeaderCell>Record</TableHeaderCell>
                            <TableHeaderCell>{null}</TableHeaderCell>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {ps.map((p) => {
                            const vs = villages.filter((v) => v.parentId === p.id);
                            return (
                              <TableRow key={p.id}>
                                <TableCell>{p.name}</TableCell>
                                <TableCell>
                                  <Text size="sm">{vs.map((v) => v.name).join(', ') || '—'}</Text>
                                </TableCell>
                                <TableCell>
                                  <VerifiedBadge u={p} />
                                </TableCell>
                                <TableCell>
                                  <HStack gap={1} hAlign="end">
                                    <UnitEditor defaults={{unitType: 'VILLAGE', parentId: p.id}} parents={ps.map((x) => ({value: x.id, label: x.name}))} triggerLabel="Add village" />
                                    <UnitEditor value={toValue(p)} parents={blockOpts} />
                                    {vs.length === 0 ? <DeleteUnitButton id={p.id} name={p.name} /> : null}
                                  </HStack>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    ) : (
                      <Text size="sm" type="supporting">
                        No panchayats recorded yet. Projects still record panchayat and village as text.
                      </Text>
                    )}
                  </VStack>
                </Card>
              );
            })}
          </VStack>
        </LayoutContent>
      }
    />
  );
}
