'use client';

import {useState, type ReactNode} from 'react';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {RiCloseLine, RiMenuLine} from '@remixicon/react';
import {Button, ButtonLink} from '@/components/base/buttons/button';
import {ThemeToggle} from '@/components/application/theme/theme-toggle';
import {BrandMark} from '@/components/shell/brand-mark';
import {LanguageSwitcher} from '@/components/i18n/language-switcher';
import {InstallAppButton, InstallBanner} from '@/components/pwa/install-app';
import {useT} from '@/lib/i18n/client';
import type {Dict} from '@/lib/i18n/dictionaries';
import {cx} from '@/utils/cx';

const NAV: Array<{key: keyof Dict['explore']['home']['landingNav']; href: string}> = [
  {key: 'how', href: '/about#process'},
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
  isDemo?: boolean;
  signedInHref?: string | null;
}) {
  const pathname = usePathname() ?? '';
  const t = useT();
  const [menuOpen, setMenuOpen] = useState(false);

  const isSelected = (href: string) => {
    if (href.startsWith('/#')) return false;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="flex min-h-dvh flex-col bg-background-full text-text-primary">
      <header className="sticky top-0 z-50 border-b border-separator-border bg-background-full/90 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-[1240px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-6">
            <Link
              href="/"
              className="flex items-center gap-2.5 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            >
              <BrandMark size={28} />
              <div className="flex flex-col">
                <span className="text-body-medium font-semibold text-text-primary">{t.common.brand}</span>
                <span className="hidden text-caption-1-regular text-text-tertiary sm:inline">{t.header.subheading}</span>
              </div>
            </Link>

            <nav aria-label={t.header.mainNavLabel} className="hidden items-center gap-1 md:flex">
              {NAV.map((item) => {
                const active = isSelected(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cx(
                      'rounded-lg px-3 py-1.5 text-body-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring',
                      active
                        ? 'bg-background-secondary-default text-text-primary'
                        : 'text-text-secondary hover:bg-background-secondary-default hover:text-text-primary',
                    )}
                  >
                    {t.explore.home.landingNav[item.key]}
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden items-center gap-2 sm:flex">
              <LanguageSwitcher />
              <ThemeToggle collapsed />
            </div>
            <ButtonLink href={signedInHref ?? '/login'} variant="primary" size="small">
              {signedInHref ? t.header.myWorkspace : t.header.signIn}
            </ButtonLink>
            <Button
              variant="secondary"
              size="small"
              iconOnly
              leadingIcon={menuOpen ? RiCloseLine : RiMenuLine}
              aria-label={menuOpen ? 'Close menu' : 'Open menu'}
              onClick={() => setMenuOpen((o) => !o)}
              className="md:hidden"
            />
          </div>
        </div>

        {menuOpen && (
          <div className="border-t border-separator-border bg-background-primary-default px-4 py-4 md:hidden">
            <nav aria-label={t.header.mainNavLabel} className="flex flex-col gap-1">
              {NAV.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMenuOpen(false)}
                  className={cx(
                    'rounded-xl px-3 py-2 text-body-medium',
                    isSelected(item.href)
                      ? 'bg-background-secondary-default text-text-primary'
                      : 'text-text-secondary hover:bg-background-secondary-default hover:text-text-primary',
                  )}
                >
                  {t.explore.home.landingNav[item.key]}
                </Link>
              ))}
              <Link
                href="/guide"
                onClick={() => setMenuOpen(false)}
                className="rounded-xl px-3 py-2 text-body-medium text-text-secondary hover:bg-background-secondary-default hover:text-text-primary"
              >
                {t.header.howToUse}
              </Link>
            </nav>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-separator-border pt-3">
              <LanguageSwitcher />
              <div className="flex items-center gap-2">
                <ThemeToggle collapsed />
                <InstallAppButton size="small" variant="secondary" />
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>
      {footer}
      <InstallBanner />
    </div>
  );
}
