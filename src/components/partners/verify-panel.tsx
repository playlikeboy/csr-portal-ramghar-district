'use client';

import {useState} from 'react';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Selector} from '@astryxdesign/core/Selector';
import {TextInput} from '@astryxdesign/core/TextInput';
import {TextArea} from '@astryxdesign/core/TextArea';
import {Button} from '@astryxdesign/core/Button';
import {Banner} from '@astryxdesign/core/Banner';
import {VERIFICATION_LABEL} from '@/lib/format';
import {verifyOrganizationAction} from '@/server/actions/organizations';
import {useActionRunner} from '@/components/monitoring/use-action-runner';

type Status = 'PENDING' | 'IN_REVIEW' | 'VERIFIED' | 'REJECTED' | 'EXPIRED';

/**
 * Due-diligence decision panel. Registration on the portal never verifies an organization;
 * a district reviewer must record the outcome and the source checked.
 */
export function VerifyPanel({organizationId, current, currentSource, currentNotes, kind}: {organizationId: string; current: Status; currentSource: string | null; currentNotes: string | null; kind: 'CORPORATE' | 'IMPLEMENTING_AGENCY'}) {
  const {run, isPending, error, fieldStatus} = useActionRunner();
  const [status, setStatus] = useState<Status>(current === 'PENDING' ? 'IN_REVIEW' : current);
  const [source, setSource] = useState(currentSource ?? '');
  const [notes, setNotes] = useState(currentNotes ?? '');
  const hint =
    kind === 'CORPORATE'
      ? 'Check CIN and company status on the MCA portal, the board-approved CSR policy, and authorization of the contact person.'
      : 'Check CSR-1 registration (CRN), registration certificate, 12A/80G where applicable, three years of activity and audited accounts.';
  const needsSource = status === 'VERIFIED' || status === 'REJECTED';

  return (
    <Card>
      <VStack gap={3}>
        <Heading level={3}>Record verification</Heading>
        <Text type="supporting" as="p">
          {hint}
        </Text>
        {error ? <Banner status="error" title={error} /> : null}
        <Selector
          label="Outcome"
          options={Object.entries(VERIFICATION_LABEL).map(([value, m]) => ({value, label: m.label}))}
          value={status}
          onChange={(v) => v && setStatus(v as Status)}
        />
        <TextInput
          label="Source / evidence checked"
          value={source}
          onChange={setSource}
          isRequired={needsSource}
          isOptional={!needsSource}
          placeholder="e.g. MCA master data checked on 12 Nov; CSR-1 acknowledgement"
          status={fieldStatus('source')}
        />
        <TextArea label="Notes for the record" value={notes} onChange={setNotes} rows={3} isOptional description="Shared with the organization’s users." />
        <HStack hAlign="end">
          <Button
            label="Save verification outcome"
            variant="primary"
            isLoading={isPending}
            isDisabled={needsSource && !source.trim()}
            onClick={() => void run(() => verifyOrganizationAction({organizationId, status, source, notes}))}
          />
        </HStack>
      </VStack>
    </Card>
  );
}
