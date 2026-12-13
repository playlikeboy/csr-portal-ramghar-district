'use client';

import {useSearchParams} from 'next/navigation';
import {RiDownloadLine} from '@remixicon/react';

/**
 * PDF / Excel / CSV export of the current view. Carries the page's query string (filters, drill path)
 * to `endpoint`, plus any `extra` params.
 */
export function ExportButtons({
  endpoint,
  extra,
  formats = ['pdf', 'xlsx', 'csv'],
  size = 'sm',
  keepParams = true,
}: {
  endpoint: string;
  extra?: Record<string, string>;
  formats?: Array<'pdf' | 'xlsx' | 'csv'>;
  size?: 'sm' | 'md';
  keepParams?: boolean;
}) {
  const sp = useSearchParams();
  const href = (format: string) => {
    const p = new URLSearchParams(keepParams ? sp.toString() : '');
    p.delete('page');
    for (const [k, v] of Object.entries(extra ?? {})) p.set(k, v);
    p.set('format', format);
    return `${endpoint}?${p.toString()}`;
  };
  const LABEL = {pdf: 'PDF', xlsx: 'Excel', csv: 'CSV'} as const;
  const pad = size === 'sm' ? 'h-8 px-2.5 text-body-2-medium' : 'h-9 px-3 text-body-medium';

  return (
    <div role="group" aria-label="Export" className="inline-flex items-center overflow-hidden rounded-lg border border-border-button-default bg-background-primary-default divide-x divide-border-button-default">
      {formats.map((f, i) => (
        <a
          key={f}
          href={href(f)}
          download
          title={`Download ${LABEL[f]} of this view`}
          className={`inline-flex items-center gap-1.5 text-text-primary transition-colors hover:bg-background-secondary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring ${pad}`}
        >
          {i === 0 ? <RiDownloadLine className="size-4 text-foreground-icon-secondary" aria-hidden /> : null}
          <span>{LABEL[f]}</span>
        </a>
      ))}
    </div>
  );
}
