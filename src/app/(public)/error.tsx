'use client';

import Link from 'next/link';
import {RiRefreshLine} from '@remixicon/react';
import {Button, ButtonLink} from '@/components/base/buttons/button';
import {AlertBanner} from '@/components/ui/common';

export default function PublicError({
  reset,
}: {
  error: Error & {digest?: string};
  reset: () => void;
}) {
  return (
    <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-4 px-4 py-12 sm:px-6">
      <AlertBanner
        tone="danger"
        title="Unable to load this section right now"
        description="A temporary data or network error occurred. Please retry or return to the portal home page."
        action={
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="primary" size="small" leadingIcon={RiRefreshLine} onClick={() => reset()}>
              Try again
            </Button>
            <ButtonLink href="/" variant="secondary" size="small">
              Portal Home
            </ButtonLink>
          </div>
        }
      />
      <p className="text-caption-1-regular text-text-tertiary">
        Need help? <Link href="/contact" className="text-portal-active hover:underline">Contact District CSR Cell</Link>.
      </p>
    </div>
  );
}
