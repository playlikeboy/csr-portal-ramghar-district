'use client';

import {Button} from '@astryxdesign/core/Button';
import {useToast} from '@astryxdesign/core/Toast';
import {LinkIcon} from '@heroicons/react/24/outline';
import {Icon} from '@astryxdesign/core/Icon';

/** Copies the current page URL (with its filters) to the clipboard. */
export function ShareButton({label = 'Copy link'}: {label?: string}) {
  const toast = useToast();
  return (
    <Button
      label={label}
      icon={<Icon icon={LinkIcon} size="sm" />}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(window.location.href);
          toast({body: 'Link copied. Anyone with the link sees this public page.', uniqueID: 'share'});
        } catch {
          toast({body: 'Copy failed — copy the address from your browser instead.', type: 'error', uniqueID: 'share'});
        }
      }}
    />
  );
}
