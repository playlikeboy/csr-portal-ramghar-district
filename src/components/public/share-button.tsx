'use client';

import {RiLinkM} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {toast} from '@/components/base/toast/toast';
import {useT} from '@/lib/i18n/client';

/** Copies the current page URL (with its filters) to the clipboard. */
export function ShareButton({label}: {label?: string}) {
  const sh = useT().explore.share;
  return (
    <Button
      variant="secondary"
      size="small"
      leadingIcon={RiLinkM}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(window.location.href);
          toast.success(sh.copied, {id: 'share'});
        } catch {
          toast.error(sh.failed, {id: 'share'});
        }
      }}
    >
      {label ?? sh.copy}
    </Button>
  );
}
