import type {ReactNode} from 'react';
import {cx} from '@/utils/cx';

/* Buttons at the end of a wide row stay in view while the rest scrolls sideways. */
const PINNED_ACTIONS =
  '[&_tr>:last-child]:sticky [&_tr>:last-child]:end-0 [&_tr>:last-child]:border-s [&_tr>:last-child]:border-separator-border [&_td:last-child]:bg-background-primary-default [&_th:last-child]:bg-portal-panel-header';

/** Server-safe BoardUI-styled table container with semantic tokens. A last column named "Actions" is pinned. */
export function SimpleTable({
  ariaLabel,
  headers,
  children,
  className,
}: {
  ariaLabel?: string;
  headers: ReactNode[];
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      role={ariaLabel ? 'region' : undefined}
      aria-label={ariaLabel}
      className={cx(
        'w-full min-w-0 max-w-full overflow-x-auto rounded-none border border-border-table bg-background-primary-default shadow-2xs',
        className,
      )}
    >
      <table className={cx('w-max min-w-full border-collapse text-start text-body-2-regular', headers.at(-1) === 'Actions' && PINNED_ACTIONS)}>
        <thead>
          <tr className="border-b border-border-table bg-portal-panel-header text-portal-panel-header-text">
            {headers.map((h, i) => (
              <th
                key={i}
                scope="col"
                className="px-3 py-3 text-start text-caption-1-semibold whitespace-nowrap text-portal-panel-header-text sm:px-4"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-separator-border">{children}</tbody>
      </table>
    </div>
  );
}

export function SimpleRow({children, className}: {children: ReactNode; className?: string}) {
  return (
    <tr
      className={cx(
        'group transition-colors duration-150 hover:bg-portal-surface-tint/70 dark:hover:bg-background-secondary-default/80',
        className,
      )}
    >
      {children}
    </tr>
  );
}

export function SimpleCell({
  children,
  className,
  align = 'start',
}: {
  children: ReactNode;
  className?: string;
  align?: 'start' | 'end';
}) {
  return (
    <td className={cx('px-3 py-3.5 align-middle text-text-primary break-words sm:px-4', align === 'end' && 'text-end', className)}>
      {children}
    </td>
  );
}
