'use client';

import {forwardRef, type AnchorHTMLAttributes} from 'react';
import {useSearchParams} from 'next/navigation';
import {ButtonGroup} from '@astryxdesign/core/ButtonGroup';
import {Button} from '@astryxdesign/core/Button';
import {ArrowDownTrayIcon} from '@heroicons/react/24/outline';
import {Icon} from '@astryxdesign/core/Icon';

/** Plain anchor so file downloads bypass client-side routing. */
export const DownloadAnchor = forwardRef<HTMLAnchorElement, AnchorHTMLAttributes<HTMLAnchorElement>>(function DownloadAnchor(props, ref) {
  return <a ref={ref} {...props} download />;
});

/**
 * PDF / Excel / CSV export of the current view. Carries the page's query string (filters, drill path)
 * to `endpoint`, plus any `extra` params.
 */
export function ExportButtons({endpoint, extra, formats = ['pdf', 'xlsx', 'csv'], size = 'sm', keepParams = true}: {endpoint: string; extra?: Record<string, string>; formats?: Array<'pdf' | 'xlsx' | 'csv'>; size?: 'sm' | 'md'; keepParams?: boolean}) {
  const sp = useSearchParams();
  const href = (format: string) => {
    const p = new URLSearchParams(keepParams ? sp.toString() : '');
    p.delete('page');
    for (const [k, v] of Object.entries(extra ?? {})) p.set(k, v);
    p.set('format', format);
    return `${endpoint}?${p.toString()}`;
  };
  const LABEL = {pdf: 'PDF', xlsx: 'Excel', csv: 'CSV'} as const;
  return (
    <ButtonGroup label="Export">
      {formats.map((f, i) => (
        <Button
          key={f}
          size={size}
          label={LABEL[f]}
          href={href(f)}
          as={DownloadAnchor}
          icon={i === 0 ? <Icon icon={ArrowDownTrayIcon} size="sm" /> : undefined}
          tooltip={`Download ${LABEL[f]} of this view`}
        />
      ))}
    </ButtonGroup>
  );
}
