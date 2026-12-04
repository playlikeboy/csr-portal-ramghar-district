'use client';

import {useMemo, useState} from 'react';
import {useRouter} from 'next/navigation';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Selector} from '@astryxdesign/core/Selector';
import {MultiSelector} from '@astryxdesign/core/MultiSelector';
import {TextInput} from '@astryxdesign/core/TextInput';
import {TextArea} from '@astryxdesign/core/TextArea';
import {DateInput} from '@astryxdesign/core/DateInput';
import type {ISODateString} from '@astryxdesign/core/utils';
import {Button} from '@astryxdesign/core/Button';
import {Banner} from '@astryxdesign/core/Banner';
import {CheckboxInput} from '@astryxdesign/core/CheckboxInput';
import {SegmentedControl, SegmentedControlItem} from '@astryxdesign/core/SegmentedControl';
import {createPartnershipAction, updatePartnershipStatusAction} from '@/server/actions/partnerships';
import {useActionRunner} from '@/components/monitoring/use-action-runner';

interface Option {
  id: string;
  label: string;
}

export interface PartnershipFormProps {
  projects: Array<Option & {status: string}>;
  interests: Array<Option & {projectId: string; organizationId: string}>;
  funders: Array<Option & {verified: boolean}>;
  agencies: Array<Option & {verified: boolean}>;
  defaults: {projectId?: string; interestId?: string; funderId?: string};
}

const SCHEDULES = [
  {value: 'MONTHLY', label: 'Monthly'},
  {value: 'QUARTERLY', label: 'Quarterly'},
  {value: 'HALF_YEARLY', label: 'Half-yearly'},
  {value: 'ANNUAL', label: 'Annual'},
];

/**
 * Records a partnership agreement reached between the parties. This is documentation of an arrangement
 * made outside the portal; it does not commit, hold or transfer any money.
 */
