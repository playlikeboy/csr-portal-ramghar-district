'use client';

import {useState} from 'react';
import {RiDeleteBinLine} from '@remixicon/react';
import {Chip, type ChipColor} from '@/components/base/badges/chip';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {Modal, ModalBody, ModalFooter, ModalHeader} from '@/components/base/modal/modal';
import {NumberField} from '@/components/base/number-field/number-field';
import {ProgressBar} from '@/components/base/progress/progress';
import {Select, SelectItem} from '@/components/base/select/select';
import {Textarea} from '@/components/base/textarea/textarea';
import {AlertBanner, EmptyStateCard} from '@/components/ui/common';
import {PagedTable} from '@/components/ui/list-pagination';
import {SimpleCell, SimpleRow} from '@/components/ui/simple-table';
import {MILESTONE_LABEL, formatDate, todayIST} from '@/lib/format';
import {createMilestoneAction, updateMilestoneAction} from '@/server/actions/milestones';
import {deleteMilestoneAction} from '@/server/actions/project-admin';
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

const CHIP_COLOR: Record<string, ChipColor> = {neutral: 'neutral', info: 'blue', success: 'lime', warning: 'orange', error: 'rose'};
const STATUS_OPTIONS = Object.entries(MILESTONE_LABEL).map(([value, m]) => ({value, label: m.label}));
const today = () => todayIST();

