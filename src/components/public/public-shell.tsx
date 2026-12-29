'use client';

import {useEffect, useRef, useState, type ReactNode} from 'react';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import {
  RiArrowDownSLine,
  RiCloseLine,
  RiMenuLine,
  RiUser3Line,
} from '@remixicon/react';
import {Button, ButtonLink} from '@/components/base/buttons/button';
import {ThemeToggle} from '@/components/application/theme/theme-toggle';
import {BrandMark} from '@/components/shell/brand-mark';
import {LanguageSwitcher} from '@/components/i18n/language-switcher';
import {InstallAppButton, InstallBanner} from '@/components/pwa/install-app';
import {authClient} from '@/lib/auth-client';
import {useLocale, useT} from '@/lib/i18n/client';
import {homeForRole} from '@/lib/role-home';
import {PageDecor} from '@/components/illustrations';
import {useStoredChoice} from '@/lib/use-stored-choice';
import {BackToTop} from './back-to-top';
import {ListenButton} from './listen-button';
import {MAIN_NAV, navLabel, type PublicNavEntry, type PublicNavLink} from './public-nav';
import {PublicSearch} from './public-search';
import {cx} from '@/utils/cx';

const FONT_SIZES = {small: '92%', normal: '100%', large: '110%'} as const;
type FontSize = keyof typeof FONT_SIZES;
const FONT_SIZE_CHOICES: readonly FontSize[] = ['small', 'normal', 'large'];

