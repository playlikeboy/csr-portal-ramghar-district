'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {Dialog, DialogHeader} from '@astryxdesign/core/Dialog';
import {Button} from '@astryxdesign/core/Button';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {TextArea} from '@astryxdesign/core/TextArea';
import {NumberInput} from '@astryxdesign/core/NumberInput';
import {Selector} from '@astryxdesign/core/Selector';
import {CheckboxInput} from '@astryxdesign/core/CheckboxInput';
import {Banner} from '@astryxdesign/core/Banner';
import {Text} from '@astryxdesign/core/Text';
import {useToast} from '@astryxdesign/core/Toast';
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
  const showToast = useToast();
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
    showToast({body: res.message ?? 'Expression of interest recorded.'});
    router.refresh();
  };

  return (
    <>
      <Button
        variant="primary"
        label={isPartnerAgency ? 'Offer to implement' : 'Express interest'}
        isDisabled={Boolean(blockedReason)}
        tooltip={blockedReason ?? undefined}
        onClick={() => setIsOpen(true)}
      />
      <Dialog isOpen={isOpen} onOpenChange={setIsOpen} width={640} purpose="form" padding={6}>
        <VStack gap={4}>
          <DialogHeader title={isPartnerAgency ? 'Offer to implement this project' : 'Express interest'} subtitle={projectTitle} onOpenChange={setIsOpen} />
          <Banner
            status="info"
            title="An expression of interest is not a commitment"
            description="It starts a conversation with the District CSR Cell. It is not a CSR sanction, pledge or transfer of funds. Your organization remains responsible for its own board approvals, CSR policy and statutory compliance under the Companies Act."
          />
          {formError ? <Banner status="error" title={formError} /> : null}
          <TextArea
            label="What would you like to discuss?"
            description="Components you could support, your timeline, and any questions for the department."
            value={scope}
            onChange={setScope}
            rows={4}
            maxLength={2000}
            isRequired
            status={errors.interestScope ? {type: 'error', message: errors.interestScope} : undefined}
          />
          <TextArea
            label={isPartnerAgency ? 'Relevant implementation experience' : 'Proposed support'}
            description={isPartnerAgency ? 'Similar projects delivered, team and local presence.' : 'For example: full project, equipment only, phase 1, O&M support.'}
            value={support}
            onChange={setSupport}
            rows={3}
            maxLength={2000}
            isOptional
          />
          {!isPartnerAgency ? (
            <NumberInput
              label="Indicative amount (₹ lakh)"
              description="Optional and non-binding. Helps the district plan conversations; it is not recorded as a commitment."
              value={amountLakh}
              onChange={(v) => setAmountLakh(Number.isFinite(v) ? v : null)}
              min={0}
              step={0.5}
              hasClear
              isOptional
              width={240}
            />
          ) : null}
          <Selector
            label="Authorized contact"
            description="The district team will coordinate with this person."
            options={contacts.map((c) => ({value: c.id, label: c.name, description: c.designation ?? undefined}))}
            value={contact}
            onChange={(v) => v && setContact(v)}
            isRequired
          />
          <CheckboxInput
            label="I confirm this is a non-binding expression of interest and that I am authorized to share it on behalf of my organization."
            value={ack}
            onChange={setAck}
            isRequired
            status={errors.acknowledgedNonCommitment ? {type: 'error', message: 'Please confirm to continue'} : undefined}
          />
          <HStack gap={2} hAlign="end">
            <Text type="supporting" size="sm">
              The nodal officer is notified immediately.
            </Text>
            <Button label="Cancel" variant="ghost" onClick={() => setIsOpen(false)} />
            <Button label="Submit interest" variant="primary" isLoading={isSaving} isDisabled={!ack} onClick={() => void submit()} />
          </HStack>
        </VStack>
      </Dialog>
    </>
  );
}

/** Withdraw an open interest with a reason. */
export function WithdrawInterest({interestId}: {interestId: string}) {
  const router = useRouter();
  const showToast = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <>
      <Button size="sm" variant="ghost" label="Withdraw" onClick={() => setIsOpen(true)} />
      <Dialog isOpen={isOpen} onOpenChange={setIsOpen} width={480} purpose="form" padding={6}>
        <VStack gap={3}>
          <DialogHeader title="Withdraw this expression of interest?" subtitle="The district team will be informed. You can express interest again later." onOpenChange={setIsOpen} />
          {error ? <Banner status="error" title={error} /> : null}
          <TextArea label="Reason" value={reason} onChange={setReason} rows={3} isRequired maxLength={500} />
          <HStack gap={2} hAlign="end">
            <Button label="Cancel" variant="ghost" onClick={() => setIsOpen(false)} />
            <Button
              label="Withdraw interest"
              variant="destructive"
              isLoading={isSaving}
              onClick={async () => {
                setIsSaving(true);
                const res = await withdrawInterestAction({interestId, reason});
                setIsSaving(false);
                if (!res.ok) return setError(res.error);
                setIsOpen(false);
                showToast({body: res.message ?? 'Withdrawn'});
                router.refresh();
              }}
            />
          </HStack>
        </VStack>
      </Dialog>
    </>
  );
}
