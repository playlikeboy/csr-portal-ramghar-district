'use client';

import {useState} from 'react';
import {RiAddLine, RiDeleteBinLine, RiPencilLine} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {NumberField} from '@/components/base/number-field/number-field';
import {Select, SelectItem} from '@/components/base/select/select';
import {useActionRunner} from '@/components/monitoring/use-action-runner';
import {EmptyStateCard, ToneChip} from '@/components/ui/common';
import {PagedTable} from '@/components/ui/list-pagination';
import {SimpleCell, SimpleRow} from '@/components/ui/simple-table';
import {formatDate, formatINRCompact} from '@/lib/format';
import {deleteFinanceRecordAction, saveFinanceRecordAction} from '@/server/actions/project-admin';
import {EditDialog} from './fund-edit-dialogs';
import {ReasonDialog} from './record-actions';

export interface FinanceRow {
  id: string;
  organizationId: string | null;
  organizationName: string | null;
  periodStart: string;
  periodEnd: string;
  csrCommitment: string | null;
  fundsReleased: string | null;
  expenditureReported: string | null;
  expenditureVerified: string | null;
  otherSchemeFunding: string | null;
  otherSchemeName: string | null;
  status: string;
}

const STATUS_TONE: Record<string, string> = {SUBMITTED: 'info', VERIFIED: 'success', RETURNED: 'warning', FLAGGED: 'danger'};
const NO_ORGANISATION = '__none__';
const sentenceCase = (value: string) => value.charAt(0) + value.slice(1).toLowerCase();
const periodOf = (row: FinanceRow) => `${formatDate(row.periodStart)} – ${formatDate(row.periodEnd)}`;

/** A project's money reports. With `canEdit`, an officer can add, correct and delete them. */
export function FinanceRecords({
  projectId,
  rows,
  organisations,
  canEdit,
}: {
  projectId: string;
  rows: FinanceRow[];
  organisations: Array<{id: string; name: string}>;
  canEdit: boolean;
}) {
  const [editing, setEditing] = useState<FinanceRow | 'new' | null>(null);
  const [deleting, setDeleting] = useState<FinanceRow | null>(null);
  const addButton = canEdit ? (
    <Button size="small" variant="secondary" leadingIcon={RiAddLine} onClick={() => setEditing('new')}>
      Add money record
    </Button>
  ) : undefined;

  return (
    <div className="flex min-w-0 flex-col gap-3">
      {rows.length === 0 ? (
        <EmptyStateCard title="No money records yet" action={addButton} />
      ) : (
        <>
          <PagedTable
            pageSize={10}
            ariaLabel="Money records"
            headers={['Period', 'Reported by', 'CSR commitment', 'Released', 'Spent (reported)', 'Spent (verified)', 'Other scheme', 'Status', ...(canEdit ? ['Actions'] : [])]}
          >
            {rows.map((row) => (
              <SimpleRow key={row.id}>
                <SimpleCell>{periodOf(row)}</SimpleCell>
                <SimpleCell>{row.organizationName ?? '—'}</SimpleCell>
                <SimpleCell className="tabular-nums">{formatINRCompact(row.csrCommitment)}</SimpleCell>
                <SimpleCell className="tabular-nums">{formatINRCompact(row.fundsReleased)}</SimpleCell>
                <SimpleCell className="tabular-nums">{formatINRCompact(row.expenditureReported)}</SimpleCell>
                <SimpleCell className="tabular-nums">{formatINRCompact(row.expenditureVerified)}</SimpleCell>
                <SimpleCell className="tabular-nums">
                  {row.otherSchemeFunding ? `${formatINRCompact(row.otherSchemeFunding)}${row.otherSchemeName ? ` (${row.otherSchemeName})` : ''}` : '—'}
                </SimpleCell>
                <SimpleCell>
                  <ToneChip tone={STATUS_TONE[row.status] ?? 'neutral'} label={sentenceCase(row.status)} />
                </SimpleCell>
                {canEdit ? (
                  <SimpleCell>
                    <div className="flex gap-1.5">
                      <Button size="small" variant="secondary" iconOnly leadingIcon={RiPencilLine} aria-label={`Edit money record ${periodOf(row)}`} title="Edit" onClick={() => setEditing(row)} />
                      <Button
                        size="small"
                        variant="ghost"
                        iconOnly
                        className="text-text-error-primary"
                        leadingIcon={RiDeleteBinLine}
                        aria-label={`Delete money record ${periodOf(row)}`}
                        title="Delete"
                        onClick={() => setDeleting(row)}
                      />
                    </div>
                  </SimpleCell>
                ) : null}
              </SimpleRow>
            ))}
          </PagedTable>
          {addButton ? <div>{addButton}</div> : null}
        </>
      )}
      {editing ? <FinanceDialog projectId={projectId} row={editing === 'new' ? null : editing} organisations={organisations} onClose={() => setEditing(null)} /> : null}
      {deleting ? (
        <ReasonDialog
          title="Delete this money record?"
          description={periodOf(deleting)}
          confirmLabel="Delete"
          isDanger
          icon={RiDeleteBinLine}
          onConfirm={(reason) => deleteFinanceRecordAction({id: deleting.id, projectId, reason})}
          onClose={() => setDeleting(null)}
        />
      ) : null}
    </div>
  );
}