const DATA_PATHS = new Set(['/projects', '/impact', '/map', '/partners', '/reports', '/csr-calculator']);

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
  const locale = useLocale();
  const isHi = locale === 'hi';
  const t = useT();
  const [menuOpen, setMenuOpen] = useState(false);
  const [dataMenuOpen, setDataMenuOpen] = useState(false);
  const dataMenuCloseTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dataMenuRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const [fontSize, setFontSize] = useStoredChoice<FontSize>('csr:font-size', FONT_SIZE_CHOICES, 'normal');

  const openDataMenu = () => {
    if (dataMenuCloseTimer.current) clearTimeout(dataMenuCloseTimer.current);
    dataMenuCloseTimer.current = null;
    setDataMenuOpen(true);
  };
  const closeDataMenuSoon = () => {
    if (dataMenuCloseTimer.current) clearTimeout(dataMenuCloseTimer.current);
    dataMenuCloseTimer.current = setTimeout(() => setDataMenuOpen(false), 180);
  };

  useEffect(() => () => {
    if (dataMenuCloseTimer.current) clearTimeout(dataMenuCloseTimer.current);
  }, []);

  useEffect(() => {
    if (!dataMenuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!dataMenuRef.current?.contains(e.target as Node)) setDataMenuOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [dataMenuOpen]);

  const {data: sessionData} = authClient.useSession();
  const sessionRole = (sessionData?.user as {role?: string} | undefined)?.role;
  const resolvedSignedInHref = signedInHref ?? (sessionRole ? homeForRole(sessionRole) : null);

  useEffect(() => {
    document.documentElement.style.fontSize = FONT_SIZES[fontSize];
    return () => {
      document.documentElement.style.fontSize = '';
    };
  }, [fontSize]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setMenuOpen(false);
      menuButtonRef.current?.focus();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  const isSelected = (entry: PublicNavEntry) => {
    if (entry.href === '/') return pathname === '/';
    if (entry.children && DATA_PATHS.has(pathname)) return true;
    return pathname === entry.href || pathname.startsWith(`${entry.href}/`);
  };

  const labelOf = (item: PublicNavLink) => navLabel(item, isHi);

  return (
    <div className="relative flex min-h-dvh flex-col bg-background-full text-text-primary">
      <PageDecor corners={false} className="opacity-45" />
      {/* Row 1: Top Utility Strip (csr.gov.in style) */}
      <div className="relative z-10 bg-portal-navy text-portal-navy-foreground border-b border-white/10">
        <div className="mx-auto flex w-full max-w-[1280px] flex-wrap items-center justify-between gap-2 px-4 py-1.5 text-caption-1-medium sm:px-6">
          <div className="flex items-center gap-4">
            <a
              href="#main-content"
              className="text-portal-navy-foreground/90 underline-offset-2 hover:text-portal-navy-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            >
              {isHi ? 'मुख्य सामग्री पर जाएँ' : 'Skip to main content'}
            </a>
            <a
              href="#primary-nav"
              className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-2 focus:z-50 focus:bg-portal-navy focus:px-3 focus:py-1.5 focus:text-portal-navy-foreground"
            >
              {isHi ? 'मुख्य मेनू पर जाएँ' : 'Skip to main menu'}
            </a>
            <a
              href="#site-footer"
              className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-10 focus:z-50 focus:bg-portal-navy focus:px-3 focus:py-1.5 focus:text-portal-navy-foreground"
            >
              {isHi ? 'पाद लेख पर जाएँ' : 'Skip to footer'}
            </a>
            <span className="text-white/30" aria-hidden="true">|</span>
            <Link
              href="/sitemap"
              className="text-portal-navy-foreground/90 underline-offset-2 hover:text-portal-navy-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            >
              {isHi ? 'साइट मैप' : 'Site Map'}
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <ListenButton locale={locale} />
            <div className="hidden items-center gap-1 sm:flex" role="group" aria-label={isHi ? 'फ़ॉन्ट आकार' : 'Font size'}>
              <span className="me-1 text-portal-navy-foreground/75">{isHi ? 'फ़ॉन्ट' : 'Font size'}</span>
              <button
                type="button"
                aria-label={isHi ? 'फ़ॉन्ट बड़ा करें' : 'Increase font size'}
                aria-pressed={fontSize === 'large'}
                onClick={() => setFontSize('large')}
                className={cx(
                  'cursor-pointer px-1.5 py-0.5 text-caption-1-semibold transition-colors',
                  fontSize === 'large' ? 'bg-portal-active text-portal-navy-foreground' : 'hover:bg-portal-navy-hover',
                )}
              >
                +
              </button>
              <button
                type="button"
                aria-label={isHi ? 'सामान्य फ़ॉन्ट' : 'Reset font size'}
                aria-pressed={fontSize === 'normal'}
                onClick={() => setFontSize('normal')}
                className={cx(
                  'cursor-pointer px-1.5 py-0.5 text-caption-1-semibold transition-colors',
                  fontSize === 'normal' ? 'bg-portal-active text-portal-navy-foreground' : 'hover:bg-portal-navy-hover',
                )}
              >
                A
              </button>
              <button
                type="button"
                aria-label={isHi ? 'फ़ॉन्ट छोटा करें' : 'Decrease font size'}
                aria-pressed={fontSize === 'small'}
                onClick={() => setFontSize('small')}
                className={cx(
                  'cursor-pointer px-1.5 py-0.5 text-caption-1-semibold transition-colors',
                  fontSize === 'small' ? 'bg-portal-active text-portal-navy-foreground' : 'hover:bg-portal-navy-hover',
                )}
              >
                -
              </button>
            </div>
            <div className="hidden sm:block">
              <LanguageSwitcher />
            </div>
            <div className="hidden sm:block">
              <ThemeToggle collapsed />
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Institutional Masthead */}
      <header className="sticky top-0 z-40 border-b border-separator-border bg-background-primary-default lg:static lg:border-b-0">
        <div className="mx-auto flex w-full max-w-[1280px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="flex min-w-0 items-center gap-3 outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          >
            <BrandMark size={38} decorative />
            <div className="flex min-w-0 flex-col">
              <span className="font-display text-body-medium font-semibold text-text-primary sm:text-headline-medium">{t.common.brand}</span>
              <span className="hidden text-caption-1-medium text-text-secondary sm:block">
                {isHi ? 'रामगढ़ ज़िला CSR पोर्टल · झारखंड' : 'District CSR Portal · Ramgarh, Jharkhand'}
              </span>
            </div>
          </Link>

          <div className="flex shrink-0 items-center gap-2">
            <PublicSearch />
            <ButtonLink href={resolvedSignedInHref ?? '/login'} variant="primary" size="small" leadingIcon={RiUser3Line} data-tour="public-signin">
              {resolvedSignedInHref ? t.header.myWorkspace : t.header.signIn}
            </ButtonLink>
            <Button
              ref={menuButtonRef}
              variant="secondary"
              size="small"
              iconOnly
              leadingIcon={menuOpen ? RiCloseLine : RiMenuLine}
              aria-label={menuOpen ? (isHi ? 'मेनू बंद करें' : 'Close menu') : isHi ? 'मेनू खोलें' : 'Open menu'}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
              onClick={() => setMenuOpen((o) => !o)}
              className="lg:hidden"
              data-tour="public-menu"
            />
          </div>
        </div>

        {/* Mobile Menu Drawer */}
        {menuOpen ? (
          <div id="mobile-nav" className="max-h-[calc(100dvh-4.5rem)] overflow-y-auto overscroll-contain border-t border-separator-border bg-background-primary-default px-4 py-4 lg:hidden">
            <nav aria-label={t.header.mainNavLabel} className="flex flex-col gap-1">
              {MAIN_NAV.map((item) => (
                <div key={item.href} className="flex flex-col gap-1">
                  <Link
                    href={item.href}
                    aria-current={isSelected(item) && !item.children ? 'page' : undefined}
                    onClick={() => setMenuOpen(false)}
                    className={cx(
                      'px-3 py-2 text-body-medium',
                      isSelected(item)
                        ? 'bg-portal-navy text-portal-navy-foreground'
                        : 'text-text-secondary hover:bg-background-secondary-default hover:text-text-primary',
                    )}
                  >
                    {labelOf(item)}
                  </Link>
                  {item.children ? (
                    <div className="ms-3 flex flex-col gap-0.5 border-s border-separator-border ps-3">
                      {item.children.map((sub) => (
                        <Link
                          key={sub.href}
                          href={sub.href}
                          aria-current={pathname === sub.href ? 'page' : undefined}
                          onClick={() => setMenuOpen(false)}
                          className={cx(
                            'px-2.5 py-2 text-body-2-regular hover:bg-background-secondary-default hover:text-text-primary',
                            pathname === sub.href ? 'bg-background-secondary-default font-semibold text-portal-active' : 'text-text-secondary',
                          )}
                        >
                          {labelOf(sub)}
                        </Link>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
              <Link
                href="/sitemap"
                onClick={() => setMenuOpen(false)}
                className="px-3 py-2 text-body-medium text-text-secondary hover:bg-background-secondary-default hover:text-text-primary"
              >
                {isHi ? 'साइट मैप' : 'Site Map'}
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
        ) : null}
      </header>

      {/* Row 3: Full-width navigation bar (csr.gov.in style). Outside the header so it stays in view while scrolling */}
      <div className="sticky top-0 z-40 hidden bg-portal-navy text-portal-navy-foreground shadow-md lg:block">
        <nav id="primary-nav" aria-label={t.header.mainNavLabel} data-tour="public-nav" className="mx-auto flex w-full max-w-[1280px] items-stretch px-4 sm:px-6">
          {MAIN_NAV.map((item) => {
            const active = isSelected(item);
            if (item.children) {
              return (
                <div
                  key={item.href}
                  ref={dataMenuRef}
                  className="relative flex items-stretch"
                  onMouseEnter={openDataMenu}
                  onMouseLeave={closeDataMenuSoon}
                  onFocus={openDataMenu}
                  onBlur={(e) => {
                    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) closeDataMenuSoon();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') setDataMenuOpen(false);
                  }}
                >
                  <button
                    type="button"
                    aria-expanded={dataMenuOpen}
                    aria-haspopup="true"
                    aria-controls="explore-data-menu"
                    onClick={(e) => (e.detail === 0 ? setDataMenuOpen((v) => !v) : openDataMenu())}
                    className={cx(
                      'inline-flex cursor-pointer items-center gap-1 px-2.5 py-3 text-[13px] font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring xl:px-3.5 xl:text-body-2-medium',
                      active
                        ? 'bg-portal-active text-portal-navy-foreground'
                        : 'text-portal-navy-foreground/95 hover:bg-portal-navy-hover',
                    )}
                  >
                    <span>{labelOf(item)}</span>
                    <RiArrowDownSLine
                      className={cx('size-4 shrink-0 transition-transform duration-150 motion-reduce:transition-none', dataMenuOpen && 'rotate-180')}
                      aria-hidden="true"
                    />
                  </button>
                  <div
                    id="explore-data-menu"
                    className={cx(
                      'absolute start-0 top-full z-50 min-w-[230px] pt-1 transition-[opacity,transform,visibility] duration-150 ease-out motion-reduce:transition-none',
                      dataMenuOpen ? 'visible translate-y-0 opacity-100' : 'pointer-events-none invisible -translate-y-1 opacity-0',
                    )}
                  >
                    <div className="border border-border-button-default bg-background-primary-default py-1.5 shadow-lg">
                      {item.children.map((sub) => (
                        <Link
                          key={sub.href}
                          href={sub.href}
                          aria-current={pathname === sub.href ? 'page' : undefined}
                          onClick={() => setDataMenuOpen(false)}
                          className={cx(
                            'block px-4 py-2 text-body-2-medium transition-colors',
                            pathname === sub.href
                              ? 'bg-background-secondary-default text-accent-600'
                              : 'text-text-primary hover:bg-background-secondary-default',
                          )}
                        >
                          {labelOf(sub)}
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              );
            }
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cx(
                  'inline-flex items-center px-2.5 py-3 text-[13px] font-medium whitespace-nowrap transition-colors outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring xl:px-3.5 xl:text-body-2-medium',
                  active
                    ? 'bg-portal-active text-portal-navy-foreground'
                    : 'text-portal-navy-foreground/95 hover:bg-portal-navy-hover',
                )}
              >
                {labelOf(item)}
              </Link>
            );
          })}
        </nav>
      </div>

      <main id="main-content" tabIndex={-1} className="relative z-10 flex-1 outline-none">
        {children}
      </main>
      <div id="site-footer" className="relative z-10">{footer}</div>
      <BackToTop />
      <InstallBanner />
    </div>
  );
}
