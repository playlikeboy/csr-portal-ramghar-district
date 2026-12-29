import type {ReactNode} from 'react';
import Link from 'next/link';
import {ReportDownloadButton} from '@/components/public/report-download-button';
import {PortalPanel} from '@/components/ui/common';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';

const FORMATS = [
  {key: 'pdf', label: 'PDF'},
  {key: 'xlsx', label: 'Excel'},
  {key: 'csv', label: 'CSV'},
] as const;

export interface ReportRow {
  key: string;
  /** First cell, with an optional link. */
  name: string;
  href?: string;
  cells: ReactNode[];
}

/** One public report: its live rows, then the same report as a file. */
export function ReportPanel({
  reportKey,
  title,
  headers,
  rows,
  more,
  className,
}: {
  reportKey: string;
  title: string;
  headers: string[];
  rows: ReportRow[];
  more?: {href: string; label: string};
  className?: string;
}) {
  return (
    <PortalPanel title={title} padding="none" className={className}>
      <SimpleTable ariaLabel={title} headers={headers} className="border-0 shadow-none">
        {rows.map((row) => (
          <SimpleRow key={row.key}>
            <SimpleCell>
              {row.href ? (
                <Link href={row.href} className="font-medium text-accent-600 hover:underline">
                  {row.name}
                </Link>
              ) : (
                row.name
              )}
            </SimpleCell>
            {row.cells.map((cell, i) => (
              <SimpleCell key={headers[i + 1]}>{cell}</SimpleCell>
            ))}
          </SimpleRow>
        ))}
      </SimpleTable>
      <div className="flex flex-wrap items-center gap-2 border-t border-separator-border p-3 sm:px-4">
        <div role="group" aria-label={title} className="flex flex-wrap items-center gap-2">
          {FORMATS.map((f) => (
            <ReportDownloadButton
              key={f.key}
              href={`/api/reports/public?report=${reportKey}&format=${f.key}`}
              variant={f.key === 'pdf' ? 'primary' : 'secondary'}
              label={f.label}
            />
          ))}
        </div>
        {more ? (
          <Link href={more.href} className="ms-auto text-body-2-semibold text-portal-active hover:underline">
            {more.label}
          </Link>
        ) : null}
      </div>
    </PortalPanel>
  );
}
