'use client';

import {useMemo, useState} from 'react';
import {useRouter} from 'next/navigation';
import {Button, ButtonLink} from '@/components/base/buttons/button';
import {Checkbox} from '@/components/base/checkbox/checkbox';
import {Input} from '@/components/base/input/input';
import {SegmentedControl, SegmentedControlItem} from '@/components/base/segmented-control/segmented-control';
import {Select, SelectItem} from '@/components/base/select/select';
import {Textarea} from '@/components/base/textarea/textarea';
import {AlertBanner, SurfaceCard} from '@/components/ui/common';
import {MultiSelect} from '@/components/ui/multi-select';
import {useActionRunner} from '@/components/monitoring/use-action-runner';
import {createPartnershipAction, updatePartnershipStatusAction} from '@/server/actions/partnerships';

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

const NO_INTEREST = '__none__';

/**
 * Records a partnership agreement reached between the parties. This is documentation of an arrangement
 * made outside the portal; it does not commit, hold or transfer any money.
 */
export function PartnershipForm({projects, interests, funders, agencies, defaults}: PartnershipFormProps) {
  const router = useRouter();
  const {run, isPending, error, fieldError} = useActionRunner();
  const [projectId, setProjectId] = useState<string | null>(defaults.projectId ?? null);
  const [interestId, setInterestId] = useState<string | null>(defaults.interestId ?? null);
  const [funderIds, setFunderIds] = useState<string[]>(defaults.funderId ? [defaults.funderId] : []);
  const [agencyIds, setAgencyIds] = useState<string[]>([]);
  const [reference, setReference] = useState('');
  const [effective, setEffective] = useState('');
  const [end, setEnd] = useState('');
  const [responsibilities, setResponsibilities] = useState(
    'Company: CSR funding as per its board-approved CSR policy and annual action plan.\nImplementing agency: execution, evidence and periodic reporting.\nLine department: technical supervision, quality checks and asset handover.\nDistrict CSR Cell: coordination and monitoring.',
  );
  const [schedule, setSchedule] = useState('QUARTERLY');
  const [status, setStatus] = useState<'DRAFT' | 'ACTIVE'>('ACTIVE');
  const [advance, setAdvance] = useState(true);

  const projectInterests = useMemo(() => interests.filter((i) => i.projectId === projectId), [interests, projectId]);
  const unverified = [...funders.filter((f) => funderIds.includes(f.id)), ...agencies.filter((a) => agencyIds.includes(a.id))].filter((o) => !o.verified);

  return (
    <div className="flex flex-col gap-4">
      <AlertBanner
        status="info"
        title="A partnership record documents an agreement — it is not a fund transfer"
        description="Companies remain responsible for their own CSR approvals and statutory compliance. The portal never receives or disburses CSR money."
      />
      {error ? <AlertBanner status="error" title={error} /> : null}

      <SurfaceCard title="Project and parties">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1">
            <Select
              label="Project"
              placeholder="Select project"
              selectedKey={projectId ?? undefined}
              onSelectionChange={(k) => {
                setProjectId(k ? String(k) : null);
                setInterestId(null);
              }}
              isRequired
              isInvalid={Boolean(fieldError('projectId'))}
            >
              {projects.map((p) => (
                <SelectItem key={p.id} id={p.id}>
                  {p.label}
                </SelectItem>
              ))}
            </Select>
            {fieldError('projectId') ? (
              <span className="text-caption-1-regular text-text-error-primary">{fieldError('projectId')}</span>
            ) : null}
          </div>

          <div className="flex flex-col gap-1">
            <Select
              label="Originating expression of interest"
              selectedKey={interestId ?? NO_INTEREST}
              onSelectionChange={(k) => {
                const v = k && String(k) !== NO_INTEREST ? String(k) : null;
                setInterestId(v);
                const i = interests.find((x) => x.id === v);
                if (i && funders.some((f) => f.id === i.organizationId) && !funderIds.includes(i.organizationId)) {
                  setFunderIds([...funderIds, i.organizationId]);
                }
              }}
            >
              <SelectItem id={NO_INTEREST}>
                {projectInterests.length === 0 ? 'No open interests for this project' : 'None (standalone record)'}
              </SelectItem>
              {projectInterests.map((i) => (
                <SelectItem key={i.id} id={i.id}>
                  {i.label}
                </SelectItem>
              ))}
            </Select>
            <span className="text-caption-1-regular text-text-tertiary">Linking an interest marks it as converted.</span>
          </div>

          <MultiSelect
            label="CSR funding organization(s) *"
            options={funders.map((f) => ({value: f.id, label: f.verified ? f.label : `${f.label} (not yet verified)`}))}
            value={funderIds}
            onChange={setFunderIds}
            hasSearch
          />
          <MultiSelect
            label="Implementing agency"
            options={agencies.map((a) => ({value: a.id, label: a.verified ? a.label : `${a.label} (not yet verified)`}))}
            value={agencyIds}
            onChange={setAgencyIds}
            hasSearch
          />

          {unverified.length > 0 ? (
            <AlertBanner
              status="warning"
              title="Due diligence incomplete"
              description={`${unverified.map((o) => o.label).join(', ')} ${unverified.length > 1 ? 'are' : 'is'} not verified yet. Complete verification before activating the partnership.`}
            />
          ) : null}
        </div>
      </SurfaceCard>

      <SurfaceCard title="Agreement">
        <div className="flex flex-col gap-4">
          <Input
            label="Agreement / MoU reference"
            value={reference}
            onChange={setReference}
            isRequired
            placeholder="e.g. MoU No. DC-RGH/CSR/2026/014"
            isInvalid={Boolean(fieldError('agreementReference'))}
            errorMessage={fieldError('agreementReference')}
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              label="Effective date"
              type="date"
              value={effective}
              onChange={setEffective}
              isRequired
              isInvalid={Boolean(fieldError('effectiveDate'))}
              errorMessage={fieldError('effectiveDate')}
            />
            <Input label="End date" type="date" value={end} onChange={setEnd} />
            <Select
              label="Reporting schedule"
              selectedKey={schedule}
              onSelectionChange={(k) => k && setSchedule(String(k))}
            >
              {SCHEDULES.map((s) => (
                <SelectItem key={s.value} id={s.value}>
                  {s.label}
                </SelectItem>
              ))}
            </Select>
          </div>
          <Textarea label="Responsibilities of each party" value={responsibilities} onChange={setResponsibilities} rows={5} />
          <div className="flex flex-col gap-1.5">
            <span className="text-body-2-medium text-text-secondary">Record status</span>
            <SegmentedControl
              aria-label="Partnership record status"
              selectedKeys={new Set([status])}
              onSelectionChange={(keys) => {
                const first = keys.values().next().value;
                if (first) setStatus(first as 'DRAFT' | 'ACTIVE');
              }}
            >
              <SegmentedControlItem id="ACTIVE">Active — agreement signed</SegmentedControlItem>
              <SegmentedControlItem id="DRAFT">Draft — under finalisation</SegmentedControlItem>
            </SegmentedControl>
          </div>
          <div className="flex flex-col gap-1">
            <Checkbox isSelected={advance} onChange={setAdvance}>
              Move the project along its lifecycle
            </Checkbox>
            <p className="ps-6 text-caption-1-regular text-text-secondary">
              Marks partnership discussions started and, for a signed agreement, partnership formalized — only where the workflow allows it.
            </p>
          </div>
        </div>
      </SurfaceCard>

      <div className="flex flex-wrap items-center justify-end gap-2">
        <ButtonLink href="/admin/partnerships" variant="ghost">
          Cancel
        </ButtonLink>
        <Button
          variant="primary"
          isLoading={isPending}
          onClick={async () => {
            await run(
              () =>
                createPartnershipAction({
                  projectId: projectId ?? '',
                  interestId: interestId ?? '',
                  agreementReference: reference,
                  effectiveDate: effective,
                  endDate: end,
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
        >
          Record partnership
        </Button>
      </div>
    </div>
  );
}

export function PartnershipStatusControl({
  partnershipId,
  current,
}: {
  partnershipId: string;
  current: 'DRAFT' | 'ACTIVE' | 'COMPLETED' | 'TERMINATED';
}) {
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

  if (options[current].length === 0) {
    return (
      <p className="text-body-2-regular text-text-secondary">
        This partnership record is {current.toLowerCase()}. No further changes.
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {error ? <AlertBanner status="error" title={error} /> : null}
      <Select
        label="Change record status"
        placeholder="Choose status"
        selectedKey={status ?? undefined}
        onSelectionChange={(k) => setStatus(k ? String(k) : null)}
      >
        {options[current].map((o) => (
          <SelectItem key={o.value} id={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </Select>
      <Textarea
        label="Reason / reference"
        value={reason}
        onChange={setReason}
        rows={2}
        isRequired={status === 'TERMINATED'}
      />
      <div className="flex justify-end">
        <Button
          variant="primary"
          isLoading={isPending}
          isDisabled={!status || (status === 'TERMINATED' && !reason.trim())}
          onClick={async () => {
            const res = await run(() => updatePartnershipStatusAction({partnershipId, status: status as 'ACTIVE', reason}));
            if (res.ok) setStatus(null);
          }}
        >
          Update
        </Button>
      </div>
    </div>
  );
}
