'use client';

import {useState} from 'react';
import {RiAddLine, RiDeleteBinLine} from '@remixicon/react';
import {ReasonDialog, RecordActions} from '@/components/admin/record-actions';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {Modal, ModalBody, ModalFooter, ModalHeader} from '@/components/base/modal/modal';
import {todayIST} from '@/lib/format';
import {addMeasuredValueAction, deleteIndicatorAction, deleteMeasuredValueAction} from '@/server/actions/monitoring-review';
import {IndicatorForm, type EditableIndicator} from './indicator-form';
import {useActionRunner} from './use-action-runner';

function ValueForm({indicator, onClose}: {indicator: EditableIndicator; onClose: () => void}) {
  const {run, isPending, error, fieldError} = useActionRunner();
  const [value, setValue] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState(todayIST());
  const [method, setMethod] = useState('');
  const [evidence, setEvidence] = useState('');
  const canSave = Boolean(value.trim() && start && end);

  const save = async () => {
    const res = await run(() => addMeasuredValueAction({indicatorId: indicator.id, periodStart: start, periodEnd: end, actualValue: value.trim(), measurementMethod: method, evidenceSource: evidence}));
    if (res.ok) onClose();
  };

  return (
    <Modal isOpen onOpenChange={(open) => !open && !isPending && onClose()} size="md" isDismissable={!isPending}>
      <ModalHeader title="Add value" description={indicator.name} />
      <ModalBody className="flex flex-col gap-3">
        {error ? (
          <p role="alert" className="text-body-2-medium text-text-error-primary">
            {error}
          </p>
        ) : null}
        <Input label={`Value (${indicator.unit})`} inputMode="decimal" value={value} onChange={setValue} isRequired autoFocus isInvalid={Boolean(fieldError('actualValue'))} errorMessage={fieldError('actualValue')} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input label="From" type="date" value={start} onChange={setStart} isRequired isInvalid={Boolean(fieldError('periodStart'))} errorMessage={fieldError('periodStart')} />
          <Input label="To" type="date" value={end} onChange={setEnd} isRequired isInvalid={Boolean(fieldError('periodEnd'))} errorMessage={fieldError('periodEnd')} />
        </div>
        <Input label="How it was measured" value={method} onChange={setMethod} maxLength={1000} />
        <Input label="Evidence" value={evidence} onChange={setEvidence} maxLength={500} placeholder="Register, survey, site visit" />
      </ModalBody>
      <ModalFooter>
        <div className="flex w-full flex-wrap justify-end gap-2">
          <Button variant="ghost" size="small" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button variant="primary" size="small" leadingIcon={RiAddLine} isLoading={isPending} disabled={isPending || !canSave} onClick={() => void save()}>
            Add value
          </Button>
        </div>
      </ModalFooter>
    </Modal>
  );
}

/** Add a value, edit and delete for one indicator. */
export function IndicatorActions({indicator}: {indicator: EditableIndicator}) {
  const [dialog, setDialog] = useState<'edit' | 'value' | null>(null);
  const close = () => setDialog(null);
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <Button variant="secondary" size="small" leadingIcon={RiAddLine} onClick={() => setDialog('value')}>
        Add value
      </Button>
      <RecordActions
        noun="indicator"
        name={indicator.name}
        isCompact
        onEdit={() => setDialog('edit')}
        onDelete={(reason) => deleteIndicatorAction({id: indicator.id, reason})}
        deleteNote="Its values go too. A copy stays in the audit trail."
      />
      {dialog === 'edit' ? <IndicatorForm indicator={indicator} onClose={close} /> : null}
      {dialog === 'value' ? <ValueForm indicator={indicator} onClose={close} /> : null}
    </div>
  );
}

export function DeleteValueButton({id, name}: {id: string; name: string}) {
  const [isAsking, setIsAsking] = useState(false);
  return (
    <>
      <Button size="small" variant="ghost" iconOnly aria-label={`Delete value ${name}`} title="Delete" className="text-text-error-primary" leadingIcon={RiDeleteBinLine} onClick={() => setIsAsking(true)} />
      {isAsking ? (
        <ReasonDialog title="Delete this value?" description={name} confirmLabel="Delete" isDanger icon={RiDeleteBinLine} onConfirm={(reason) => deleteMeasuredValueAction({id, reason})} onClose={() => setIsAsking(false)} />
      ) : null}
    </>
  );
}
