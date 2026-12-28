'use client';

import {RiShareForwardLine} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {toast} from '@/components/base/toast/toast';
import {useT} from '@/lib/i18n/client';

const isAbort = (error: unknown): boolean => error instanceof DOMException && error.name === 'AbortError';

/** The phone's own share sheet. Returns false when there is none, or it failed, so the caller can copy the link instead. */
async function shareNatively(): Promise<boolean> {
  const isTouch = window.matchMedia('(pointer: coarse)').matches;
  if (!isTouch || typeof navigator.share !== 'function') return false;
  try {
    await navigator.share({title: document.title, url: window.location.href});
    return true;
  } catch (error: unknown) {
    // Closing the sheet is a choice, not a failure.
    return isAbort(error);
  }
}

/** Shares the current page URL (with its filters): the share sheet on phones, the clipboard elsewhere. */
export function ShareButton({label}: {label?: string}) {
  const sh = useT().explore.share;

  const share = async () => {
    if (await shareNatively()) return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success(sh.copied, {id: 'share'});
    } catch {
      toast.error(sh.failed, {id: 'share'});
    }
  };

  return (
    <Button variant="secondary" size="small" leadingIcon={RiShareForwardLine} onClick={() => void share()}>
      {label ?? sh.copy}
    </Button>
  );
}
