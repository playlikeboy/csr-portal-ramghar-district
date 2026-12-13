'use client';

import {useState} from 'react';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {Select, SelectItem} from '@/components/base/select/select';
import {Textarea} from '@/components/base/textarea/textarea';
import {AlertBanner, SurfaceCard} from '@/components/ui/common';
import {useActionRunner} from '@/components/monitoring/use-action-runner';
import {VERIFICATION_LABEL} from '@/lib/format';
import {verifyOrganizationAction} from '@/server/actions/organizations';

type Status = 'PENDING' | 'IN_REVIEW' | 'VERIFIED' | 'REJECTED' | 'EXPIRED';

/**
 * Due-diligence decision panel. Registration on the portal never verifies an organization;
 * a district reviewer must record the outcome and the source checked.
 */
export function VerifyPanel({
  organizationId,
  current,
  currentSource,
  currentNotes,
  kind,
}: {
  organizationId: string;
  current: Status;
  currentSource: string | null;
  currentNotes: string | null;
  kind: 'CORPORATE' | 'IMPLEMENTING_AGENCY';
}) {
  const {run, isPending, error, fieldError} = useActionRunner();
  const [status, setStatus] = useState<Status>(current === 'PENDING' ? 'IN_REVIEW' : current);
  const [source, setSource] = useState(currentSource ?? '');
  const [notes, setNotes] = useState(currentNotes ?? '');
  const hint =
    kind === 'CORPORATE'
      ? 'Check CIN and company status on the MCA portal, the board-approved CSR policy, and authorization of the contact person.'
      : 'Check CSR-1 registration (CRN), registration certificate, 12A/80G where applicable, three years of activity and audited accounts.';
  const needsSource = status === 'VERIFIED' || status === 'REJECTED';

  return (
    <SurfaceCard title="Record verification">
      <div className="flex flex-col gap-3">
        <p className="text-body-2-regular text-text-secondary">{hint}</p>
        {error ? <AlertBanner status="error" title={error} /> : null}
        <Select
          label="Outcome"
          selectedKey={status}
          onSelectionChange={(k) => k && setStatus(String(k) as Status)}
        >
          {Object.entries(VERIFICATION_LABEL).map(([value, m]) => (
            <SelectItem key={value} id={value}>
              {m.label}
            </SelectItem>
          ))}
        </Select>
        <Input
          label="Source / evidence checked"
          value={source}
          onChange={setSource}
          isRequired={needsSource}
          placeholder="e.g. MCA master data checked on 12 Nov; CSR-1 acknowledgement"
          isInvalid={Boolean(fieldError('source'))}
          errorMessage={fieldError('source')}
        />
        <Textarea
          label="Notes for the record"
          value={notes}
          onChange={setNotes}
          rows={3}
          hint="Shared with the organization’s users."
        />
        <div className="flex justify-end">
          <Button
            variant="primary"
            isLoading={isPending}
            isDisabled={needsSource && !source.trim()}
            onClick={() => void run(() => verifyOrganizationAction({organizationId, status, source, notes}))}
          >
            Save verification outcome
          </Button>
        </div>
      </div>
    </SurfaceCard>
  );
}