const AMOUNTS = [
  {key: 'csrCommitment', label: 'CSR commitment (₹)'},
  {key: 'fundsReleased', label: 'Released (₹)'},
  {key: 'expenditureReported', label: 'Spent, as reported (₹)'},
  {key: 'expenditureVerified', label: 'Spent, verified (₹)'},
  {key: 'otherSchemeFunding', label: 'Other scheme money (₹)'},
] as const;
type AmountKey = (typeof AMOUNTS)[number]['key'];

function FinanceDialog({
  projectId,
  row,
  organisations,
  onClose,
}: {
  projectId: string;
  row: FinanceRow | null;
  organisations: Array<{id: string; name: string}>;
  onClose: () => void;
}) {
  const {run, isPending, error, fieldError} = useActionRunner();
  const [organisation, setOrganisation] = useState(row?.organizationId ?? NO_ORGANISATION);
  const [start, setStart] = useState(row?.periodStart ?? '');
  const [end, setEnd] = useState(row?.periodEnd ?? '');
  const [scheme, setScheme] = useState(row?.otherSchemeName ?? '');
  const [amounts, setAmounts] = useState<Record<AmountKey, number | null>>(
    () => Object.fromEntries(AMOUNTS.map(({key}) => [key, row?.[key] == null ? null : Number(row[key])])) as Record<AmountKey, number | null>,
  );

  const save = async () => {
    const res = await run(() =>
      saveFinanceRecordAction({
        id: row?.id ?? null,
        projectId,
        organizationId: organisation === NO_ORGANISATION ? null : organisation,
        periodStart: start,
        periodEnd: end,
        ...amounts,
        otherSchemeName: scheme,
      }),
    );
    if (res.ok) onClose();
  };

  return (
    <EditDialog
      title={row ? 'Edit money record' : 'Add money record'}
      description="Enter totals up to the end date, not the change since the last record."
      error={error}
      isPending={isPending}
      onClose={onClose}
      onSave={() => void save()}
    >
      <Select label="Reported by" selectedKey={organisation} onSelectionChange={(key) => setOrganisation(String(key ?? NO_ORGANISATION))}>
        <SelectItem id={NO_ORGANISATION}>District office</SelectItem>
        {organisations.map((o) => (
          <SelectItem key={o.id} id={o.id}>
            {o.name}
          </SelectItem>
        ))}
      </Select>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input label="From" type="date" value={start} onChange={setStart} isRequired isInvalid={Boolean(fieldError('periodStart'))} errorMessage={fieldError('periodStart')} />
        <Input label="To" type="date" value={end} onChange={setEnd} isRequired isInvalid={Boolean(fieldError('periodEnd'))} errorMessage={fieldError('periodEnd')} />
        {AMOUNTS.map(({key, label}) => (
          <NumberField
            key={key}
            label={label}
            hint={fieldError(key) ?? (amounts[key] ? formatINRCompact(amounts[key]) : undefined)}
            value={amounts[key] ?? NaN}
            onChange={(value) => setAmounts((current) => ({...current, [key]: Number.isFinite(value) ? value : null}))}
            minValue={0}
            isInvalid={Boolean(fieldError(key))}
          />
        ))}
        <Input label="Other scheme name" value={scheme} onChange={setScheme} isInvalid={Boolean(fieldError('otherSchemeName'))} errorMessage={fieldError('otherSchemeName')} />
      </div>
    </EditDialog>
  );
}
