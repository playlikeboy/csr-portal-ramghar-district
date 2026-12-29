'use client';

import {useState, type ComponentType} from 'react';
import {RiDeleteBinLine, RiLockUnlockLine, RiPencilLine, RiSnowflakeLine} from '@remixicon/react';
import {Button, ButtonLink} from '@/components/base/buttons/button';
import {Modal, ModalBody, ModalFooter, ModalHeader} from '@/components/base/modal/modal';
import {Textarea} from '@/components/base/textarea/textarea';
import {useActionRunner} from '@/components/monitoring/use-action-runner';
import type {ActionResult} from '@/server/action';

type Outcome = Promise<ActionResult<undefined>>;

interface ReasonDialogProps {
  title: string;
  description: string;
  confirmLabel: string;
  isDanger?: boolean;
  icon: ComponentType<{className?: string}>;
  onConfirm: (reason: string) => Outcome;
  onClose: () => void;
  onDone?: () => void;
}

/** Asks why, then acts. The reason goes to the audit trail. */
export function ReasonDialog({title, description, confirmLabel, isDanger = false, icon, onConfirm, onClose, onDone}: ReasonDialogProps) {
  const {run, isPending, error, fieldError} = useActionRunner();
  const [reason, setReason] = useState('');
  const canConfirm = reason.trim().length > 0 && !isPending;

  const confirm = async () => {
    const res = await run(() => onConfirm(reason.trim()), {onSuccess: onDone});
    if (res.ok) onClose();
  };

  return (
    <Modal isOpen onOpenChange={(open) => !open && !isPending && onClose()} size="sm" isDismissable={!isPending}>
      <ModalHeader title={title} description={description} />
      <ModalBody className="flex flex-col gap-3">
        {error ? (
          <p role="alert" className="text-body-2-medium text-text-error-primary">
            {fieldError('reason') ?? error}
          </p>
        ) : null}
        <Textarea label="Reason" hint="Saved in the audit trail." value={reason} onChange={setReason} rows={3} maxLength={500} isRequired autoFocus />
      </ModalBody>
      <ModalFooter>
        <div className="flex w-full flex-wrap justify-end gap-2">
          <Button variant="ghost" size="small" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button variant={isDanger ? 'danger' : 'primary'} size="small" leadingIcon={icon} isLoading={isPending} disabled={!canConfirm} onClick={() => void confirm()}>
            {confirmLabel}
          </Button>
        </div>
      </ModalFooter>
    </Modal>
  );
}

export interface RecordActionsProps {
  /** What the record is, in lower case: "project", "fund entry". */
  noun: string;
  /** The record itself, for the dialogs and for screen readers. */
  name: string;
  isFrozen?: boolean;
  /** Icons without text, for table rows. */
  isCompact?: boolean;
  editHref?: string;
  onEdit?: () => void;
  onFreeze?: (reason: string) => Outcome;
  onUnfreeze?: () => Outcome;
  onDelete?: (reason: string) => Outcome;
  onDeleted?: () => void;
  freezeNote?: string;
  deleteNote: string;
}

/** Edit, freeze and delete for one record. A frozen record offers only Unfreeze. */
export function RecordActions({
  noun,
  name,
  isFrozen = false,
  isCompact = false,
  editHref,
  onEdit,
  onFreeze,
  onUnfreeze,
  onDelete,
  onDeleted,
  freezeNote = '',
  deleteNote,
}: RecordActionsProps) {
  const {run, isPending} = useActionRunner();
  const [dialog, setDialog] = useState<'freeze' | 'delete' | null>(null);

  const look = (label: string) => ({
    size: 'small' as const,
    iconOnly: isCompact,
    'aria-label': `${label} ${name}`,
    title: isCompact ? label : undefined,
    children: isCompact ? undefined : label,
  });

  if (isFrozen) {
    if (!onUnfreeze) return null;
    return (
      <div className="flex shrink-0">
        <Button {...look('Unfreeze')} variant="secondary" leadingIcon={RiLockUnlockLine} isLoading={isPending} disabled={isPending} onClick={() => void run(onUnfreeze)} />
      </div>
    );
  }

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
      {editHref ? <ButtonLink {...look('Edit')} href={editHref} variant="secondary" leadingIcon={RiPencilLine} /> : null}
      {onEdit ? <Button {...look('Edit')} variant="secondary" leadingIcon={RiPencilLine} onClick={onEdit} /> : null}
      {onFreeze ? <Button {...look('Freeze')} variant="secondary" leadingIcon={RiSnowflakeLine} onClick={() => setDialog('freeze')} /> : null}
      {onDelete ? <Button {...look('Delete')} variant="ghost" className="text-text-error-primary" leadingIcon={RiDeleteBinLine} onClick={() => setDialog('delete')} /> : null}

      {dialog === 'freeze' && onFreeze ? (
        <ReasonDialog title={`Freeze this ${noun}?`} description={`${name}. ${freezeNote}`} confirmLabel="Freeze" icon={RiSnowflakeLine} onConfirm={onFreeze} onClose={() => setDialog(null)} />
      ) : null}
      {dialog === 'delete' && onDelete ? (
        <ReasonDialog
          title={`Delete this ${noun}?`}
          description={`${name}. ${deleteNote}`}
          confirmLabel="Delete"
          isDanger
          icon={RiDeleteBinLine}
          onConfirm={onDelete}
          onClose={() => setDialog(null)}
          onDone={onDeleted}
        />
      ) : null}
    </div>
  );
}
