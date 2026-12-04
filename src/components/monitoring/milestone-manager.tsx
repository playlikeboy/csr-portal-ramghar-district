'use client';

import {useState} from 'react';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Table, TableHeader, TableBody, TableRow, TableCell, TableHeaderCell} from '@astryxdesign/core/Table';
import {Text} from '@astryxdesign/core/Text';
import {Badge} from '@astryxdesign/core/Badge';
import {Button} from '@astryxdesign/core/Button';
import {ProgressBar} from '@astryxdesign/core/ProgressBar';
import {Dialog, DialogHeader} from '@astryxdesign/core/Dialog';
import {TextInput} from '@astryxdesign/core/TextInput';
import {TextArea} from '@astryxdesign/core/TextArea';
import {DateInput} from '@astryxdesign/core/DateInput';
import type {ISODateString} from '@astryxdesign/core/utils';
import {Selector} from '@astryxdesign/core/Selector';
import {NumberInput} from '@astryxdesign/core/NumberInput';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Banner} from '@astryxdesign/core/Banner';
import {MILESTONE_LABEL, formatDate} from '@/lib/format';
import {createMilestoneAction, updateMilestoneAction} from '@/server/actions/milestones';
import {useActionRunner} from './use-action-runner';

export interface MilestoneItem {
  id: string;
  title: string;
  deliverable: string | null;
  dueDate: string;
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'AT_RISK' | 'DELAYED' | 'COMPLETED';
  progressPercent: number;
  ownerOrganizationId?: string | null;
  ownerName?: string | null;
}

const BADGE = {neutral: 'neutral', info: 'info', success: 'success', warning: 'warning', error: 'error'} as const;
const STATUS_OPTIONS = Object.entries(MILESTONE_LABEL).map(([value, m]) => ({value, label: m.label}));
const today = () => new Date().toISOString().slice(0, 10);

/**
 * Milestone list + add/edit dialogs. Permission is enforced on the server (milestone.manage + department scope);
 * `canManage` only decides whether edit controls are shown.
 */
