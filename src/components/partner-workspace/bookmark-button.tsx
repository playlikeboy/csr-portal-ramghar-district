'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {RiBookmarkFill, RiBookmarkLine} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {toast} from '@/components/base/toast/toast';
import {toggleBookmarkAction} from '@/server/actions/interests';

export function BookmarkButton({
  projectId,
  isSaved,
  size = 'small',
}: {
  projectId: string;
  isSaved: boolean;
  size?: 'small' | 'medium';
}) {
  const router = useRouter();
  const [saved, setSaved] = useState(isSaved);
  const [busy, setBusy] = useState(false);

  return (
    <Button
      size={size}
      variant="ghost"
      aria-label={saved ? 'Remove from saved projects' : 'Save to your shortlist'}
      title={saved ? 'Remove from saved projects' : 'Save to your shortlist'}
      leadingIcon={saved ? RiBookmarkFill : RiBookmarkLine}
      isLoading={busy}
      onClick={async () => {
        setBusy(true);
        const res = await toggleBookmarkAction({projectId});
        setBusy(false);
        if (!res.ok) {
          toast.error(res.error);
          return;
        }
        setSaved(res.data.saved);
        toast.success(res.data.saved ? 'Saved to your shortlist' : 'Removed from your shortlist');
        router.refresh();
      }}
    >
      {saved ? 'Saved' : 'Save'}
    </Button>
  );
}
