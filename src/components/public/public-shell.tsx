'use client';

import type {ReactNode} from 'react';
import {usePathname} from 'next/navigation';
import {AppShell, useAppShellMobile} from '@astryxdesign/core/AppShell';
import {TopNav, TopNavHeading, TopNavItem} from '@astryxdesign/core/TopNav';
import {Button} from '@astryxdesign/core/Button';
import {HStack} from '@astryxdesign/core/Stack';
import {QuestionMarkCircleIcon} from '@heroicons/react/24/outline';
import {Icon} from '@astryxdesign/core/Icon';
import {BrandMark} from '@/components/shell/brand-mark';
import {openGuide} from '@/components/guide/guide-events';
import {DemoStrip} from '@/components/shell/demo-strip';

const NAV = [
  {label: 'Projects', href: '/projects'},
  {label: 'Map', href: '/map'},
  {label: 'Impact', href: '/impact'},
  {label: 'Partners', href: '/partners'},
  {label: 'Reports', href: '/reports'},
  {label: 'About', href: '/about'},
];

export function PublicShell({
  children,
  footer,
  isDemo,
  signedInHref,
}: {
  children: ReactNode;
  footer: ReactNode;
  isDemo: boolean;
  /** When the visitor is signed in, the top-right button goes to their workspace. */
  signedInHref?: string | null;
}) {
  const pathname = usePathname();
  const isSel = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  return (
    <AppShell
      height="auto"
      variant="surface"
      contentPadding={0}
      banner={
        isDemo ? <DemoStrip /> : undefined
      }
      topNav={
        <TopNav
          label="Main navigation"
          heading={<TopNavHeading logo={<BrandMark size={28} />} heading="Ramgarh CSR Connect" subheading="District CSR Partnership Portal" headingHref="/" />}
          startContent={
            <HStack gap={0.5}>
              {NAV.map((n) => (
                <TopNavItem key={n.href} label={n.label} href={n.href} isSelected={isSel(n.href)} />
              ))}
              <DrawerOnlyItems signedIn={Boolean(signedInHref)} />
            </HStack>
          }
          endContent={
            <EndActions signedInHref={signedInHref} />
          }
        />
      }>
      {children}
      {footer}
    </AppShell>
  );
}

/** Top-right actions. On phones only the one primary action stays in the bar; the rest move into the menu. */
function EndActions({signedInHref}: {signedInHref?: string | null}) {
  const {isMobile} = useAppShellMobile();
  if (isMobile) {
    return signedInHref ? <Button label="My workspace" variant="primary" size="sm" href={signedInHref} /> : <Button label="Sign in" variant="primary" size="sm" href="/login" />;
  }
  return (
    <HStack gap={2} vAlign="center">
      <Button label="How to use this portal" variant="ghost" size="sm" icon={<Icon icon={QuestionMarkCircleIcon} size="sm" />} onClick={() => openGuide()} />
      {signedInHref ? (
        <Button label="My workspace" variant="primary" size="sm" href={signedInHref} />
      ) : (
        <>
          <Button label="Sign in" size="sm" href="/login" />
          <Button label="Become a CSR partner" variant="primary" size="sm" href="/register" />
        </>
      )}
    </HStack>
  );
}

/** Actions that leave the bar on phones reappear here, inside the menu drawer. */
function DrawerOnlyItems({signedIn}: {signedIn: boolean}) {
  const {isMobile} = useAppShellMobile();
  if (!isMobile) return null;
  return (
    <>
      {signedIn ? null : <TopNavItem label="Become a CSR partner" href="/register" />}
      <TopNavItem label="How to use this portal" href="/guide" />
    </>
  );
}
