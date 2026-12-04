'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {Button} from '@astryxdesign/core/Button';
import {useToast} from '@astryxdesign/core/Toast';
import {BookmarkIcon} from '@heroicons/react/24/outline';
import {BookmarkIcon as BookmarkSolidIcon} from '@heroicons/react/24/solid';
import {Icon} from '@astryxdesign/core/Icon';
import {toggleBookmarkAction} from '@/server/actions/interests';

export function BookmarkButton({projectId, isSaved, size = 'sm'}: {projectId: string; isSaved: boolean; size?: 'sm' | 'md'}) {
  const router = useRouter();
  const showToast = useToast();
  const [saved, setSaved] = useState(isSaved);
  return (
    <Button
      size={size}
      variant="ghost"
      label={saved ? 'Saved' : 'Save'}
      tooltip={saved ? 'Remove from saved projects' : 'Save to your shortlist'}
      icon={<Icon icon={saved ? BookmarkSolidIcon : BookmarkIcon} size="sm" />}
      clickAction={async () => {
        const res = await toggleBookmarkAction({projectId});
        if (!res.ok) {
          showToast({body: res.error, type: 'error'});
          return;
        }
        setSaved(res.data.saved);
        showToast({body: res.data.saved ? 'Saved to your shortlist' : 'Removed from your shortlist', uniqueID: `bm-${projectId}`});
        router.refresh();
      }}
    />
  );
}
