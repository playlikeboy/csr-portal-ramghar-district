'use client';

import {useState, type ReactNode} from 'react';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {Modal, ModalBody, ModalFooter, ModalHeader} from '@/components/base/modal/modal';
import {NumberField} from '@/components/base/number-field/number-field';
import {Select, SelectItem} from '@/components/base/select/select';
import {Textarea} from '@/components/base/textarea/textarea';
import {useActionRunner} from '@/components/monitoring/use-action-runner';
import {AlertBanner} from '@/components/ui/common';
import {formatINRCompact} from '@/lib/format';
import {ENTRY_TYPE_LABEL} from '@/lib/fund-labels';
import {updateFundAccountAction, updateFundEntryAction} from '@/server/actions/fund-admin';

export interface EditableEntry {
  id: string;
  entryType: string;
  amount: string;
  transactionDate: string;
  bankReference: string | null;
  sourceName: string | null;
  organizationId: string | null;
  narration: string;
}

export interface EditableAccount {
  id: string;
  accountName: string;
  bankName: string;
  branchName: string | null;
  maskedAccountNumber: string | null;
  openingBalance: string;
  openingBalanceDate: string;
}

/** Shared frame of the money dialogs: title, error line, fields, Cancel and Save. */
export function EditDialog({
  title,
  description,
  error,
  isPending,
  onClose,
  onSave,
  children,
}: {
  title: string;
  description?: string;
  error: string | null;
  isPending: boolean;
  onClose: () => void;
  onSave: () => void;
  children: ReactNode;
}) {
  return (
    <Modal isOpen onOpenChange={(open) => !open && !isPending && onClose()} size="md" isDismissable={!isPending}>
      <ModalHeader title={title} description={description} />
      <ModalBody className="flex flex-col gap-4">
        {error ? <AlertBanner tone="danger" title={error} /> : null}
        {children}
      </ModalBody>
      <ModalFooter>
        <div className="flex w-full flex-wrap justify-end gap-2">
          <Button variant="ghost" size="small" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button variant="primary" size="small" isLoading={isPending} disabled={isPending} onClick={onSave}>
            Save changes
          </Button>
        </div>
      </ModalFooter>
    </Modal>
  );
}

const TYPED_NAME = '__typed__';
const toNumber = (value: string) => (value === '' ? NaN : Number(value));
const amountHint = (value: number) => (Number.isFinite(value) ? formatINRCompact(value) : undefined);

export function FundEntryDialog({entry, companies, onClose}: {entry: EditableEntry; companies: Array<{id: string; name: string}>; onClose: () => void}) {
  const {run, isPending, error, fieldError} = useActionRunner();
  const [amount, setAmount] = useState(toNumber(entry.amount));
  const [date, setDate] = useState(entry.transactionDate);
  const [reference, setReference] = useState(entry.bankReference ?? '');
  const [company, setCompany] = useState(entry.organizationId ?? TYPED_NAME);
  const [source, setSource] = useState(entry.sourceName ?? '');
  const [narration, setNarration] = useState(entry.narration);
  const takesCompany = entry.entryType === 'COMPANY_RECEIPT' || entry.entryType === 'LEGACY_RECEIPT';
  const isTypedName = !takesCompany || company === TYPED_NAME;

  const save = async () => {
    const res = await run(() =>
      updateFundEntryAction({
        entryId: entry.id,
        amount,
        transactionDate: date,
        bankReference: reference,
        organizationId: isTypedName ? null : company,
        sourceName: source,
        narration,
      }),
    );
    if (res.ok) onClose();
  };

  return (
    <EditDialog title="Edit fund entry" description={ENTRY_TYPE_LABEL[entry.entryType]} error={error} isPending={isPending} onClose={onClose} onSave={() => void save()}>
      {takesCompany ? (
        <Select label="Company" selectedKey={company} onSelectionChange={(key) => setCompany(String(key ?? TYPED_NAME))}>
          <SelectItem id={TYPED_NAME}>Another source (type the name)</SelectItem>
          {companies.map((c) => (
            <SelectItem key={c.id} id={c.id}>
              {c.name}
            </SelectItem>
          ))}
        </Select>
      ) : null}
      {isTypedName ? <Input label="Source name" value={source} onChange={setSource} isRequired isInvalid={Boolean(fieldError('sourceName'))} errorMessage={fieldError('sourceName')} /> : null}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <NumberField label="Amount (₹)" hint={fieldError('amount') ?? amountHint(amount)} value={amount} onChange={setAmount} minValue={0} isRequired isInvalid={Boolean(fieldError('amount'))} />
        <Input label="Date" type="date" value={date} onChange={setDate} isRequired isInvalid={Boolean(fieldError('transactionDate'))} errorMessage={fieldError('transactionDate')} />
      </div>
      <Input label="Bank reference / UTR" value={reference} onChange={setReference} />
      <Textarea label="Details" value={narration} onChange={setNarration} rows={3} maxLength={1000} isRequired isInvalid={Boolean(fieldError('narration'))} hint={fieldError('narration')} />
    </EditDialog>
  );
}

export function FundAccountDialog({account, onClose}: {account: EditableAccount; onClose: () => void}) {
  const {run, isPending, error, fieldError} = useActionRunner();
  const [name, setName] = useState(account.accountName);
  const [bank, setBank] = useState(account.bankName);
  const [branch, setBranch] = useState(account.branchName ?? '');
  const [masked, setMasked] = useState(account.maskedAccountNumber ?? '');
  const [opening, setOpening] = useState(toNumber(account.openingBalance));
  const [openingDate, setOpeningDate] = useState(account.openingBalanceDate);

  const save = async () => {
    const res = await run(() =>
      updateFundAccountAction({
        accountId: account.id,
        accountName: name,
        bankName: bank,
        branchName: branch,
        maskedAccountNumber: masked,
        openingBalance: opening,
        openingBalanceDate: openingDate,
      }),
    );
    if (res.ok) onClose();
  };

  return (
    <EditDialog title="Edit bank account" error={error} isPending={isPending} onClose={onClose} onSave={() => void save()}>
      <Input label="Account name" value={name} onChange={setName} isRequired isInvalid={Boolean(fieldError('accountName'))} errorMessage={fieldError('accountName')} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input label="Bank" value={bank} onChange={setBank} isRequired isInvalid={Boolean(fieldError('bankName'))} errorMessage={fieldError('bankName')} />
        <Input label="Branch" value={branch} onChange={setBranch} />
        <Input label="Account number (masked)" value={masked} onChange={setMasked} />
        <Input label="Opening date" type="date" value={openingDate} onChange={setOpeningDate} isRequired isInvalid={Boolean(fieldError('openingBalanceDate'))} errorMessage={fieldError('openingBalanceDate')} />
      </div>
      <NumberField
        label="Opening balance (₹)"
        hint={fieldError('openingBalance') ?? 'Money in the bank before the first passbook entry. Do not count the entries again.'}
        value={opening}
        onChange={setOpening}
        minValue={0}
        isInvalid={Boolean(fieldError('openingBalance'))}
      />
    </EditDialog>
  );
}
