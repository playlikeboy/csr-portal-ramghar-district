'use client';

import {useState, type ReactNode} from 'react';
import Link from 'next/link';
import {usePathname, useRouter} from 'next/navigation';
import {
  RiArrowDownSLine,
  RiCloseLine,
  RiGlobeLine,
  RiLogoutBoxRLine,
  RiMenuLine,
  RiNotification3Line,
  RiQuestionLine,
  RiSideBarLine,
} from '@remixicon/react';
import {Avatar} from '@/components/base/avatar/avatar';
import {Counter} from '@/components/base/badges/counter';
import {Button} from '@/components/base/buttons/button';
import {ScrollFade, useScrollFade} from '@/components/foundations/scroll-fade/scroll-fade';
import {ThemeToggle} from '@/components/application/theme/theme-toggle';
import {PageDecor} from '@/components/illustrations';
import {LanguageNavItem} from '@/components/i18n/language-switcher';
import {openGuide} from '@/components/guide/guide-events';
import {authClient} from '@/lib/auth-client';
import type {NavSection} from '@/lib/nav';
import {useT} from '@/lib/i18n/client';
import {useStoredChoice} from '@/lib/use-stored-choice';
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
  const isMini = collapsed && !mobile;

  const isActive = (href: string) =>
    pathname === href ||
    (href.split('/').length > 2 &&
      pathname.startsWith(`${href}/`) &&
      !sections.some((s) => s.items.some((i) => i.href !== href && i.href.startsWith(href) && pathname.startsWith(i.href))));

  const [toggled, setToggled] = useState<Record<string, boolean>>({});
  const isOpen = (section: NavSection) =>
    !section.isCollapsible || (toggled[section.title] ?? section.items.some((item) => isActive(item.href)));

  const handleSignOut = async () => {
    await authClient.signOut();
    router.push('/login');
    router.refresh();
  };

  return (
    <aside
      className={cx(
        'flex h-full flex-col rounded-none border border-border-button-default bg-background-secondary-default p-2 shadow-xs transition-[width] duration-200 ease-out',
        isMini ? 'w-[64px]' : mobile ? 'w-[min(280px,calc(100vw-1rem))] max-w-full min-w-0' : 'w-[252px]',
      )}
    >
      {/* Compact Brand Header */}
      <div className="flex items-center justify-between gap-2 border-b border-separator-border px-1.5 pb-2.5 pt-1">
        <Link
          href="/"
          onClick={onCloseMobile}
          className={cx(
            'flex min-w-0 items-center gap-2.5 outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring',
            isMini && 'mx-auto justify-center',
          )}
        >
          <BrandMark size={26} />
          {!isMini ? (
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-body-2-semibold text-text-primary">{t.common.brand}</span>
              <span className="truncate text-[11px] text-text-tertiary">{workspaceLabel}</span>
            </div>
          ) : null}
        </Link>
        {mobile ? (
          <Button variant="ghost" size="small" iconOnly leadingIcon={RiCloseLine} aria-label="Close navigation" onClick={onCloseMobile} />
        ) : !isMini ? (
          <Button
            variant="ghost"
            size="small"
            iconOnly
            leadingIcon={RiSideBarLine}
            aria-label="Collapse sidebar"
            onClick={onToggleCollapse}
          />
        ) : null}
      </div>

      {/* Expand button when collapsed */}
      {isMini ? (
        <div className="flex justify-center pt-1.5">
          <Button
            variant="ghost"
            size="small"
            iconOnly
            leadingIcon={RiSideBarLine}
            aria-label="Expand sidebar"
            onClick={onToggleCollapse}
          />
        </div>
      ) : null}

      {/* Scrollable Navigation Links (gets maximum vertical height!) */}
      <div className="relative flex min-h-0 flex-1 flex-col pt-2">
        <nav
          onScroll={navFade.onScroll}
          aria-label={workspaceLabel}
          data-tour="shell-nav"
          className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-0.5 pb-2 [scrollbar-width:thin]"
        >
          {sections.map((section) => (
            <div key={section.title} className="flex flex-col gap-0.5">
              {isMini ? null : section.isCollapsible ? (
                <button
                  type="button"
                  aria-expanded={isOpen(section)}
                  onClick={() => setToggled((all) => ({...all, [section.title]: !isOpen(section)}))}
                  className="flex cursor-pointer items-center justify-between px-2 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-text-tertiary outline-none transition-colors hover:text-text-primary focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                >
                  {section.title}
                  <RiArrowDownSLine className={cx('size-4 transition-transform duration-150', isOpen(section) && 'rotate-180')} aria-hidden />
                </button>
              ) : (
                <div className="px-2 pb-0.5 pt-1 text-[10px] font-semibold uppercase tracking-wider text-text-tertiary">
                  {section.title}
                </div>
              )}
              {(isOpen(section) ? section.items : []).map((item) => {
                const Icon = NAV_ICONS[item.icon];
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onCloseMobile}
                    title={isMini ? item.label : undefined}
                    className={cx(
                      'group flex items-center gap-2.5 border-s-2 px-2 py-1.5 text-body-2-medium transition-all duration-150 outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring',
                      mobile && 'min-h-10 py-2 text-body-regular',
                      active
                        ? 'border-portal-active bg-portal-surface-tint font-semibold text-text-primary dark:bg-background-primary-default'
                        : 'border-transparent text-text-secondary hover:border-portal-active/50 hover:bg-background-tertiary-default/80 hover:text-text-primary',
                      isMini && 'justify-center border-s-0 px-0',
                    )}
                  >
                    <Icon
                      className={cx(
                        'size-4 shrink-0 transition-transform duration-150 group-hover:scale-105',
                        active ? 'text-portal-active' : 'text-foreground-icon-secondary group-hover:text-text-primary',
                      )}
                      aria-hidden
                    />
                    {!isMini ? <span className="truncate">{item.label}</span> : null}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <ScrollFade progress={navFade.progress} surfaceClassName="from-background-secondary-default" />
      </div>

      {/* Ultra-Compact Bottom Dock (~84px total instead of ~340px!) */}
      <div className="flex flex-col gap-1.5 border-t border-separator-border pt-2">
        {!isMini ? (
          <>
            {/* Row 1: All 5 utilities in one slim icon bar */}
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-1 px-0.5">
              <div className="flex min-w-0 flex-wrap items-center gap-0.5">
                <Link
                  href="/notifications"
                  onClick={onCloseMobile}
                  title={t.workspace.notifications}
                  aria-label={t.workspace.notifications}
                  data-tour="shell-notifications"
                  className={cx(
                    'relative inline-flex size-8 items-center justify-center transition-colors hover:bg-background-tertiary-default hover:text-text-primary',
                    pathname === '/notifications' ? 'bg-background-primary-default text-portal-active' : 'text-text-secondary',
                  )}
                >
                  <RiNotification3Line className="size-4" aria-hidden />
                  {unreadCount > 0 ? (
                    <span className="absolute end-1 top-1 size-2 rounded-full bg-portal-active" aria-hidden />
                  ) : null}
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    onCloseMobile?.();
                    openGuide();
                  }}
                  title="Quick tour"
                  aria-label="Quick tour"
                  data-tour="shell-help"
                  className="inline-flex size-8 cursor-pointer items-center justify-center text-text-secondary transition-colors hover:bg-background-tertiary-default hover:text-text-primary"
                >
                  <RiQuestionLine className="size-4" aria-hidden />
                </button>

                <Link
                  href="/"
                  onClick={onCloseMobile}
                  title={t.workspace.publicPortal}
                  aria-label={t.workspace.publicPortal}
                  className="inline-flex size-8 items-center justify-center text-text-secondary transition-colors hover:bg-background-tertiary-default hover:text-text-primary"
                >
                  <RiGlobeLine className="size-4" aria-hidden />
                </Link>
              </div>

              <div className="flex items-center gap-0.5">
                <LanguageNavItem collapsed />
                <ThemeToggle collapsed />
              </div>
            </div>

            {/* Row 2: Compact profile + inline sign-out button */}
            <div className="flex items-center gap-1.5 border border-border-button-default bg-background-primary-default p-1.5">
              <Link
                href={profileHref ?? '/account'}
                onClick={onCloseMobile}
                title="Account settings, password & MFA"
                className="flex min-w-0 flex-1 items-center gap-2 transition-opacity hover:opacity-85 outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
              >
                <Avatar size="xs" color="blue" initials={initialsOf(userName)} />
                <div className="flex min-w-0 flex-1 flex-col leading-tight">
                  <span className="truncate text-caption-1-semibold text-text-primary">{userName}</span>
                  <span className="truncate text-[10px] text-text-tertiary">{roleLabel}</span>
                </div>
              </Link>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                title={t.workspace.signOut}
                aria-label={t.workspace.signOut}
                className="inline-flex size-7 shrink-0 cursor-pointer items-center justify-center text-text-error-primary transition-colors hover:bg-background-tertiary-error outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
              >
                <RiLogoutBoxRLine className="size-4" aria-hidden />
              </button>
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center gap-1">
            <Link
              href="/notifications"
              title={t.workspace.notifications}
              aria-label={t.workspace.notifications}
              className="relative inline-flex size-8 items-center justify-center text-text-secondary hover:bg-background-tertiary-default hover:text-text-primary"
            >
              <RiNotification3Line className="size-4" aria-hidden />
              {unreadCount > 0 ? <span className="absolute end-1 top-1 size-2 rounded-full bg-portal-active" aria-hidden /> : null}
            </Link>
            <Link
              href="/"
              title={t.workspace.publicPortal}
              aria-label={t.workspace.publicPortal}
              className="inline-flex size-8 items-center justify-center text-text-secondary hover:bg-background-tertiary-default hover:text-text-primary"
            >
              <RiGlobeLine className="size-4" aria-hidden />
            </Link>
            <ThemeToggle collapsed />
            <Link
              href={profileHref ?? '/account'}
              title={`${userName} · ${roleLabel}`}
              className="my-0.5 inline-flex items-center justify-center"
            >
              <Avatar size="xs" color="blue" initials={initialsOf(userName)} />
            </Link>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              title={t.workspace.signOut}
              aria-label={t.workspace.signOut}
              className="inline-flex size-8 cursor-pointer items-center justify-center text-text-error-primary hover:bg-background-tertiary-error"
            >
              <RiLogoutBoxRLine className="size-4" aria-hidden />
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}

const SIDEBAR_CHOICES = ['open', 'collapsed'] as const;

/** Shared shell for every signed-in workspace (DC, admin, department, corporate, agency). */
export function WorkspaceShell(props: WorkspaceShellProps) {
  const [sidebar, setSidebar] = useStoredChoice('csr:sidebar', SIDEBAR_CHOICES, 'open');
  const collapsed = sidebar === 'collapsed';
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="relative flex h-dvh w-full min-w-0 max-w-full flex-col overflow-hidden bg-background-full p-0 lg:flex-row lg:gap-4 xl:gap-5 lg:p-3 lg:pe-4 xl:pe-5">
      <div className="hidden h-full lg:block">
        <SidebarContent {...props} collapsed={collapsed} mobile={false} onToggleCollapse={() => setSidebar(collapsed ? 'open' : 'collapsed')} />
      </div>

      {mobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${props.workspaceLabel} navigation`}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setMobileOpen(false);
          }}
          className="fixed inset-0 z-100 flex max-w-full overflow-hidden lg:hidden"
        >
          <button
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 cursor-pointer bg-black/50 backdrop-blur-[1px]"
          />
          <div className="relative flex h-dvh max-w-full min-w-0 p-2">
            <SidebarContent {...props} collapsed={false} mobile onCloseMobile={() => setMobileOpen(false)} />
          </div>
        </div>
      )}

      <main className="relative flex min-h-0 min-w-0 max-w-full flex-1 flex-col overflow-hidden bg-background-full">
        <PageDecor
          corners={{topLeft: false, topRight: false, bottomLeft: '/illustrations/nature/trees.svg', bottomRight: false}}
          className="z-0 opacity-[0.18] dark:opacity-[0.12] sm:opacity-[0.22] dark:sm:opacity-[0.14]"
        />
        <div className="relative z-10 flex min-h-0 min-w-0 max-w-full flex-1 flex-col overflow-x-hidden overflow-y-auto">
          <div className="sticky top-0 z-30 flex w-full min-w-0 max-w-full shrink-0 items-center justify-between gap-2 overflow-hidden border-b border-border-button-default bg-background-primary-default/95 px-3 py-2 backdrop-blur-xs lg:hidden">
            <Button
              variant="secondary"
              size="small"
              leadingIcon={RiMenuLine}
              onClick={() => setMobileOpen(true)}
              className="min-w-0 max-w-full flex-1 justify-start [&>span]:min-w-0 [&>span]:shrink [&>span]:overflow-hidden"
              data-tour="shell-menu"
            >
              <span className="block max-w-full truncate">{props.workspaceLabel}</span>
            </Button>
            <div className="flex min-w-0 shrink-0 items-center gap-1 sm:gap-1.5">
              <Link
                href="/"
                title="Public portal"
                aria-label="Public portal"
                className="inline-flex size-10 shrink-0 items-center justify-center border border-border-button-default bg-background-secondary-default text-text-secondary transition-colors hover:text-text-primary sm:size-8"
              >
                <RiGlobeLine className="size-4" aria-hidden />
              </Link>
              <ThemeToggle collapsed />
              <Link
                href="/notifications"
                aria-label="Notifications"
                className="inline-flex h-10 shrink-0 items-center gap-1.5 border border-border-button-default bg-background-secondary-default px-2 text-body-2-medium text-text-secondary transition-colors hover:text-text-primary sm:h-8"
              >
                <RiNotification3Line className="size-4" aria-hidden />
                {props.unreadCount > 0 ? <Counter color="primary">{props.unreadCount}</Counter> : null}
              </Link>
            </div>
          </div>
          <div className="mx-auto flex w-full min-w-0 max-w-[1300px] flex-col gap-4 px-3 py-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-4 sm:py-4 lg:gap-5 lg:px-4 lg:py-4">
            {props.children}
          </div>
        </div>
      </main>
    </div>
  );
}
