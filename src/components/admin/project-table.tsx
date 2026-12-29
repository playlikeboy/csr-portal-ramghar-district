import Link from 'next/link';
import {EmptyStateCard, ProjectStatusBadge} from '@/components/ui/common';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
import {SectorBadge} from '@/components/public/blocks';
import {FrozenChip} from './frozen';
import {ProjectActions} from './project-actions';
import type {ProjectPowers} from '@/server/rbac';
import type {ProjectListRow} from '@/server/services/project-queries';
import {formatDate, formatINRCompact, formatNumber, READINESS_LABEL} from '@/lib/format';

export function ProjectTable({
  rows,
  hrefFor,
  emptyTitle = 'No projects match these filters',
  emptyDescription = 'Try removing a filter or widening the budget range.',
  showDepartment = true,
  powers,
}: {
  rows: ProjectListRow[];
  hrefFor: string;
  emptyTitle?: string;
  emptyDescription?: string;
  showDepartment?: boolean;
  /** Adds edit, freeze and delete to each row. */
  powers?: ProjectPowers;
}) {
  if (rows.length === 0) return <EmptyStateCard title={emptyTitle} description={emptyDescription} />;

  const headers = ['Project', ...(powers ? ['Actions'] : []), 'Sector', 'Location', ...(showDepartment ? ['Department'] : []), 'Status', 'Est. cost', 'Beneficiaries', 'Updated'];

  return (
    <SimpleTable headers={headers}>
      {rows.map((r) => (
        <SimpleRow key={r.id}>
          <SimpleCell>
            <div className="flex flex-col gap-0.5">
              <Link href={`${hrefFor}${r.id}`} className="font-medium text-accent-600 hover:underline">
                {r.title}
              </Link>
              <div className="flex flex-wrap items-center gap-1.5 text-caption-1-regular text-text-tertiary">
                <span className="font-mono tabular-nums">{r.referenceNumber}</span>
                <span>· {READINESS_LABEL[r.readinessStatus] ?? r.readinessStatus}</span>
                {r.isFrozen ? <FrozenChip /> : null}
              </div>
            </div>
          </SimpleCell>
          {powers ? (
            <SimpleCell>
              <ProjectActions id={r.id} name={r.title} isFrozen={r.isFrozen} powers={powers} isCompact />
            </SimpleCell>
          ) : null}
          <SimpleCell>
            <SectorBadge sector={r.sector} />
          </SimpleCell>
          <SimpleCell>
            <div className="flex flex-col">
              <span>{r.blockName}</span>
              <span className="text-caption-1-regular text-text-tertiary">{[r.panchayat, r.village].filter(Boolean).join(' · ') || '—'}</span>
            </div>
          </SimpleCell>
          {showDepartment ? (
            <SimpleCell>
              <span>{r.departmentShortName ?? r.departmentName}</span>
            </SimpleCell>
          ) : null}
          <SimpleCell>
            <ProjectStatusBadge status={r.status} />
          </SimpleCell>
          <SimpleCell align="end">
            <span className="font-mono tabular-nums">{formatINRCompact(r.estimatedBudget)}</span>
          </SimpleCell>
          <SimpleCell align="end">
            <span className="font-mono tabular-nums">{formatNumber(r.targetBeneficiaries)}</span>
          </SimpleCell>
          <SimpleCell>
            <span className="text-caption-1-regular text-text-secondary">{formatDate(r.updatedAt)}</span>
          </SimpleCell>
        </SimpleRow>
      ))}
    </SimpleTable>
  );
}
