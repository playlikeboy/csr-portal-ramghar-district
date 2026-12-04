'use client';

import type {ReactNode} from 'react';
import {usePathname, useRouter} from 'next/navigation';
import {AppShell} from '@astryxdesign/core/AppShell';
import {SideNav, SideNavHeading, SideNavItem, SideNavSection} from '@astryxdesign/core/SideNav';
import {NavIcon} from '@astryxdesign/core/NavIcon';
import {Icon} from '@astryxdesign/core/Icon';
import {Badge} from '@astryxdesign/core/Badge';
import {Divider} from '@astryxdesign/core/Divider';
import {Banner} from '@astryxdesign/core/Banner';
import {ArrowRightOnRectangleIcon, BellIcon, GlobeAltIcon, QuestionMarkCircleIcon, UserCircleIcon} from '@heroicons/react/24/outline';
import {NAV_ICONS} from './icons';
import type {NavSection} from '@/lib/nav';
import {authClient} from '@/lib/auth-client';
import {openGuide} from '@/components/guide/guide-events';
import {BrandMark} from './brand-mark';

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

/** Shared shell for every signed-in workspace (admin, department, corporate, agency). */
export function WorkspaceShell({workspaceLabel, sections, userName, roleLabel, unreadCount, isDemo, profileHref, children}: WorkspaceShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const isActive = (href: string) => pathname === href || (href.split('/').length > 2 && pathname.startsWith(`${href}/`) && !sections.some((s) => s.items.some((i) => i.href !== href && i.href.startsWith(href) && pathname.startsWith(i.href))));

  return (
    <AppShell
      contentPadding={0}
      variant="elevated"
      banner={
        isDemo ? (
          <Banner
            status="warning"
            container="section"
            title="Demonstration environment"
            description="Records marked “Illustrative Demo Data” are not verified district records. This is a proposed platform and not an official Government of Jharkhand system."
          />
        ) : undefined
      }
      sideNav={
        <SideNav
          collapsible
          header={
            <SideNavHeading
              heading="Ramgarh CSR Connect"
              subheading={workspaceLabel}
              headingHref="/"
              icon={<NavIcon icon={<BrandMark />} />}
            />
          }
          footer={
            <SideNavSection title="Account" isHeaderHidden>
              <SideNavItem
                label="Notifications"
                icon={BellIcon}
                href="/notifications"
                isSelected={pathname === '/notifications'}
                endContent={unreadCount > 0 ? <Badge variant="error" label={String(unreadCount)} /> : undefined}
              />
              <SideNavItem label="Guide & help" icon={QuestionMarkCircleIcon} onClick={() => openGuide()} />
              <SideNavItem label="Public portal" icon={GlobeAltIcon} href="/" />
              <SideNavItem label={`${userName} · ${roleLabel}`} icon={UserCircleIcon} href={profileHref ?? '/account'} isSelected={pathname === (profileHref ?? '/account')} />
              <SideNavItem
                label="Sign out"
                icon={ArrowRightOnRectangleIcon}
                onClick={async () => {
                  await authClient.signOut();
                  router.push('/login');
                  router.refresh();
                }}
              />
            </SideNavSection>
          }>
          {sections.map((section, i) => (
            <SideNavSection key={section.title} title={section.title}>
              {i > 0 ? <Divider /> : null}
              {section.items.map((item) => (
                <SideNavItem
                  key={item.href}
                  label={item.label}
                  href={item.href}
                  icon={<Icon icon={NAV_ICONS[item.icon]} size="sm" />}
                  isSelected={isActive(item.href)}
                />
              ))}
            </SideNavSection>
          ))}
        </SideNav>
      }>
      {children}
    </AppShell>
  );
}
