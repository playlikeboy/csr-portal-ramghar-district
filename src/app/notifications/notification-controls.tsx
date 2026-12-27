'use client';

import {useRouter, usePathname, useSearchParams} from 'next/navigation';
import {Button} from '@/components/base/buttons/button';
import {SegmentedControl, SegmentedControlItem} from '@/components/base/segmented-control/segmented-control';
import {Select, SelectItem} from '@/components/base/select/select';
import {toast} from '@/components/base/toast/toast';
import {markAllNotificationsRead, markNotificationRead} from '@/server/actions/notifications';

export function NotificationFilters({
  view,
  type,
  eventOptions,
  unreadCount,
}: {
  view: string;
  type: string;
  eventOptions: Array<{value: string; label: string}>;
  unreadCount: number;
}) {
  const router = useRouter();
  const pathname = usePathname() ?? '/notifications';
  const params = useSearchParams();
  const setParam = (k: string, v: string | null) => {
    const p = new URLSearchParams(params.toString());
    if (v && v !== 'ALL') p.set(k, v);
    else p.delete(k);
    p.delete('page');
    router.push(`${pathname}${p.toString() ? `?${p}` : ''}`);
  };
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <SegmentedControl
          aria-label="Show"
          selectedKeys={new Set([view])}
          onSelectionChange={(keys) => {
            const v = String([...keys][0] ?? 'all');
            setParam('view', v === 'all' ? null : v);
          }}
        >
          <SegmentedControlItem id="all">All</SegmentedControlItem>
          <SegmentedControlItem id="unread">Unread ({unreadCount})</SegmentedControlItem>
        </SegmentedControl>
        <Select
          aria-label="Event type"
          selectedKey={type}
          onSelectionChange={(k) => setParam('type', String(k ?? 'ALL'))}
          className="w-60"
        >
          <SelectItem id="ALL">All event types</SelectItem>
          {eventOptions.map((o) => (
            <SelectItem key={o.value} id={o.value}>
              {o.label}
            </SelectItem>
          ))}
        </Select>
      </div>
      <Button
        variant="secondary"
        size="small"
        disabled={unreadCount === 0}
        onClick={async () => {
          const res = await markAllNotificationsRead();
          if (res.ok) {
            toast.success('All notifications marked as read.');
            router.refresh();
          } else toast.error(res.error);
        }}
      >
        Mark all as read
      </Button>
    </div>
  );
}

export function MarkReadButton({id}: {id: string}) {
  const router = useRouter();
  return (
    <Button
      size="small"
      variant="ghost"
      onClick={async () => {
        const res = await markNotificationRead(id);
        if (res.ok) router.refresh();
        else toast.error(res.error);
      }}
    >
      Mark read
    </Button>
  );
}
