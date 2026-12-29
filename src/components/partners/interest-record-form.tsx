'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {RiAddLine, RiSaveLine} from '@remixicon/react';
import {RecordActions} from '@/components/admin/record-actions';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {Modal, ModalBody, ModalFooter, ModalHeader} from '@/components/base/modal/modal';
import {Select, SelectItem} from '@/components/base/select/select';
import {Textarea} from '@/components/base/textarea/textarea';
import {useActionRunner} from '@/components/monitoring/use-action-runner';
import {addInterestAction, deleteInterestAction, editInterestAction} from '@/server/actions/interests-admin';

interface Option {
  id: string;
  label: string;
}

/** What the form edits on an interest that is already in the list. */
export interface EditableInterest {
  id: string;
  /** "Company → project", for the dialogs. */
  name: string;
  interestScope: string;
  proposedSupport: string | null;
  indicativeAmount: string | null;
  nextAction: string | null;
  nextActionDue: string | null;
  updatedAt: Date;
}

/** Amounts come from the database as "500000.00". */
const plainAmount = (v: string | null) => (v === null ? '' : String(Number(v)));

function InterestForm({interest, companies = [], projects = [], onClose, onAdded}: {interest: EditableInterest | null; companies?: Option[]; projects?: Option[]; onClose: () => void; onAdded?: (id: string) => void}) {
  const {run, isPending, error, fieldError} = useActionRunner();
  const [organizationId, setOrganizationId] = useState<string | null>(null);
  const [projectId, setProjectId] = useState<string | null>(null);
  const [scope, setScope] = useState(interest?.interestScope ?? '');
  const [support, setSupport] = useState(interest?.proposedSupport ?? '');
  const [amount, setAmount] = useState(plainAmount(interest?.indicativeAmount ?? null));
  const [nextAction, setNextAction] = useState(interest?.nextAction ?? '');
  const [due, setDue] = useState(interest?.nextActionDue ?? '');
  const canSave = Boolean(scope.trim() && (interest || (organizationId && projectId)));

  const save = async () => {
    const terms = {interestScope: scope, proposedSupport: support, indicativeAmount: amount, nextAction, nextActionDue: due};
    if (interest) {
      const res = await run(() => editInterestAction({...terms, interestId: interest.id, loadedAt: new Date(interest.updatedAt).toISOString()}));
      if (res.ok) onClose();
      return;
    }
    const res = await run(() => addInterestAction({...terms, organizationId: organizationId ?? '', projectId: projectId ?? ''}));
    if (!res.ok) return;
    onClose();
    onAdded?.(res.data.id);
  };

  return (
    <Modal isOpen onOpenChange={(open) => !open && !isPending && onClose()} size="lg" isDismissable={false}>
      <ModalHeader title={interest ? 'Edit interest' : 'Add interest'} description={interest?.name} />
      <ModalBody className="flex flex-col gap-3">
        {error ? (
          <p role="alert" className="text-body-2-medium text-text-error-primary">
            {error}
          </p>
        ) : null}
        {interest ? null : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Select label="Company" placeholder="Choose" isRequired selectedKey={organizationId ?? undefined} onSelectionChange={(k) => setOrganizationId(k ? String(k) : null)}>
              {companies.map((c) => (
                <SelectItem key={c.id} id={c.id}>
                  {c.label}
                </SelectItem>
              ))}
            </Select>
            <Select label="Project" placeholder="Choose" isRequired selectedKey={projectId ?? undefined} onSelectionChange={(k) => setProjectId(k ? String(k) : null)}>
              {projects.map((p) => (
                <SelectItem key={p.id} id={p.id}>
                  {p.label}
                </SelectItem>
              ))}
            </Select>
          </div>
        )}
        <Textarea label="What they want to support" value={scope} onChange={setScope} rows={2} maxLength={2000} isRequired isInvalid={Boolean(fieldError('interestScope'))} hint={fieldError('interestScope')} />
        <Textarea label="Kind of support" value={support} onChange={setSupport} rows={2} maxLength={2000} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Input label="Likely amount (₹)" inputMode="decimal" value={amount} onChange={setAmount} isInvalid={Boolean(fieldError('indicativeAmount'))} errorMessage={fieldError('indicativeAmount')} />
          <Input label="Next step" value={nextAction} onChange={setNextAction} maxLength={500} />
          <Input label="Due" type="date" value={due} onChange={setDue} />
        </div>
      </ModalBody>
      <ModalFooter>
        <div className="flex w-full flex-wrap justify-end gap-2">
          <Button variant="ghost" size="small" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button variant="primary" size="small" leadingIcon={RiSaveLine} isLoading={isPending} disabled={isPending || !canSave} onClick={() => void save()}>
            {interest ? 'Save' : 'Add interest'}
          </Button>
        </div>
      </ModalFooter>
    </Modal>
  );
}

export function AddInterestButton({companies, projects}: {companies: Option[]; projects: Option[]}) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button variant="primary" size="small" leadingIcon={RiAddLine} onClick={() => setIsOpen(true)}>
        Add interest
      </Button>
      {isOpen ? <InterestForm interest={null} companies={companies} projects={projects} onClose={() => setIsOpen(false)} onAdded={(id) => router.push(`/admin/partner-interests/${id}`)} /> : null}
    </>
  );
}

/** Edit and delete for one interest, in a table row or at the top of its own page. */
export function InterestRecordActions({interest, isCompact = false}: {interest: EditableInterest; isCompact?: boolean}) {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  return (
    <>
      <RecordActions
        noun="interest"
        name={interest.name}
        isCompact={isCompact}
        onEdit={() => setIsEditing(true)}
        onDelete={(reason) => deleteInterestAction({interestId: interest.id, reason})}
        onDeleted={isCompact ? undefined : () => router.replace('/admin/partner-interests')}
        deleteNote="Its follow-up log goes too. A copy stays in the audit trail."
      />
      {isEditing ? <InterestForm interest={interest} onClose={() => setIsEditing(false)} /> : null}
    </>
  );
}
