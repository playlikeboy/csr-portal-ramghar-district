'use client';

import {useState} from 'react';
import {RiDeleteBinLine} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {DIRECT_RELEASE, TAX_DEDUCTION} from '@/lib/fund-labels';
import {deleteFundAccountAction, deleteFundAllocationAction, deleteFundEntryAction, freezeFundRecordAction, unfreezeFundRecordAction} from '@/server/actions/fund-admin';
import {FundAccountDialog, FundEntryDialog, type EditableAccount, type EditableEntry} from './fund-edit-dialogs';
import {ReasonDialog, RecordActions} from './record-actions';

export interface FundEntryRecord extends EditableEntry {
  direction: string;
  isFrozen: boolean;
  isFromSubmission: boolean;
}

/** Actions for one passbook entry. `isLedgerFrozen` makes every entry of a frozen account read-only. */
export function FundEntryActions({
  entry,
  companies,
  isLedgerFrozen,
  isCompact,
}: {
  entry: FundEntryRecord;
  companies: Array<{id: string; name: string}>;
  isLedgerFrozen: boolean;
  isCompact?: boolean;
}) {
  const [isEditing, setIsEditing] = useState(false);
  if (isLedgerFrozen) return null;
  const isTypedIn = entry.entryType === TAX_DEDUCTION || (entry.direction === 'CREDIT' && entry.entryType !== 'REVERSAL');
  return (
    <>
      <RecordActions
        noun="fund entry"
        name={entry.sourceName ?? 'Fund entry'}
        isFrozen={entry.isFrozen}
        isCompact={isCompact}
        onEdit={isTypedIn && !entry.isFromSubmission ? () => setIsEditing(true) : undefined}
        onFreeze={(reason) => freezeFundRecordAction({target: 'fund_entry', id: entry.id, reason})}
        onUnfreeze={() => unfreezeFundRecordAction({target: 'fund_entry', id: entry.id})}
        onDelete={entry.entryType === DIRECT_RELEASE ? undefined : (reason) => deleteFundEntryAction({id: entry.id, reason})}
        freezeNote="Nobody can edit or delete it until it is unfrozen."
        deleteNote={entry.isFromSubmission ? 'The company submission goes back to the approval queue.' : 'The bank balance changes at once.'}
      />
      {isEditing ? <FundEntryDialog entry={entry} companies={companies} onClose={() => setIsEditing(false)} /> : null}
    </>
  );
}

export function FundAccountActions({account, isFrozen}: {account: EditableAccount; isFrozen: boolean}) {
  const [isEditing, setIsEditing] = useState(false);
  return (
    <>
      <RecordActions
        noun="bank account"
        name={account.accountName}
        isFrozen={isFrozen}
        onEdit={() => setIsEditing(true)}
        onFreeze={(reason) => freezeFundRecordAction({target: 'fund_account', id: account.id, reason})}
        onUnfreeze={() => unfreezeFundRecordAction({target: 'fund_account', id: account.id})}
        onDelete={(reason) => deleteFundAccountAction({id: account.id, reason})}
        freezeNote="Its whole passbook becomes read-only: no deposits, sanctions, releases or edits."
        deleteNote="Only an account without passbook entries can be deleted."
      />
      {isEditing ? <FundAccountDialog account={account} onClose={() => setIsEditing(false)} /> : null}
    </>
  );
}

export function SanctionDeleteButton({id, reference}: {id: string; reference: string}) {
  const [isAsking, setIsAsking] = useState(false);
  return (
    <>
      <Button size="small" variant="ghost" iconOnly className="text-text-error-primary" leadingIcon={RiDeleteBinLine} aria-label={`Delete sanction ${reference}`} title="Delete" onClick={() => setIsAsking(true)} />
      {isAsking ? (
        <ReasonDialog
          title="Delete this sanction?"
          description={`${reference}. The money becomes free for other projects.`}
          confirmLabel="Delete"
          isDanger
          icon={RiDeleteBinLine}
          onConfirm={(reason) => deleteFundAllocationAction({id, reason})}
          onClose={() => setIsAsking(false)}
        />
      ) : null}
    </>
  );
}