export function MilestoneManager({
  projectId,
  milestones,
  canManage,
  organizations = [],
}: {
  projectId: string;
  milestones: MilestoneItem[];
  canManage: boolean;
  organizations?: Array<{id: string; name: string}>;
}) {
  const [editing, setEditing] = useState<MilestoneItem | 'new' | null>(null);

  return (
    <VStack gap={3}>
      {milestones.length === 0 ? (
        <EmptyState
          isCompact
          title="No milestones defined"
          description="Milestones break implementation into dated deliverables with evidence. At least one is required before implementation can start."
          actions={canManage ? <Button label="Add milestone" variant="primary" onClick={() => setEditing('new')} /> : undefined}
        />
      ) : (
        <>
          <Table density="compact" hasHover>
            <TableHeader>
              <TableRow>
                <TableHeaderCell>Milestone</TableHeaderCell>
                <TableHeaderCell>Due</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
                <TableHeaderCell>Progress</TableHeaderCell>
                {canManage ? <TableHeaderCell>Action</TableHeaderCell> : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {milestones.map((m) => {
                const overdue = m.status !== 'COMPLETED' && m.dueDate < today();
                const meta = MILESTONE_LABEL[m.status];
                return (
                  <TableRow key={m.id}>
                    <TableCell>
                      <VStack gap={0.5}>
                        <Text weight="medium">{m.title}</Text>
                        {m.deliverable ? (
                          <Text type="supporting" size="sm">
                            {m.deliverable}
                          </Text>
                        ) : null}
                        {m.ownerName ? (
                          <Text type="supporting" size="sm">
                            Owner: {m.ownerName}
                          </Text>
                        ) : null}
                      </VStack>
                    </TableCell>
                    <TableCell>
                      <VStack gap={0.5}>
                        <Text hasTabularNumbers>{formatDate(m.dueDate)}</Text>
                        {overdue ? <Badge variant="error" label="Overdue" /> : null}
                      </VStack>
                    </TableCell>
                    <TableCell>
                      <Badge variant={BADGE[meta.tone]} label={meta.label} />
                    </TableCell>
                    <TableCell>
                      <ProgressBar label={`${m.title} progress`} isLabelHidden value={m.progressPercent} hasValueLabel variant={m.status === 'COMPLETED' ? 'success' : overdue ? 'error' : 'accent'} />
                    </TableCell>
                    {canManage ? (
                      <TableCell>
                        <Button size="sm" label="Update" onClick={() => setEditing(m)} />
                      </TableCell>
                    ) : null}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
          {canManage ? (
            <HStack>
              <Button label="Add milestone" onClick={() => setEditing('new')} />
            </HStack>
          ) : null}
        </>
      )}
      {editing ? <MilestoneDialog projectId={projectId} milestone={editing === 'new' ? null : editing} organizations={organizations} onClose={() => setEditing(null)} /> : null}
    </VStack>
  );
}

function MilestoneDialog({projectId, milestone, organizations, onClose}: {projectId: string; milestone: MilestoneItem | null; organizations: Array<{id: string; name: string}>; onClose: () => void}) {
  const {run, isPending, error, fieldStatus} = useActionRunner();
  const [title, setTitle] = useState(milestone?.title ?? '');
  const [deliverable, setDeliverable] = useState(milestone?.deliverable ?? '');
  const [dueDate, setDueDate] = useState<ISODateString | undefined>(milestone?.dueDate as ISODateString | undefined);
  const [status, setStatus] = useState<MilestoneItem['status']>(milestone?.status ?? 'NOT_STARTED');
  const [progress, setProgress] = useState<number>(milestone?.progressPercent ?? 0);
  const [owner, setOwner] = useState<string | null>(milestone?.ownerOrganizationId ?? null);

  const save = async () => {
    const res = milestone
      ? await run(() => updateMilestoneAction({milestoneId: milestone.id, projectId, title, deliverable, dueDate, status, progressPercent: progress}))
      : await run(() => createMilestoneAction({projectId, title, deliverable, dueDate: dueDate ?? '', ownerOrganizationId: owner ?? ''}));
    if (res.ok) onClose();
  };

  return (
    <Dialog isOpen onOpenChange={(o) => (o ? undefined : onClose())} width={560} purpose="form" padding={5}>
      <VStack gap={4}>
        <DialogHeader title={milestone ? 'Update milestone' : 'Add milestone'} subtitle="Dated deliverable with expected evidence." onOpenChange={(o) => (o ? undefined : onClose())} />
        {error ? <Banner status="error" title={error} /> : null}
        <TextInput label="Title" value={title} onChange={setTitle} isRequired status={fieldStatus('title')} />
        <TextArea label="Deliverable and evidence expected" value={deliverable} onChange={setDeliverable} rows={3} isOptional />
        <DateInput label="Due date" value={dueDate} onChange={setDueDate} isRequired status={fieldStatus('dueDate')} />
        {milestone ? (
          <HStack gap={3} wrap="wrap">
            <Selector label="Status" options={STATUS_OPTIONS} value={status} onChange={(v) => v && setStatus(v as MilestoneItem['status'])} width={220} />
            <NumberInput label="Progress" units="%" value={progress} onChange={setProgress} min={0} max={100} isIntegerOnly width={140} />
          </HStack>
        ) : organizations.length > 0 ? (
          <Selector label="Responsible organization" options={organizations.map((o) => ({value: o.id, label: o.name}))} value={owner} hasClear onChange={setOwner} isOptional />
        ) : null}
        <HStack gap={2} hAlign="end">
          <Button label="Cancel" variant="ghost" onClick={onClose} />
          <Button label={milestone ? 'Save changes' : 'Add milestone'} variant="primary" isLoading={isPending} onClick={() => void save()} />
        </HStack>
      </VStack>
    </Dialog>
  );
}
