'use client';

import {useMemo, useState} from 'react';
import Link from 'next/link';
import {ApproveProject} from '@/components/admin/approve-project';
import {FrozenChip} from '@/components/admin/frozen';
import {ProjectActions} from '@/components/admin/project-actions';
import {SearchField} from '@/components/base/search-field/search-field';
import {EmptyStateCard, ProjectStatusBadge} from '@/components/ui/common';
import {ListPagination, usePagedList} from '@/components/ui/list-pagination';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
import {formatDate, formatINRCompact, formatINRDifference, formatNumber} from '@/lib/format';
import type {ProjectPowers} from '@/server/rbac';
import type {ProjectRow} from '@/server/services/direct-projects';

const MONEY = 'whitespace-nowrap font-mono tabular-nums';

/** Every project with its money. The action column shows only for roles that may change projects. */
export function ProjectsTable({projects, powers}: {projects: ProjectRow[]; powers?: ProjectPowers}) {
  const [search, setSearch] = useState('');
  const found = useMemo(() => {
    const words = search.trim().toLowerCase();
    return words ? projects.filter((p) => `${p.title} ${p.referenceNumber} ${p.blockName} ${p.financialYear ?? ''}`.toLowerCase().includes(words)) : projects;
  }, [projects, search]);
  const paged = usePagedList(found, 20);
  const headers = ['Project', ...(powers ? ['Actions'] : []), 'Sanctioned', 'Released', 'Yet to release', 'Beneficiaries'];

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <SearchField
        aria-label="Find a project"
        placeholder="Find by name, number, block or year"
        value={search}
        onChange={setSearch}
        onClear={() => setSearch('')}
        shape="rounded"
        className="w-full sm:max-w-md"
      />
      {found.length === 0 ? (
        <EmptyStateCard title="No project matches" />
      ) : (
        <SimpleTable ariaLabel="Projects" headers={headers}>
          {paged.items.map((p) => (
            <SimpleRow key={p.id}>
              <SimpleCell className="max-w-40 min-w-40 sm:max-w-sm sm:min-w-64">
                <Link href={`/admin/projects/${p.id}`} className="font-medium text-text-primary hover:text-portal-active hover:underline">
                  {p.title}
                </Link>
                <p className="text-caption-1-regular text-text-tertiary tabular-nums">{[p.referenceNumber, p.blockName, p.financialYear ? `FY ${p.financialYear}` : null].filter(Boolean).join(' · ')}</p>
                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <ProjectStatusBadge status={p.status} />
                  {p.isFrozen ? <FrozenChip /> : null}
                </div>
              </SimpleCell>
              {powers ? (
                <SimpleCell>
                  <div className="flex items-center gap-1.5">
                    <ApproveProject id={p.id} name={p.title} status={p.status} isFrozen={p.isFrozen} powers={powers} />
                    <ProjectActions id={p.id} name={p.title} isFrozen={p.isFrozen} isDirect={p.isHistorical} powers={powers} isCompact />
                  </div>
                </SimpleCell>
              ) : null}
              <SimpleCell align="end" className={MONEY}>
                {p.isSanctioned ? formatINRCompact(p.sanctioned) : <span className="text-text-tertiary">{formatINRCompact(p.sanctioned)} est.</span>}
              </SimpleCell>
              <SimpleCell align="end" className={MONEY}>
                {p.isSanctioned ? formatINRCompact(p.released) : '—'}
                {p.isSanctioned && p.releasedDate ? <p className="text-caption-1-regular text-text-tertiary">{formatDate(p.releasedDate)}</p> : null}
              </SimpleCell>
              <SimpleCell align="end" className={`${MONEY} font-semibold text-portal-kpi-accent`}>
                {p.isSanctioned ? formatINRDifference(p.sanctioned, p.released) : '—'}
              </SimpleCell>
              <SimpleCell align="end" className="tabular-nums">
                {p.targetBeneficiaries === null ? '—' : formatNumber(p.targetBeneficiaries)}
              </SimpleCell>
            </SimpleRow>
          ))}
        </SimpleTable>
      )}
      <ListPagination page={paged.page} totalPages={paged.totalPages} total={paged.total} pageSize={paged.pageSize} onChange={paged.setPage} />
    </div>
  );
}
