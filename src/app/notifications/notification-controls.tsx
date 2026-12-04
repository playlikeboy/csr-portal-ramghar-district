'use client';

import {useRouter, usePathname, useSearchParams} from 'next/navigation';
import {HStack} from '@astryxdesign/core/Stack';
import {Button} from '@astryxdesign/core/Button';
import {SegmentedControl, SegmentedControlItem} from '@astryxdesign/core/SegmentedControl';
import {Selector} from '@astryxdesign/core/Selector';
import {useToast} from '@astryxdesign/core/Toast';
import {markAllNotificationsRead, markNotificationRead} from '@/server/actions/notifications';

export function NotificationFilters({view, type, eventOptions, unreadCount}: {view: string; type: string; eventOptions: Array<{value: string; label: string}>; unreadCount: number}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const showToast = useToast();
  const setParam = (k: string, v: string | null) => {
    const p = new URLSearchParams(params.toString());
    if (v && v !== 'ALL') p.set(k, v);
    else p.delete(k);
    router.push(`${pathname}${p.toString() ? `?${p}` : ''}`);
  };
  return (
    <HStack gap={3} wrap="wrap" vAlign="end" hAlign="between">
      <HStack gap={3} wrap="wrap" vAlign="end">
        <SegmentedControl label="Show" value={view} onChange={(v) => setParam('view', v === 'all' ? null : v)}>
          <SegmentedControlItem value="all" label="All" />
          <SegmentedControlItem value="unread" label={`Unread (${unreadCount})`} />
        </SegmentedControl>
        <Selector
          label="Event type"
          isLabelHidden
          variant="secondary"
          value={type}
          onChange={(v) => setParam('type', v)}
          options={[{value: 'ALL', label: 'All event types'}, ...eventOptions]}
        />
      </HStack>
      <Button
        label="Mark all as read"
        isDisabled={unreadCount === 0}
        clickAction={async () => {
          const res = await markAllNotificationsRead();
          if (res.ok) {
            showToast({body: 'All notifications marked as read.'});
            router.refresh();
          } else showToast({body: res.error, type: 'error'});
        }}
      />
    </HStack>
  );
}

export function MarkReadButton({id}: {id: string}) {
  const router = useRouter();
  const showToast = useToast();
  return (
    <Button
      size="sm"
      variant="ghost"
      label="Mark read"
      clickAction={async () => {
        const res = await markNotificationRead(id);
        if (res.ok) router.refresh();
        else showToast({body: res.error, type: 'error'});
      }}
    />
  );
}
