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
      aria-label="DC Executive sections"
      className="flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-border-button-default bg-background-secondary-default p-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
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
              'inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-body-2-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring',
              active
                ? 'bg-background-primary-default text-text-primary shadow-2xs'
                : 'text-text-secondary hover:bg-background-primary-default/60 hover:text-text-primary',
            )}
          >
            <Icon className={cx('size-4 shrink-0', active ? 'text-accent-600' : 'text-foreground-icon-tertiary')} aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
