'use client';

import {useState} from 'react';
import {Drawer} from '@astryxdesign/core/Drawer';
import {DrawerHeader} from '@astryxdesign/core/Drawer';
import {VStack} from '@astryxdesign/core/Stack';
import {Button} from '@astryxdesign/core/Button';
import {Text} from '@astryxdesign/core/Text';
import {Heading} from '@astryxdesign/core/Heading';
import {MetadataList, MetadataListItem} from '@astryxdesign/core/MetadataList';
import {CodeBlock} from '@astryxdesign/core/CodeBlock';
import {Link} from '@astryxdesign/core/Link';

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
      <Button size="sm" variant="ghost" label="Details" onClick={() => setOpen(true)} />
      <Drawer isOpen={open} onOpenChange={setOpen} label="Audit event details" width={560} padding={5}>
        <VStack gap={4}>
          <DrawerHeader title={ev.action} onOpenChange={setOpen} />
          <MetadataList>
            <MetadataListItem label="Time (UTC)">{ev.time}</MetadataListItem>
            <MetadataListItem label="Actor">{ev.actorId ? <Link href={`/admin/audit-logs?actor=${ev.actorId}`}>{ev.actor}</Link> : ev.actor}</MetadataListItem>
            <MetadataListItem label="Role">{ev.role ?? '—'}</MetadataListItem>
            <MetadataListItem label="Target">{ev.targetId ? <Link href={`/admin/audit-logs?targetType=${ev.targetType}&targetId=${encodeURIComponent(ev.targetId)}`}>{`${ev.targetType} · ${ev.targetId}`}</Link> : ev.targetType}</MetadataListItem>
            <MetadataListItem label="Summary">{ev.summary ?? '—'}</MetadataListItem>
            <MetadataListItem label="IP address">{ev.ip ?? '—'}</MetadataListItem>
            <MetadataListItem label="Browser">
              <Text size="sm" type="supporting">
                {ev.userAgent ?? '—'}
              </Text>
            </MetadataListItem>
          </MetadataList>
          <VStack gap={2}>
            <Heading level={3}>Before</Heading>
            {ev.before ? <CodeBlock code={ev.before} language="json" /> : <Text type="supporting">No previous state recorded.</Text>}
          </VStack>
          <VStack gap={2}>
            <Heading level={3}>After</Heading>
            {ev.after ? <CodeBlock code={ev.after} language="json" /> : <Text type="supporting">No new state recorded.</Text>}
          </VStack>
        </VStack>
      </Drawer>
    </>
  );
}
