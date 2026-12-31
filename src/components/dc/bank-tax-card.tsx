'use client';

import {useState} from 'react';
import {RiSubtractLine} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {useActionRunner} from '@/components/monitoring/use-action-runner';
import {AlertBanner, SurfaceCard} from '@/components/ui/common';
import {formatINR, todayIST} from '@/lib/format';
import {recordBankTaxAction} from '@/server/actions/funds';

/** The tax line of the passbook. Saving it lowers the total fund, the bank balance and the remaining fund together. */
export function BankTaxCard({accountId, bankBalance}: {accountId: string; bankBalance: number}) {
  const {run, isPending, error, fieldError} = useActionRunner();
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayIST());
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');
  const tax = Number(amount);
  const isValid = amount !== '' && Number.isFinite(tax) && tax > 0;
  const isTooMuch = isValid && tax > bankBalance;

  const save = () =>
    run(() => recordBankTaxAction({accountId, amount: tax, transactionDate: date, bankReference: reference, narration: note}), {
      onSuccess: () => {
        setAmount('');
        setReference('');
        setNote('');
      },
    });

  return (
    <SurfaceCard id="bank-tax" title="Add Bank Tax Deduction" subtitle="Tax the bank took from the account, such as TDS on interest.">
      <div className="flex flex-col gap-3">
        {error ? <AlertBanner tone="danger" title={error} /> : null}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input
            label="Tax deducted (₹)"
            type="number"
            value={amount}
            onChange={setAmount}
            isRequired
            isInvalid={isTooMuch || Boolean(fieldError('amount'))}
            errorMessage={isTooMuch ? `The bank balance is only ${formatINR(bankBalance)}.` : fieldError('amount')}
          />
          <Input label="Passbook debit date" type="date" value={date} onChange={setDate} isRequired isInvalid={Boolean(fieldError('transactionDate'))} errorMessage={fieldError('transactionDate')} />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Input label="Bank reference (optional)" value={reference} onChange={setReference} placeholder="e.g. TDS-DEC-2026" />
          <Input label="Details (optional)" value={note} onChange={setNote} placeholder="e.g. TDS on December interest" />
        </div>
        <p className="text-body-2-regular text-text-secondary" aria-live="polite">
          Bank balance after this: <span className="font-mono font-semibold text-text-primary tabular-nums">{formatINR(isValid && !isTooMuch ? bankBalance - tax : bankBalance)}</span>
        </p>
        <Button variant="primary" leadingIcon={RiSubtractLine} disabled={isPending || !isValid || isTooMuch || !date} onClick={() => void save()}>
          {isPending ? 'Saving…' : 'Deduct Bank Tax'}
        </Button>
      </div>
    </SurfaceCard>
  );
}
