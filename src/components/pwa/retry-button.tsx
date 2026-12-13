'use client';

import {RiRefreshLine} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';

/** Reloads the page the visitor was trying to open (the offline page is served in its place). */
export function RetryButton({label}: {label: string}) {
  return (
    <Button variant="primary" leadingIcon={RiRefreshLine} onClick={() => window.location.reload()}>
      {label}
    </Button>
  );
}
