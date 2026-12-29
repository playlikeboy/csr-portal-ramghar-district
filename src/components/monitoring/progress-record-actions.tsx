'use client';

import {useState} from 'react';
import {RiAddLine} from '@remixicon/react';
import {RecordActions} from '@/components/admin/record-actions';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {Modal, ModalBody, ModalFooter, ModalHeader} from '@/components/base/modal/modal';
import {Select, SelectItem} from '@/components/base/select/select';
import {Textarea} from '@/components/base/textarea/textarea';
import {todayIST} from '@/lib/format';
import {addProgressUpdateAction, deleteProgressUpdateAction} from '@/server/actions/monitoring-review';
import {useActionRunner} from './use-action-runner';

export interface ProgressOptions {
  projects: Array<{id: string; label: string}>;
  milestones: Array<{id: string; projectId: string; title: string}>;
}

const NO_MILESTONE = 'NONE';

function ProgressForm({projects, milestones, onClose}: ProgressOptions & {onClose: () => void}) {
  const {run, isPending, error, fieldError} = useActionRunner();
  const [projectId, setProjectId] = useState<string | null>(null);
  const [milestoneId, setMilestoneId] = useState(NO_MILESTONE);
  const [percent, setPercent] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState(todayIST());
  const [narrative, setNarrative] = useState('');
  const own = milestones.filter((m) => m.projectId === projectId);
  const hasMilestone = milestoneId !== NO_MILESTONE;
  const canSave = Boolean(projectId && start && end && narrative.trim());

  const save = async () => {
    const res = await run(() =>
      addProgressUpdateAction({projectId: projectId ?? '', milestoneId: hasMilestone ? milestoneId : null, periodStart: start, periodEnd: end, narrative, milestoneProgressPercent: hasMilestone ? percent.trim() : null}),
    );
    if (res.ok) onClose();
  };

  return (
    <Modal isOpen onOpenChange={(open) => !open && !isPending && onClose()} size="md" isDismissable={!isPending}>
      <ModalHeader title="Add progress" />
      <ModalBody className="flex flex-col gap-3">
        {error ? (
          <p role="alert" className="text-body-2-medium text-text-error-primary">
            {error}
          </p>
        ) : null}
        <Select
          label="Project"
          placeholder="Select project"
          selectedKey={projectId ?? undefined}
          onSelectionChange={(k) => {
            setProjectId(k ? String(k) : null);
            setMilestoneId(NO_MILESTONE);
          }}
          isRequired
        >
          {projects.map((p) => (
            <SelectItem key={p.id} id={p.id}>
              {p.label}
            </SelectItem>
          ))}
        </Select>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input label="From" type="date" value={start} onChange={setStart} isRequired isInvalid={Boolean(fieldError('periodStart'))} errorMessage={fieldError('periodStart')} />
          <Input label="To" type="date" value={end} onChange={setEnd} isRequired isInvalid={Boolean(fieldError('periodEnd'))} errorMessage={fieldError('periodEnd')} />
        </div>
        <Textarea label="What was done" value={narrative} onChange={setNarrative} rows={4} maxLength={5000} isRequired isInvalid={Boolean(fieldError('narrative'))} hint={fieldError('narrative')} />
        {own.length ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select label="Milestone" selectedKey={milestoneId} onSelectionChange={(k) => setMilestoneId(k ? String(k) : NO_MILESTONE)}>
              {[{id: NO_MILESTONE, title: 'None'}, ...own].map((m) => (
                <SelectItem key={m.id} id={m.id}>
                  {m.title}
                </SelectItem>
              ))}
            </Select>
            {hasMilestone ? (
              <Input label="Milestone done (%)" inputMode="numeric" value={percent} onChange={setPercent} isInvalid={Boolean(fieldError('milestoneProgressPercent'))} errorMessage={fieldError('milestoneProgressPercent')} />
            ) : null}
          </div>
        ) : null}
      </ModalBody>
      <ModalFooter>
        <div className="flex w-full flex-wrap justify-end gap-2">
          <Button variant="ghost" size="small" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button variant="primary" size="small" leadingIcon={RiAddLine} isLoading={isPending} disabled={isPending || !canSave} onClick={() => void save()}>
            Add progress
          </Button>
        </div>
      </ModalFooter>
    </Modal>
  );
}

export function AddProgressButton(options: ProgressOptions) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button variant="primary" size="small" leadingIcon={RiAddLine} onClick={() => setIsOpen(true)}>
        Add progress
      </Button>
      {isOpen ? <ProgressForm {...options} onClose={() => setIsOpen(false)} /> : null}
    </>
  );
}

export function DeleteProgressButton({id, name}: {id: string; name: string}) {
  return (
    <RecordActions
      noun="progress report"
      name={name}
      isCompact
      onDelete={(reason) => deleteProgressUpdateAction({id, reason})}
      deleteNote="The milestone keeps its present percentage. A copy stays in the audit trail."
    />
  );
}
