'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {RiSaveLine} from '@remixicon/react';
import {RecordActions} from '@/components/admin/record-actions';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {Modal, ModalBody, ModalFooter, ModalHeader} from '@/components/base/modal/modal';
import {Select, SelectItem} from '@/components/base/select/select';
import {Textarea} from '@/components/base/textarea/textarea';
import {useActionRunner} from '@/components/monitoring/use-action-runner';
import {MultiSelect} from '@/components/ui/multi-select';
import {deletePartnershipAction, editPartnershipAction} from '@/server/actions/partnerships';

type EditInput = Parameters<typeof editPartnershipAction>[0];

const SCHEDULES: Array<{id: EditInput['reportingSchedule']; label: string}> = [
  {id: 'MONTHLY', label: 'Monthly'},
  {id: 'QUARTERLY', label: 'Quarterly'},
  {id: 'HALF_YEARLY', label: 'Half-yearly'},
  {id: 'ANNUAL', label: 'Yearly'},
];

export interface EditablePartnership {
  id: string;
  agreementReference: string;
  effectiveDate: string;
  endDate: string | null;
  responsibilities: string | null;
  reportingSchedule: string;
  funderIds: string[];
  agencyIds: string[];
  updatedAt: Date;
}

interface PartyOption {
  value: string;
  label: string;
}

function PartnershipEditForm({partnership: p, funders, agencies, onClose}: {partnership: EditablePartnership; funders: PartyOption[]; agencies: PartyOption[]; onClose: () => void}) {
  const {run, isPending, error, fieldError} = useActionRunner();
  const [reference, setReference] = useState(p.agreementReference);
  const [effective, setEffective] = useState(p.effectiveDate);
  const [end, setEnd] = useState(p.endDate ?? '');
  const [schedule, setSchedule] = useState(SCHEDULES.find((s) => s.id === p.reportingSchedule)?.id ?? 'QUARTERLY');
  const [responsibilities, setResponsibilities] = useState(p.responsibilities ?? '');
  const [funderIds, setFunderIds] = useState(p.funderIds);
  const [agencyIds, setAgencyIds] = useState(p.agencyIds);
  const canSave = Boolean(reference.trim() && effective && funderIds.length);

  const save = async () => {
    const res = await run(() =>
      editPartnershipAction({
        partnershipId: p.id,
        loadedAt: new Date(p.updatedAt).toISOString(),
        agreementReference: reference,
        effectiveDate: effective,
        endDate: end,
        responsibilities,
        reportingSchedule: schedule,
        funderOrganizationIds: funderIds,
        agencyOrganizationIds: agencyIds,
      }),
    );
    if (res.ok) onClose();
  };

  return (
    <Modal isOpen onOpenChange={(open) => !open && !isPending && onClose()} size="lg" isDismissable={false}>
      <ModalHeader title="Edit partnership" description={p.agreementReference} />
      <ModalBody className="flex flex-col gap-3">
        {error ? (
          <p role="alert" className="text-body-2-medium text-text-error-primary">
            {error}
          </p>
        ) : null}
        <Input label="Agreement / MoU reference" value={reference} onChange={setReference} maxLength={200} isRequired isInvalid={Boolean(fieldError('agreementReference'))} errorMessage={fieldError('agreementReference')} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Input label="Starts" type="date" value={effective} onChange={setEffective} isRequired isInvalid={Boolean(fieldError('effectiveDate'))} errorMessage={fieldError('effectiveDate')} />
          <Input label="Ends" type="date" value={end} onChange={setEnd} />
          <Select label="Reports" selectedKey={schedule} onSelectionChange={(k) => k && setSchedule(k as EditInput['reportingSchedule'])}>
            {SCHEDULES.map((s) => (
              <SelectItem key={s.id} id={s.id}>
                {s.label}
              </SelectItem>
            ))}
          </Select>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <MultiSelect label="CSR funders *" options={funders} value={funderIds} onChange={setFunderIds} hasSearch />
          <MultiSelect label="Implementing agencies" options={agencies} value={agencyIds} onChange={setAgencyIds} hasSearch />
        </div>
        <Textarea label="Responsibilities" value={responsibilities} onChange={setResponsibilities} rows={4} maxLength={4000} />
      </ModalBody>
      <ModalFooter>
        <div className="flex w-full flex-wrap justify-end gap-2">
          <Button variant="ghost" size="small" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button variant="primary" size="small" leadingIcon={RiSaveLine} isLoading={isPending} disabled={isPending || !canSave} onClick={() => void save()}>
            Save
          </Button>
        </div>
      </ModalFooter>
    </Modal>
  );
}

/** Edit and delete at the top of a partnership page. */
export function PartnershipRecordActions(props: {partnership: EditablePartnership; funders: PartyOption[]; agencies: PartyOption[]}) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const {partnership} = props;
  return (
    <>
      <RecordActions
        noun="partnership"
        name={partnership.agreementReference}
        onEdit={() => setIsEditing(true)}
        onDelete={(reason) => deletePartnershipAction({partnershipId: partnership.id, reason})}
        onDeleted={() => router.replace('/admin/partnerships')}
        deleteNote="The project and its money stay as they are. A copy stays in the audit trail."
      />
      {isEditing ? <PartnershipEditForm {...props} onClose={() => setIsEditing(false)} /> : null}
    </>
  );
}