export function PartnershipForm({projects, interests, funders, agencies, defaults}: PartnershipFormProps) {
  const router = useRouter();
  const {run, isPending, error, fieldStatus} = useActionRunner();
  const [projectId, setProjectId] = useState<string | null>(defaults.projectId ?? null);
  const [interestId, setInterestId] = useState<string | null>(defaults.interestId ?? null);
  const [funderIds, setFunderIds] = useState<string[]>(defaults.funderId ? [defaults.funderId] : []);
  const [agencyIds, setAgencyIds] = useState<string[]>([]);
  const [reference, setReference] = useState('');
  const [effective, setEffective] = useState<ISODateString | undefined>();
  const [end, setEnd] = useState<ISODateString | undefined>();
  const [responsibilities, setResponsibilities] = useState(
    'Company: CSR funding as per its board-approved CSR policy and annual action plan.\nImplementing agency: execution, evidence and periodic reporting.\nLine department: technical supervision, quality checks and asset handover.\nDistrict CSR Cell: coordination and monitoring.',
  );
  const [schedule, setSchedule] = useState('QUARTERLY');
  const [status, setStatus] = useState<'DRAFT' | 'ACTIVE'>('ACTIVE');
  const [advance, setAdvance] = useState(true);

  const projectInterests = useMemo(() => interests.filter((i) => i.projectId === projectId), [interests, projectId]);
  const unverified = [...funders.filter((f) => funderIds.includes(f.id)), ...agencies.filter((a) => agencyIds.includes(a.id))].filter((o) => !o.verified);

  return (
    <VStack gap={4}>
      <Banner
        status="info"
        title="A partnership record documents an agreement — it is not a fund transfer"
        description="Companies remain responsible for their own CSR approvals and statutory compliance. The portal never receives or disburses CSR money."
      />
      {error ? <Banner status="error" title={error} /> : null}
      <Card>
        <VStack gap={4}>
          <Heading level={2}>Project and parties</Heading>
          <Selector
            label="Project"
            options={projects.map((p) => ({value: p.id, label: p.label}))}
            value={projectId ?? undefined}
            onChange={(v) => {
              setProjectId(v);
              setInterestId(null);
            }}
            hasSearch
            isRequired
            status={fieldStatus('projectId')}
          />
          <Selector
            label="Originating expression of interest"
            description="Linking an interest marks it as converted."
            options={projectInterests.map((i) => ({value: i.id, label: i.label}))}
            value={interestId}
            hasClear
            onChange={(v) => {
              setInterestId(v);
              const i = interests.find((x) => x.id === v);
              if (i && funders.some((f) => f.id === i.organizationId) && !funderIds.includes(i.organizationId)) setFunderIds([...funderIds, i.organizationId]);
            }}
            isOptional
            emptyText="No open interests for this project"
          />
          <MultiSelector
            label="CSR funding organization(s)"
            options={funders.map((f) => ({value: f.id, label: f.verified ? f.label : `${f.label} (not yet verified)`}))}
            value={funderIds}
            onChange={setFunderIds}
            triggerDisplay="badges"
            hasSearch
            isRequired
          />
          <MultiSelector
            label="Implementing agency"
            options={agencies.map((a) => ({value: a.id, label: a.verified ? a.label : `${a.label} (not yet verified)`}))}
            value={agencyIds}
            onChange={setAgencyIds}
            triggerDisplay="badges"
            hasSearch
            isOptional
          />
          {unverified.length > 0 ? (
            <Banner status="warning" title="Due diligence incomplete" description={`${unverified.map((o) => o.label).join(', ')} ${unverified.length > 1 ? 'are' : 'is'} not verified yet. Complete verification before activating the partnership.`} />
          ) : null}
        </VStack>
      </Card>
      <Card>
        <VStack gap={4}>
          <Heading level={2}>Agreement</Heading>
          <TextInput label="Agreement / MoU reference" value={reference} onChange={setReference} isRequired placeholder="e.g. MoU No. DC-RGH/CSR/2026/014" status={fieldStatus('agreementReference')} />
          <HStack gap={3} wrap="wrap">
            <DateInput label="Effective date" value={effective} onChange={setEffective} isRequired status={fieldStatus('effectiveDate')} />
            <DateInput label="End date" value={end} onChange={setEnd} isOptional min={effective} />
            <Selector label="Reporting schedule" options={SCHEDULES} value={schedule} onChange={(v) => v && setSchedule(v)} width={200} />
          </HStack>
          <TextArea label="Responsibilities of each party" value={responsibilities} onChange={setResponsibilities} rows={5} />
          <VStack gap={1}>
            <Text weight="medium">Record status</Text>
            <SegmentedControl value={status} onChange={(v) => setStatus(v as 'DRAFT' | 'ACTIVE')} label="Partnership record status">
              <SegmentedControlItem value="ACTIVE" label="Active — agreement signed" />
              <SegmentedControlItem value="DRAFT" label="Draft — under finalisation" />
            </SegmentedControl>
          </VStack>
          <CheckboxInput
            label="Move the project along its lifecycle"
            description="Marks partnership discussions started and, for a signed agreement, partnership formalized — only where the workflow allows it."
            value={advance}
            onChange={setAdvance}
          />
        </VStack>
      </Card>
      <HStack gap={2} hAlign="end">
        <Button label="Cancel" variant="ghost" href="/admin/partnerships" />
        <Button
          label="Record partnership"
          variant="primary"
          isLoading={isPending}
          onClick={async () => {
            await run(
              () =>
                createPartnershipAction({
                  projectId: projectId ?? '',
                  interestId: interestId ?? '',
                  agreementReference: reference,
                  effectiveDate: effective ?? '',
                  endDate: end ?? '',
                  responsibilities,
                  reportingSchedule: schedule as 'QUARTERLY',
                  status,
                  funderOrganizationIds: funderIds,
                  agencyOrganizationIds: agencyIds,
                  advanceProject: advance,
                }),
              {onSuccess: (d) => router.push(`/admin/partnerships/${d.id}`)},
            );
          }}
        />
      </HStack>
    </VStack>
  );
}

export function PartnershipStatusControl({partnershipId, current}: {partnershipId: string; current: 'DRAFT' | 'ACTIVE' | 'COMPLETED' | 'TERMINATED'}) {
  const {run, isPending, error} = useActionRunner();
  const options: Record<typeof current, Array<{value: string; label: string}>> = {
    DRAFT: [
      {value: 'ACTIVE', label: 'Activate (agreement signed)'},
      {value: 'TERMINATED', label: 'Terminate'},
    ],
    ACTIVE: [
      {value: 'COMPLETED', label: 'Mark completed'},
      {value: 'TERMINATED', label: 'Terminate'},
    ],
    COMPLETED: [],
    TERMINATED: [],
  };
  const [status, setStatus] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  if (options[current].length === 0) return <Text type="supporting">This partnership record is {current.toLowerCase()}. No further changes.</Text>;
  return (
    <VStack gap={3}>
      {error ? <Banner status="error" title={error} /> : null}
      <Selector label="Change record status" options={options[current]} value={status ?? undefined} onChange={setStatus} />
      <TextArea label="Reason / reference" value={reason} onChange={setReason} rows={2} isRequired={status === 'TERMINATED'} isOptional={status !== 'TERMINATED'} />
      <HStack hAlign="end">
        <Button
          label="Update"
          isLoading={isPending}
          isDisabled={!status || (status === 'TERMINATED' && !reason.trim())}
          onClick={async () => {
            const res = await run(() => updatePartnershipStatusAction({partnershipId, status: status as 'ACTIVE', reason}));
            if (res.ok) setStatus(null);
          }}
        />
      </HStack>
    </VStack>
  );
}