export function MilestoneManager({
  projectId,
  milestones,
  canManage,
  canDelete = false,
  organizations = [],
}: {
  projectId: string;
  milestones: MilestoneItem[];
  canManage: boolean;
  /** Lets a district officer remove a milestone entered by mistake. */
  canDelete?: boolean;
  organizations?: Array<{id: string; name: string}>;
}) {
  const [editing, setEditing] = useState<MilestoneItem | 'new' | null>(null);

  return (
    <div className="flex flex-col gap-3">
      {milestones.length === 0 ? (
        <EmptyStateCard
          title="No milestones defined"
          description="Milestones break implementation into dated deliverables with evidence. At least one is required before implementation can start."
          action={
            canManage ? (
              <Button variant="primary" size="small" onClick={() => setEditing('new')}>
                Add milestone
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <PagedTable pageSize={10} headers={['Milestone', 'Due', 'Status', 'Progress', ...(canManage ? ['Action'] : [])]}>
            {milestones.map((m) => {
              const overdue = m.status !== 'COMPLETED' && m.dueDate < today();
              const meta = MILESTONE_LABEL[m.status];
              return (
                <SimpleRow key={m.id}>
                  <SimpleCell>
                    <div className="flex flex-col gap-0.5">
                      <span className="font-medium text-text-primary">{m.title}</span>
                      {m.deliverable ? <span className="text-caption-1-regular text-text-secondary">{m.deliverable}</span> : null}
                      {m.ownerName ? <span className="text-caption-1-regular text-text-tertiary">Owner: {m.ownerName}</span> : null}
                    </div>
                  </SimpleCell>
                  <SimpleCell>
                    <div className="flex flex-col gap-1">
                      <span className="font-mono tabular-nums">{formatDate(m.dueDate)}</span>
                      {overdue ? (
                        <div>
                          <Chip variant="caption" color="rose">
                            Overdue
                          </Chip>
                        </div>
                      ) : null}
                    </div>
                  </SimpleCell>
                  <SimpleCell>
                    <Chip variant="caption" color={CHIP_COLOR[meta.tone] ?? 'neutral'}>
                      {meta.label}
                    </Chip>
                  </SimpleCell>
                  <SimpleCell className="min-w-[160px]">
                    <ProgressBar aria-label={`${m.title} progress`} value={m.progressPercent} showValueLabel />
                  </SimpleCell>
                  {canManage ? (
                    <SimpleCell>
                      <Button size="small" variant="secondary" onClick={() => setEditing(m)}>
                        Update
                      </Button>
                    </SimpleCell>
                  ) : null}
                </SimpleRow>
              );
            })}
          </PagedTable>
          {canManage ? (
            <div>
              <Button variant="secondary" size="small" onClick={() => setEditing('new')}>
                Add milestone
              </Button>
            </div>
          ) : null}
        </>
      )}
      {editing ? (
        <MilestoneDialog
          projectId={projectId}
          milestone={editing === 'new' ? null : editing}
          organizations={organizations}
          canDelete={canDelete}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </div>
  );
}

function MilestoneDialog({
  projectId,
  milestone,
  organizations,
  canDelete,
  onClose,
}: {
  projectId: string;
  milestone: MilestoneItem | null;
  organizations: Array<{id: string; name: string}>;
  canDelete: boolean;
  onClose: () => void;
}) {
  const {run, isPending, error, fieldErrors} = useActionRunner();
  const [title, setTitle] = useState(milestone?.title ?? '');
  const [deliverable, setDeliverable] = useState(milestone?.deliverable ?? '');
  const [dueDate, setDueDate] = useState(milestone?.dueDate ?? '');
  const [status, setStatus] = useState<MilestoneItem['status']>(milestone?.status ?? 'NOT_STARTED');
  const [progress, setProgress] = useState<number>(milestone?.progressPercent ?? 0);
  const [owner, setOwner] = useState<string>(milestone?.ownerOrganizationId ?? '');
  const [isConfirming, setIsConfirming] = useState(false);

  const save = async () => {
    const res = milestone
      ? await run(() => updateMilestoneAction({milestoneId: milestone.id, projectId, title, deliverable, dueDate, status, progressPercent: progress}))
      : await run(() => createMilestoneAction({projectId, title, deliverable, dueDate, ownerOrganizationId: owner}));
    if (res.ok) onClose();
  };

  const remove = async () => {
    if (!milestone) return;
    const res = await run(() => deleteMilestoneAction({id: milestone.id}));
    if (res.ok) onClose();
  };

  return (
    <Modal size="md" isOpen onOpenChange={(o) => (!o ? onClose() : undefined)}>
      <ModalHeader title={milestone ? 'Update milestone' : 'Add milestone'} description="Dated deliverable with expected evidence." />
      <ModalBody className="flex flex-col gap-4">
        {error ? <AlertBanner tone="danger" title={error} /> : null}
        <Input label="Title" value={title} onChange={setTitle} isRequired isInvalid={Boolean(fieldErrors.title)} errorMessage={fieldErrors.title} />
        <Textarea label="Deliverable and evidence expected" value={deliverable} onChange={setDeliverable} rows={3} />
        <Input
          label="Due date"
          type="date"
          value={dueDate}
          onChange={setDueDate}
          isRequired
          isInvalid={Boolean(fieldErrors.dueDate)}
          errorMessage={fieldErrors.dueDate}
        />
        {milestone ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select label="Status" selectedKey={status} onSelectionChange={(k) => k && setStatus(String(k) as MilestoneItem['status'])}>
              {STATUS_OPTIONS.map((o) => (
                <SelectItem key={o.value} id={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </Select>
            <NumberField label="Progress (%)" value={progress} onChange={(v) => setProgress(Number.isFinite(v) ? v : 0)} minValue={0} maxValue={100} />
          </div>
        ) : organizations.length > 0 ? (
          <Select label="Responsible organization" selectedKey={owner} onSelectionChange={(k) => setOwner(String(k ?? ''))}>
            <SelectItem id="">Unassigned</SelectItem>
            {organizations.map((o) => (
              <SelectItem key={o.id} id={o.id}>
                {o.name}
              </SelectItem>
            ))}
          </Select>
        ) : null}
      </ModalBody>
      <ModalFooter>
        {milestone && canDelete ? (
          <Button
            variant="ghost"
            size="small"
            className="me-auto text-text-error-primary"
            leadingIcon={RiDeleteBinLine}
            disabled={isPending}
            onClick={() => (isConfirming ? void remove() : setIsConfirming(true))}
          >
            {isConfirming ? 'Delete for good?' : 'Delete'}
          </Button>
        ) : null}
        <Button variant="ghost" size="small" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="primary" size="small" disabled={isPending} onClick={() => void save()}>
          {isPending ? 'Saving…' : milestone ? 'Save changes' : 'Add milestone'}
        </Button>
      </ModalFooter>
    </Modal>
  );
}
