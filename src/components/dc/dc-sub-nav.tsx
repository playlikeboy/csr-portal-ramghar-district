'use client';

import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {
  RiDashboardLine,
  RiFileHistoryLine,
  RiFileList3Line,
  RiFundsLine,
  RiLineChartLine,
} from '@remixicon/react';
import {cx} from '@/utils/cx';

const DC_TABS = [
  {href: '/dc', label: 'Executive Overview', icon: RiDashboardLine, exact: true},
  {href: '/dc/funds', label: 'Funds & Sanctions', icon: RiFundsLine, exact: false},
  {href: '/dc/monitoring', label: 'Monitoring', icon: RiLineChartLine, exact: false},
  {href: '/dc/register', label: 'Master Register', icon: RiFileList3Line, exact: false},
  {href: '/dc/legacy', label: 'Past Years & Docs', icon: RiFileHistoryLine, exact: false},
] as const;

/** Quick horizontal navigation bar across all DC Executive Office routes. */
export function DcSubNav() {
  const pathname = usePathname() ?? '';
  return (
    <nav
      data-tour="dash-subnav"
      aria-label="DC Executive sections"
      className="flex min-w-0 items-center gap-1 overflow-x-auto border border-border-button-default bg-background-primary-default p-1 shadow-2xs [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      {DC_TABS.map((item) => {
        const Icon = item.icon;
        const active = item.exact ? pathname === item.href : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={cx(
              'inline-flex shrink-0 items-center gap-2 px-3.5 py-2 text-body-2-medium whitespace-nowrap transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring',
              active
                ? 'bg-portal-active text-portal-navy-foreground shadow-2xs'
                : 'text-text-secondary hover:bg-portal-surface-tint hover:text-text-primary dark:hover:bg-background-secondary-default',
            )}
          >
            <Icon className={cx('size-4 shrink-0 transition-transform', active ? 'text-portal-navy-foreground' : 'text-foreground-icon-tertiary')} aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
