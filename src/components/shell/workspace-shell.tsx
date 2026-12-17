'use client';

import {useState, type ReactNode} from 'react';
import Link from 'next/link';
import {usePathname, useRouter} from 'next/navigation';
import {
  RiCloseLine,
  RiGlobeLine,
  RiLogoutBoxRLine,
  RiMenuLine,
  RiNotification3Line,
  RiQuestionLine,
  RiSideBarLine,
  RiUser3Line,
} from '@remixicon/react';
import {Avatar} from '@/components/base/avatar/avatar';
import {Counter} from '@/components/base/badges/counter';
import {Button} from '@/components/base/buttons/button';
import {ScrollFade, useScrollFade} from '@/components/foundations/scroll-fade/scroll-fade';
import {ThemeToggle} from '@/components/application/theme/theme-toggle';
import {LanguageNavItem} from '@/components/i18n/language-switcher';
import {openGuide} from '@/components/guide/guide-events';
import {authClient} from '@/lib/auth-client';
import type {NavSection} from '@/lib/nav';
import {useT} from '@/lib/i18n/client';
import {cx} from '@/utils/cx';
import {BrandMark} from './brand-mark';
import {NAV_ICONS} from './icons';

export interface WorkspaceShellProps {
  workspaceLabel: string;
  sections: NavSection[];
  userName: string;
  roleLabel: string;
  unreadCount: number;
  isDemo: boolean;
  profileHref?: string;
  children: ReactNode;
}

function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('') || 'U';
}

