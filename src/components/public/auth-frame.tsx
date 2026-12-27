'use client';

import type {ReactNode} from 'react';
import Link from 'next/link';
import {BrandMark} from '@/components/shell/brand-mark';
import {LanguageSwitcher} from '@/components/i18n/language-switcher';
import {Illustration, PageDecor} from '@/components/illustrations';
import {useT} from '@/lib/i18n/client';
import {cx} from '@/utils/cx';

/** Centered frame for auth, registration, and password flows using pure BoardUI spacing and tokens. */
export function AuthFrame({children, className}: {children: ReactNode; maxWidth?: number; className?: string}) {
  const t = useT();
  return (
    <div className="relative flex min-h-dvh w-full items-center justify-center overflow-hidden bg-background-full px-4 py-10">
      <PageDecor corners={false} className="opacity-50" />
      <div className="relative grid w-full max-w-5xl grid-cols-1 items-center gap-8 lg:grid-cols-2">
        <div className="hidden min-w-0 items-center justify-center lg:flex" aria-hidden="true">
          <Illustration
            src="/illustrations/scenes/auth-portal.svg"
            alt=""
            aria-hidden
            width={420}
            height={276}
            className="h-auto w-full max-w-md object-contain"
          />
        </div>
        <div className={cx('flex w-full min-w-0 max-w-xl flex-col gap-6 lg:justify-self-end', className)}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/"
              className="flex items-center gap-2.5 rounded-xl text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
            >
              <BrandMark size={32} />
              <span className="text-headline-medium text-text-primary">{t.common.brand}</span>
            </Link>
            <div className="flex items-center gap-3">
              <LanguageSwitcher />
              <Link href="/login" className="text-body-medium text-accent-600 hover:underline">
                {t.auth.frameSignIn}
              </Link>
            </div>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
