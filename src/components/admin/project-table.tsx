/** Dense project table (server-component safe, Table children mode). */
import {Table, TableHeader, TableBody, TableRow, TableCell, TableHeaderCell} from '@astryxdesign/core/Table';
import {Link} from '@astryxdesign/core/Link';
import {Text} from '@astryxdesign/core/Text';
import {Badge} from '@astryxdesign/core/Badge';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import type {ProjectListRow} from '@/server/services/project-queries';
import {formatDate, formatINRCompact, formatNumber, READINESS_LABEL, SECTOR_META} from '@/lib/format';
import {ProjectStatusBadge} from '@/components/ui/common';

export function ProjectTable({
  rows,
  hrefFor,
  emptyTitle = 'No projects match these filters',
  emptyDescription = 'Try removing a filter or widening the budget range.',
  showDepartment = true,
}: {
  rows: ProjectListRow[];
  /** Base path; the project id is appended (e.g. "/admin/projects/"). */
  hrefFor: string;
  emptyTitle?: string;
  emptyDescription?: string;
  showDepartment?: boolean;
}) {
  if (rows.length === 0) return <EmptyState title={emptyTitle} description={emptyDescription} />;
  return (
    <Table density="compact" hasHover verticalAlign="top">
      <TableHeader>
        <TableRow>
          <TableHeaderCell>Project</TableHeaderCell>
          <TableHeaderCell>Sector</TableHeaderCell>
          <TableHeaderCell>Location</TableHeaderCell>
          {showDepartment ? <TableHeaderCell>Department</TableHeaderCell> : null}
          <TableHeaderCell>Status</TableHeaderCell>
          <TableHeaderCell>Est. cost</TableHeaderCell>
          <TableHeaderCell>Beneficiaries</TableHeaderCell>
          <TableHeaderCell>Updated</TableHeaderCell>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((r) => (
          <TableRow key={r.id}>
            <TableCell>
              <VStack gap={0.5}>
                <Link href={`${hrefFor}${r.id}`}>{r.title}</Link>
                <HStack gap={1} wrap="wrap" vAlign="center">
                  <Text type="supporting" size="sm" hasTabularNumbers>
                    {r.referenceNumber}
                  </Text>
                  <Text type="supporting" size="sm">
                    · {READINESS_LABEL[r.readinessStatus] ?? r.readinessStatus}
                  </Text>
                  {r.isDemo ? <Badge variant="orange" label="Demo" /> : null}
                </HStack>
              </VStack>
            </TableCell>
            <TableCell>
              <Badge variant={SECTOR_META[r.sector].color} label={SECTOR_META[r.sector].label} />
            </TableCell>
            <TableCell>
              <VStack gap={0.5}>
                <Text size="sm">{r.blockName}</Text>
                <Text type="supporting" size="sm">
                  {[r.panchayat, r.village].filter(Boolean).join(' · ') || '—'}
                </Text>
              </VStack>
            </TableCell>
            {showDepartment ? (
              <TableCell>
                <Text size="sm">{r.departmentShortName ?? r.departmentName}</Text>
              </TableCell>
            ) : null}
            <TableCell>
              <ProjectStatusBadge status={r.status} />
            </TableCell>
            <TableCell>
              <Text size="sm" hasTabularNumbers>
                {formatINRCompact(r.estimatedBudget)}
              </Text>
            </TableCell>
            <TableCell>
              <Text size="sm" hasTabularNumbers>
                {formatNumber(r.targetBeneficiaries)}
              </Text>
            </TableCell>
            <TableCell>
              <Text type="supporting" size="sm">
                {formatDate(r.updatedAt)}
              </Text>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