function SidebarContent({
  workspaceLabel,
  sections,
  userName,
  roleLabel,
  unreadCount,
  profileHref,
  collapsed,
  mobile,
  onToggleCollapse,
  onCloseMobile,
}: WorkspaceShellProps & {
  collapsed: boolean;
  mobile: boolean;
  onToggleCollapse?: () => void;
  onCloseMobile?: () => void;
}) {
  const pathname = usePathname() ?? '';
  const router = useRouter();
  const t = useT();
  const navFade = useScrollFade();

  const isActive = (href: string) =>
    pathname === href ||
    (href.split('/').length > 2 &&
      pathname.startsWith(`${href}/`) &&
      !sections.some((s) => s.items.some((i) => i.href !== href && i.href.startsWith(href) && pathname.startsWith(i.href))));

  const handleSignOut = async () => {
    await authClient.signOut();
    router.push('/login');
    router.refresh();
  };

  return (
    <aside
      className={cx(
        'flex h-full flex-col justify-between rounded-none border border-border-button-default bg-background-secondary-default p-2 shadow-xs transition-[width] duration-300 ease-in-out',
        collapsed && !mobile ? 'w-[68px]' : 'w-[264px]',
      )}
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-1.5 py-1.5">
        <Link
          href="/"
          onClick={onCloseMobile}
          className={cx(
            'flex min-w-0 items-center gap-2.5 rounded-none outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring',
            collapsed && !mobile && 'justify-center',
          )}
        >
          <BrandMark size={28} />
          {(!collapsed || mobile) && (
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-body-medium text-text-primary">{t.common.brand}</span>
              <span className="truncate text-caption-1-regular text-text-tertiary">{workspaceLabel}</span>
            </div>
          )}
        </Link>
        {mobile ? (
          <Button variant="ghost" size="small" iconOnly leadingIcon={RiCloseLine} aria-label="Close navigation" onClick={onCloseMobile} />
        ) : (
          <Button
            variant="ghost"
            size="small"
            iconOnly
            leadingIcon={RiSideBarLine}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={onToggleCollapse}
          />
        )}
      </div>

      {/* Scrollable workspace sections */}
      <div className="relative flex min-h-0 flex-1 flex-col pt-2">
        <nav onScroll={navFade.onScroll} aria-label={workspaceLabel} className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-1 pb-2">
          {sections.map((section) => (
            <div key={section.title} className="flex flex-col gap-0.5">
              {(!collapsed || mobile) && (
                <div className="px-2 py-1 text-caption-1-semibold uppercase tracking-wide text-text-tertiary">
                  {section.title}
                </div>
              )}
              {section.items.map((item) => {
                const Icon = NAV_ICONS[item.icon];
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onCloseMobile}
                    title={collapsed && !mobile ? item.label : undefined}
                    className={cx(
                      'flex items-center gap-2.5 rounded-none px-2.5 py-2 text-body-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring',
                      active
                        ? 'bg-background-primary-default text-text-primary shadow-2xs'
                        : 'text-text-secondary hover:bg-background-tertiary-default hover:text-text-primary',
                      collapsed && !mobile && 'justify-center px-0',
                    )}
                  >
                    <Icon className={cx('size-4.5 shrink-0', active ? 'text-accent-600' : 'text-foreground-icon-secondary')} aria-hidden />
                    {(!collapsed || mobile) && <span className="truncate">{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <ScrollFade progress={navFade.progress} surfaceClassName="from-background-secondary-default" />
      </div>

      {/* Footer utility links & user */}
      <div className="flex flex-col gap-0.5 border-t border-separator-border pt-2">
        <Link
          href="/notifications"
          onClick={onCloseMobile}
          title={collapsed && !mobile ? t.workspace.notifications : undefined}
          className={cx(
            'flex items-center justify-between gap-2 rounded-none px-2.5 py-2 text-body-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring',
            pathname === '/notifications'
              ? 'bg-background-primary-default text-text-primary shadow-2xs'
              : 'text-text-secondary hover:bg-background-tertiary-default hover:text-text-primary',
            collapsed && !mobile && 'justify-center px-0',
          )}
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <RiNotification3Line className="size-4.5 shrink-0 text-foreground-icon-secondary" aria-hidden />
            {(!collapsed || mobile) && <span className="truncate">{t.workspace.notifications}</span>}
          </span>
          {(!collapsed || mobile) && unreadCount > 0 ? <Counter color="primary">{unreadCount}</Counter> : null}
        </Link>

        <button
          type="button"
          onClick={() => {
            onCloseMobile?.();
            openGuide();
          }}
          title={collapsed && !mobile ? 'Quick tour' : undefined}
          className={cx(
            'flex w-full cursor-pointer items-center gap-2.5 rounded-none px-2.5 py-2 text-start text-body-medium text-text-secondary transition-colors hover:bg-background-tertiary-default hover:text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring',
            collapsed && !mobile && 'justify-center px-0',
          )}
        >
          <RiQuestionLine className="size-4.5 shrink-0 text-foreground-icon-secondary" aria-hidden />
          {(!collapsed || mobile) && <span className="truncate">Quick tour</span>}
        </button>

        <Link
          href="/"
          onClick={onCloseMobile}
          title={collapsed && !mobile ? t.workspace.publicPortal : undefined}
          className={cx(
            'flex items-center gap-2.5 rounded-none px-2.5 py-2 text-body-medium text-text-secondary transition-colors hover:bg-background-tertiary-default hover:text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring',
            collapsed && !mobile && 'justify-center px-0',
          )}
        >
          <RiGlobeLine className="size-4.5 shrink-0 text-foreground-icon-secondary" aria-hidden />
          {(!collapsed || mobile) && <span className="truncate">{t.workspace.publicPortal}</span>}
        </Link>

        <LanguageNavItem collapsed={collapsed && !mobile} />
        <ThemeToggle collapsed={collapsed && !mobile} />

        <Link
          href={profileHref ?? '/account'}
          onClick={onCloseMobile}
          title={collapsed && !mobile ? `${userName} · ${roleLabel} (Account & MFA)` : 'Open account settings, password & MFA QR'}
          className={cx(
            'mt-1 flex items-center gap-2.5 rounded-none border border-border-button-default bg-background-primary-default p-2 transition-colors hover:bg-background-primary-hover outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring',
            collapsed && !mobile && 'justify-center p-1.5',
          )}
        >
          <Avatar size="sm" color="blue" initials={initialsOf(userName)} />
          {(!collapsed || mobile) && (
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-body-2-medium text-text-primary">{userName}</span>
              <span className="truncate text-caption-1-regular text-text-tertiary">{roleLabel} · Account &amp; MFA</span>
            </div>
          )}
          {(!collapsed || mobile) && <RiUser3Line className="size-4 shrink-0 text-foreground-icon-tertiary" aria-hidden />}
        </Link>

        <button
          type="button"
          onClick={() => void handleSignOut()}
          title={collapsed && !mobile ? t.workspace.signOut : undefined}
          className={cx(
            'flex w-full cursor-pointer items-center gap-2.5 rounded-none px-2.5 py-2 text-start text-body-medium text-text-error-primary transition-colors hover:bg-background-tertiary-error outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring',
            collapsed && !mobile && 'justify-center px-0',
          )}
        >
          <RiLogoutBoxRLine className="size-4.5 shrink-0" aria-hidden />
          {(!collapsed || mobile) && <span className="truncate">{t.workspace.signOut}</span>}
        </button>
      </div>
    </aside>
  );
}

/** Shared shell for every signed-in workspace (admin, department, corporate, agency) built purely on BoardUI. */
export function WorkspaceShell(props: WorkspaceShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="relative flex h-dvh w-full gap-4 overflow-hidden bg-background-full p-2.5 sm:p-3 lg:gap-6 lg:pe-6">
      <div className="hidden h-full lg:block">
        <SidebarContent {...props} collapsed={collapsed} mobile={false} onToggleCollapse={() => setCollapsed((c) => !c)} />
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-100 flex lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 cursor-pointer bg-black/40"
          />
          <div className="relative flex h-full p-2.5">
            <SidebarContent {...props} collapsed={false} mobile onCloseMobile={() => setMobileOpen(false)} />
          </div>
        </div>
      )}

      <main className="relative flex min-h-0 min-w-0 flex-1 justify-center overflow-x-hidden overflow-y-auto bg-background-full">
        <div className="flex w-full max-w-[1300px] flex-col gap-5 px-2 py-2 sm:px-4 sm:py-4">
          <div className="flex items-center justify-between gap-2 lg:hidden">
            <Button
              variant="secondary"
              size="small"
              leadingIcon={RiMenuLine}
              onClick={() => setMobileOpen(true)}
            >
              {props.workspaceLabel}
            </Button>
            <Link href="/notifications" className="inline-flex items-center gap-1.5 text-body-2-medium text-text-secondary">
              <RiNotification3Line className="size-4" aria-hidden />
              {props.unreadCount > 0 ? <Counter color="primary">{props.unreadCount}</Counter> : null}
            </Link>
          </div>
          {props.children}
        </div>
      </main>
    </div>
  );
}
