'use client';

import type {ReactNode} from 'react';
import {usePathname} from 'next/navigation';
import {AppShell, useAppShellMobile} from '@astryxdesign/core/AppShell';
import {TopNav, TopNavHeading, TopNavItem} from '@astryxdesign/core/TopNav';
import {Button} from '@astryxdesign/core/Button';
import {HStack, VStack} from '@astryxdesign/core/Stack';
import {BrandMark} from '@/components/shell/brand-mark';
import {LanguageSwitcher} from '@/components/i18n/language-switcher';
import {InstallAppButton, InstallBanner} from '@/components/pwa/install-app';
import {useT} from '@/lib/i18n/client';
import type {Dict} from '@/lib/i18n/dictionaries';

const NAV: Array<{key: keyof Dict['explore']['home']['landingNav']; href: string}> = [
  {key: 'how', href: '/#process'},
  {key: 'projects', href: '/projects'},
  {key: 'impact', href: '/impact'},
  {key: 'partners', href: '/partners'},
  {key: 'about', href: '/about'},
];

export function PublicShell({
  children,
  footer,
  signedInHref,
}: {
  children: ReactNode;
  footer: ReactNode;
  /** Kept for layout compatibility. */
  isDemo?: boolean;
  /** When the visitor is signed in, the top-right button goes to their workspace. */
  signedInHref?: string | null;
}) {
  const pathname = usePathname();
  const t = useT();
  const isSel = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  return (
    <AppShell
      height="auto"
      variant="surface"
      contentPadding={0}
      topNav={
        <TopNav
          label={t.header.mainNavLabel}
          heading={<TopNavHeading logo={<BrandMark size={28} />} heading={t.common.brand} subheading={t.header.subheading} headingHref="/" />}
          startContent={
            <NavItems>
              {NAV.map((n) => (
                <TopNavItem key={n.href} label={t.explore.home.landingNav[n.key]} href={n.href} isSelected={isSel(n.href)} />
              ))}
              <DrawerOnlyItems />
            </NavItems>
          }
          endContent={
            <EndActions signedInHref={signedInHref} />
          }
        />
      }>
      <section className="public-route-content">{children}</section>
      {footer}
      <InstallBanner />
    </AppShell>
  );
}

/** Nav links: a row in the bar, a column inside the phone menu drawer. */
function NavItems({children}: {children: ReactNode}) {
  const {isMobile} = useAppShellMobile();
  return isMobile ? (
    <VStack gap={0.5} width="100%">
      {children}
    </VStack>
  ) : (
    <HStack gap={0.5}>{children}</HStack>
  );
}

/** Top-right actions. On phones only the one primary action stays in the bar; the rest move into the menu. */
function EndActions({signedInHref}: {signedInHref?: string | null}) {
  const {isMobile} = useAppShellMobile();
  const t = useT();
  if (isMobile) {
    return signedInHref ? <Button label={t.header.myWorkspace} variant="primary" size="sm" href={signedInHref} /> : <Button label={t.header.signIn} variant="primary" size="sm" href="/login" />;
  }
  return (
    <HStack gap={2} vAlign="center">
      <LanguageSwitcher />
      {signedInHref ? (
        <Button label={t.header.myWorkspace} variant="primary" size="sm" href={signedInHref} />
      ) : (
        <Button label={t.header.signIn} variant="primary" size="sm" href="/login" />
      )}
    </HStack>
  );
}

/** Actions that leave the bar on phones reappear here, inside the menu drawer. */
function DrawerOnlyItems() {
  const {isMobile} = useAppShellMobile();
  const t = useT();
  if (!isMobile) return null;
  return (
    <>
      <TopNavItem label={t.header.howToUse} href="/guide" />
      <LanguageSwitcher size="md" />
      <HStack>
        <InstallAppButton size="md" variant="ghost" />
      </HStack>
    </>
  );
}
