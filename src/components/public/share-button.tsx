'use client';

import {Button} from '@astryxdesign/core/Button';
import {useToast} from '@astryxdesign/core/Toast';
import {LinkIcon} from '@heroicons/react/24/outline';
import {Icon} from '@astryxdesign/core/Icon';
import {useT} from '@/lib/i18n/client';

/** Copies the current page URL (with its filters) to the clipboard. */
export function ShareButton({label}: {label?: string}) {
  const toast = useToast();
  const sh = useT().explore.share;
  return (
    <Button
      label={label ?? sh.copy}
      icon={<Icon icon={LinkIcon} size="sm" />}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(window.location.href);
          toast({body: sh.copied, uniqueID: 'share'});
        } catch {
          toast({body: sh.failed, type: 'error', uniqueID: 'share'});
        }
      }}
    />
  );
}
