'use client';

import type {ReactNode} from 'react';
import {usePathname} from 'next/navigation';
import {AppShell, useAppShellMobile} from '@astryxdesign/core/AppShell';
import {TopNav, TopNavHeading, TopNavItem} from '@astryxdesign/core/TopNav';
import {Button} from '@astryxdesign/core/Button';
import {HStack, VStack} from '@astryxdesign/core/Stack';
import {QuestionMarkCircleIcon} from '@heroicons/react/24/outline';
import {Icon} from '@astryxdesign/core/Icon';
import {BrandMark} from '@/components/shell/brand-mark';
import {openGuide} from '@/components/guide/guide-events';
import {DemoStrip} from '@/components/shell/demo-strip';
import {LanguageSwitcher} from '@/components/i18n/language-switcher';
import {InstallAppButton, InstallBanner} from '@/components/pwa/install-app';
import {useT} from '@/lib/i18n/client';
import type {Dict} from '@/lib/i18n/dictionaries';

const NAV: Array<{key: keyof Dict['header']['nav']; href: string}> = [
  {key: 'projects', href: '/projects'},
  {key: 'map', href: '/map'},
  {key: 'impact', href: '/impact'},
  {key: 'partners', href: '/partners'},
  {key: 'reports', href: '/reports'},
  {key: 'about', href: '/about'},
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
  const t = useT();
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
          label={t.header.mainNavLabel}
          heading={<TopNavHeading logo={<BrandMark size={28} />} heading={t.common.brand} subheading={t.header.subheading} headingHref="/" />}
          startContent={
            <NavItems>
              {NAV.map((n) => (
                <TopNavItem key={n.href} label={t.header.nav[n.key]} href={n.href} isSelected={isSel(n.href)} />
              ))}
              <DrawerOnlyItems signedIn={Boolean(signedInHref)} />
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
      {/* Icon-only so the bar keeps one line with the language switch; the label is the aria-label and tooltip. */}
      <Button label={t.header.howToUse} tooltip={t.header.howToUse} isIconOnly variant="ghost" size="sm" icon={<Icon icon={QuestionMarkCircleIcon} size="sm" />} onClick={() => openGuide()} />
      {signedInHref ? (
        <Button label={t.header.myWorkspace} variant="primary" size="sm" href={signedInHref} />
      ) : (
        <>
          <Button label={t.header.signIn} size="sm" href="/login" />
          <Button label={t.header.becomePartner} variant="primary" size="sm" href="/register" />
        </>
      )}
    </HStack>
  );
}

/** Actions that leave the bar on phones reappear here, inside the menu drawer. */
function DrawerOnlyItems({signedIn}: {signedIn: boolean}) {
  const {isMobile} = useAppShellMobile();
  const t = useT();
  if (!isMobile) return null;
  return (
    <>
      {signedIn ? null : <TopNavItem label={t.header.becomePartner} href="/register" />}
      <TopNavItem label={t.header.howToUse} href="/guide" />
      <LanguageSwitcher size="md" />
      <HStack>
        <InstallAppButton size="md" variant="ghost" />
      </HStack>
    </>
  );
}
