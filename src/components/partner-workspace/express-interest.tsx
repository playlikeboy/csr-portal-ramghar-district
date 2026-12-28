'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {Button} from '@/components/base/buttons/button';
import {Checkbox} from '@/components/base/checkbox/checkbox';
import {Modal, ModalBody, ModalFooter, ModalHeader} from '@/components/base/modal/modal';
import {NumberField} from '@/components/base/number-field/number-field';
import {Select, SelectItem} from '@/components/base/select/select';
import {Textarea} from '@/components/base/textarea/textarea';
import {toast} from '@/components/base/toast/toast';
import {AlertBanner} from '@/components/ui/common';
import {expressInterestAction, withdrawInterestAction} from '@/server/actions/interests';

export interface ContactOption {
  id: string;
  name: string;
  designation: string | null;
}

/**
 * Expression-of-interest dialog. Makes the non-binding nature explicit and requires an acknowledgement.
 * When the organization is not verified, the button explains why it is unavailable instead of failing later.
 */
export function ExpressInterest({
  projectId,
  projectTitle,
  contacts,
  defaultContactId,
  blockedReason,
  isPartnerAgency,
}: {
  projectId: string;
  projectTitle: string;
  contacts: ContactOption[];
  defaultContactId: string;
  blockedReason: string | null;
  isPartnerAgency?: boolean;
}) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [scope, setScope] = useState('');
  const [support, setSupport] = useState('');
  const [amountLakh, setAmountLakh] = useState<number | null>(null);
  const [contact, setContact] = useState<string>(defaultContactId);
  const [ack, setAck] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const submit = async () => {
    setIsSaving(true);
    setFormError(null);
    const res = await expressInterestAction({
      projectId,
      interestScope: scope,
      proposedSupport: support,
      indicativeAmount: amountLakh && amountLakh > 0 ? Math.round(amountLakh * 1e5) : '',
      contactUserId: contact,
      acknowledgedNonCommitment: ack,
    });
    setIsSaving(false);
    if (!res.ok) {
      setErrors(res.fieldErrors ?? {});
      setFormError(res.error);
      return;
    }
    setIsOpen(false);
    setScope('');
    setSupport('');
    setAmountLakh(null);
    setContact(defaultContactId);
    setAck(false);
    setErrors({});
    setFormError(null);
    toast.success(res.message ?? 'Expression of interest recorded.');
    router.refresh();
  };

  return (
    <>
      <Button
        variant="primary"
        isDisabled={Boolean(blockedReason)}
        title={blockedReason ?? undefined}
        onClick={() => setIsOpen(true)}
      >
        {isPartnerAgency ? 'Offer to implement' : 'Express interest'}
      </Button>
      <Modal isOpen={isOpen} onOpenChange={setIsOpen} size="lg">
        <ModalHeader title={isPartnerAgency ? 'Offer to implement this project' : 'Express interest'} description={projectTitle} />
        <ModalBody>
          <div className="flex flex-col gap-4">
            <AlertBanner
              tone="info"
              title="An expression of interest is not a commitment"
              description="It starts a conversation with the District CSR Cell. It is not a CSR sanction, pledge or transfer of funds. Your organization remains responsible for its own board approvals, CSR policy and statutory compliance under the Companies Act."
            />
            {formError ? <AlertBanner tone="danger" title={formError} /> : null}
            <Textarea
              label="What would you like to discuss?"
              hint={errors.interestScope ?? 'Components you could support, your timeline, and any questions for the department.'}
              value={scope}
              onChange={setScope}
              rows={4}
              maxLength={2000}
              isRequired
              isInvalid={Boolean(errors.interestScope)}
            />
            <Textarea
              label={isPartnerAgency ? 'Relevant implementation experience' : 'Proposed support'}
              hint={
                isPartnerAgency
                  ? 'Similar projects delivered, team and local presence.'
                  : 'For example: full project, equipment only, phase 1, O&M support.'
              }
              value={support}
              onChange={setSupport}
              rows={3}
              maxLength={2000}
            />
            {!isPartnerAgency ? (
              <div className="max-w-xs">
                <NumberField
                  label="Indicative amount (₹ lakh)"
                  hint="Optional and non-binding. Helps the district plan conversations; it is not recorded as a commitment."
                  value={amountLakh ?? NaN}
                  onChange={(v) => setAmountLakh(Number.isFinite(v) ? v : null)}
                  minValue={0}
                  step={0.5}
                />
              </div>
            ) : null}
            <div className="flex flex-col gap-1">
              <Select
                label="Authorized contact"
                selectedKey={contact}
                onSelectionChange={(k) => k && setContact(String(k))}
                isRequired
              >
                {contacts.map((c) => (
                  <SelectItem key={c.id} id={c.id}>
                    {c.designation ? `${c.name} · ${c.designation}` : c.name}
                  </SelectItem>
                ))}
              </Select>
              <span className="text-caption-1-regular text-text-tertiary">The district team will coordinate with this person.</span>
            </div>
            <div className="flex flex-col gap-1">
              <Checkbox isSelected={ack} onChange={setAck}>
                I confirm this is a non-binding expression of interest and that I am authorized to share it on behalf of my organization.
              </Checkbox>
              {errors.acknowledgedNonCommitment ? (
                <span className="text-caption-1-regular text-text-error-primary">Please confirm to continue</span>
              ) : null}
            </div>
          </div>
        </ModalBody>
        <ModalFooter>
          <span className="me-auto text-caption-1-regular text-text-secondary">The nodal officer is notified immediately.</span>
          <Button variant="ghost" onClick={() => setIsOpen(false)}>
            Cancel
          </Button>
          <Button variant="primary" isLoading={isSaving} isDisabled={!ack} onClick={() => void submit()}>
            Submit interest
          </Button>
        </ModalFooter>
      </Modal>
    </>
  );
}

/** Withdraw an open interest with a reason. */
export function WithdrawInterest({interestId}: {interestId: string}) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <>
      <Button size="small" variant="ghost" onClick={() => setIsOpen(true)}>
        Withdraw
      </Button>
      <Modal isOpen={isOpen} onOpenChange={setIsOpen} size="md">
        <ModalHeader
          title="Withdraw this expression of interest?"
          description="The district team will be informed. You can express interest again later."
        />
        <ModalBody>
          <div className="flex flex-col gap-3">
            {error ? <AlertBanner tone="danger" title={error} /> : null}
            <Textarea label="Reason" value={reason} onChange={setReason} rows={3} isRequired maxLength={500} />
          </div>
        </ModalBody>
        <ModalFooter>
          <Button variant="ghost" onClick={() => setIsOpen(false)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            isLoading={isSaving}
            onClick={async () => {
              setIsSaving(true);
              const res = await withdrawInterestAction({interestId, reason});
              setIsSaving(false);
              if (!res.ok) return setError(res.error);
              setIsOpen(false);
              toast.success(res.message ?? 'Withdrawn');
              router.refresh();
            }}
          >
            Withdraw interest
          </Button>
        </ModalFooter>
      </Modal>
    </>
  );
}
