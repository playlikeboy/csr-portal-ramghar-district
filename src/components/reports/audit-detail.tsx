'use client';

import Link from 'next/link';
import {useState} from 'react';
import {Button} from '@/components/base/buttons/button';
import {Drawer, DrawerBody, DrawerHeader} from '@/components/base/drawer/drawer';
import {MetadataGrid} from '@/components/ui/common';

export interface AuditEventView {
  id: string;
  time: string;
  actor: string;
  actorId: string | null;
  role: string | null;
  action: string;
  targetType: string;
  targetId: string | null;
  summary: string | null;
  ip: string | null;
  userAgent: string | null;
  before: string | null;
  after: string | null;
}

export function AuditDetailButton({ev}: {ev: AuditEventView}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="small" variant="ghost" onClick={() => setOpen(true)}>
        Details
      </Button>
      <Drawer isOpen={open} onOpenChange={setOpen} placement="end" size="lg" aria-label="Audit event details">
        <DrawerHeader title={ev.action} description={`Event ${ev.id}`} />
        <DrawerBody>
          <div className="flex flex-col gap-5">
            <MetadataGrid
              items={[
                {label: 'Time (UTC)', value: ev.time},
                {
                  label: 'Actor',
                  value: ev.actorId ? (
                    <Link href={`/admin/audit-logs?actor=${ev.actorId}`} className="text-text-brand hover:underline">
                      {ev.actor}
                    </Link>
                  ) : (
                    ev.actor
                  ),
                },
                {label: 'Role', value: ev.role ?? '—'},
                {
                  label: 'Target',
                  value: ev.targetId ? (
                    <Link
                      href={`/admin/audit-logs?targetType=${ev.targetType}&targetId=${encodeURIComponent(ev.targetId)}`}
                      className="text-text-brand hover:underline"
                    >
                      {`${ev.targetType} · ${ev.targetId}`}
                    </Link>
                  ) : (
                    ev.targetType
                  ),
                },
                {label: 'Summary', value: ev.summary ?? '—'},
                {label: 'IP address', value: ev.ip ?? '—'},
                {label: 'Browser', value: <span className="text-body-2-regular text-text-secondary break-all">{ev.userAgent ?? '—'}</span>},
              ]}
            />
            <div className="flex flex-col gap-2">
              <h3 className="text-body-medium text-text-primary">Before</h3>
              {ev.before ? (
                <pre className="overflow-x-auto rounded-xl border border-separator-border bg-background-secondary-default p-3 font-mono text-caption-1-regular text-text-primary">
                  {ev.before}
                </pre>
              ) : (
                <p className="text-body-2-regular text-text-secondary">No previous state recorded.</p>
              )}
            </div>
            <div className="flex flex-col gap-2">
              <h3 className="text-body-medium text-text-primary">After</h3>
              {ev.after ? (
                <pre className="overflow-x-auto rounded-xl border border-separator-border bg-background-secondary-default p-3 font-mono text-caption-1-regular text-text-primary">
                  {ev.after}
                </pre>
              ) : (
                <p className="text-body-2-regular text-text-secondary">No new state recorded.</p>
              )}
            </div>
          </div>
        </DrawerBody>
      </Drawer>
    </>
  );
}
