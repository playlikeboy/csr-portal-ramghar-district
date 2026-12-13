'use client';

import type {ReactNode} from 'react';
import Link from 'next/link';
import {BrandMark} from '@/components/shell/brand-mark';
import {LanguageSwitcher} from '@/components/i18n/language-switcher';
import {useT} from '@/lib/i18n/client';
import {cx} from '@/utils/cx';

/** Centered frame for auth, registration, and password flows using pure BoardUI spacing and tokens. */
export function AuthFrame({children, className}: {children: ReactNode; maxWidth?: number; className?: string}) {
  const t = useT();
  return (
    <div className="flex min-h-dvh w-full items-center justify-center bg-background-full px-4 py-10">
      <div className={cx('flex w-full max-w-xl flex-col gap-6', className)}>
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
  );
}
