'use client';

import {useMemo, useState} from 'react';
import {useRouter} from 'next/navigation';
import {RiCheckLine, RiErrorWarningLine} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {StatusDot} from '@/components/base/badges/status-dot';
import {Input} from '@/components/base/input/input';
import {NumberField} from '@/components/base/number-field/number-field';
import {Select, SelectItem} from '@/components/base/select/select';
import {Switch} from '@/components/base/switch/switch';
import {Textarea} from '@/components/base/textarea/textarea';
import {toast} from '@/components/base/toast/toast';
import {AlertBanner, MetadataGrid, SurfaceCard} from '@/components/ui/common';
import {ProjectCoverEditor} from '@/components/projects/project-cover-editor';
import {READINESS_LABEL, SECTOR_META, formatINR, formatINRCompact} from '@/lib/format';
import {deptTransitionAction, saveProposalAction} from '@/server/actions/department';
import {updateProjectRecordAction} from '@/server/actions/project-admin';
import type {ProposalInput} from '@/server/project-input';
import {cx} from '@/utils/cx';

export interface WizardValues {
  departmentId?: string;
  title: string;
  sector: string;
  subsector: string;
  readinessStatus: string;
  needStatement: string;
  objectives: string;
  proposedIntervention: string;
  description: string;
  blockId: string;
  panchayat: string;
  village: string;
  locationDescription: string;
  latitude: number | null;
  longitude: number | null;
  isLocationSensitive: boolean;
  targetBeneficiaries: number | null;
  beneficiaryDefinition: string;
  beneficiaryMethodology: string;
  estimatedBudget: number | null;
  estimateDate: string;
  durationMonths: number | null;
  startDate: string;
  expectedCompletionDate: string;
  expectedOutputs: string;
  expectedOutcomes: string;
  environmentalConsiderations: string;
  operationMaintenancePlan: string;
  schemeConvergence: string;
  coverImageUrl: string;
}

export const EMPTY_WIZARD: WizardValues = {
  departmentId: '',
  title: '',
  sector: '',
  subsector: '',
  readinessStatus: 'CONCEPT',
  needStatement: '',
  objectives: '',
  proposedIntervention: '',
  description: '',
  blockId: '',
  panchayat: '',
  village: '',
  locationDescription: '',
  latitude: null,
  longitude: null,
  isLocationSensitive: false,
  targetBeneficiaries: null,
  beneficiaryDefinition: '',
  beneficiaryMethodology: '',
  estimatedBudget: null,
  estimateDate: '',
  durationMonths: null,
  startDate: '',
  expectedCompletionDate: '',
  expectedOutputs: '',
  expectedOutcomes: '',
  environmentalConsiderations: '',
  operationMaintenancePlan: '',
  schemeConvergence: '',
  coverImageUrl: '',
};

/** What an officer may correct on an approved project. Proposals never carry these. */
export interface ApprovalValues {
  approvedBudget: number | null;
  approvalReference: string;
  sanctionLetterDate: string;
  financialYear: string;
}

/** Six decimals is about 10 cm. The field would otherwise round to three. */
const COORDINATE_FORMAT: Intl.NumberFormatOptions = {maximumFractionDigits: 6};

type Key = keyof WizardValues;
type FieldKey = Key | keyof ApprovalValues;
interface Step {
  label: string;
  description: string;
  fields: FieldKey[];
}

const PROPOSAL_STEPS: Step[] = [
  {label: 'Basics', description: 'Title, sector, readiness, photo', fields: ['title', 'sector', 'subsector', 'readinessStatus', 'coverImageUrl']},
  {label: 'Need', description: 'Problem and objectives', fields: ['needStatement', 'objectives', 'proposedIntervention', 'description']},
  {label: 'Location', description: 'Block, panchayat, village', fields: ['blockId', 'panchayat', 'village', 'locationDescription', 'latitude', 'longitude', 'isLocationSensitive']},
  {label: 'Beneficiaries', description: 'Who benefits and how counted', fields: ['targetBeneficiaries', 'beneficiaryDefinition', 'beneficiaryMethodology']},
  {label: 'Budget & timeline', description: 'Cost estimate and schedule', fields: ['estimatedBudget', 'estimateDate', 'durationMonths', 'startDate', 'expectedCompletionDate']},
  {label: 'Results & sustainability', description: 'Outputs, outcomes, O&M', fields: ['expectedOutputs', 'expectedOutcomes', 'environmentalConsiderations', 'operationMaintenancePlan', 'schemeConvergence']},
  {label: 'Review', description: 'Check and submit', fields: []},
];

/** Editing a saved project: the same steps without the submission review, plus the approval details. */
const RECORD_STEPS: Step[] = PROPOSAL_STEPS.slice(0, -1).map((s) =>
  s.fields.includes('estimatedBudget') ? {...s, fields: [...s.fields, 'approvedBudget', 'approvalReference', 'sanctionLetterDate', 'financialYear']} : s,
);

/** Completeness checklist — mirrors the server-side submission gate. */
const CHECKS: Array<{label: string; ok: (v: WizardValues) => boolean; step: number}> = [
  {label: 'Descriptive title and sector', ok: (v) => v.title.trim().length >= 8 && !!v.sector, step: 0},
  {label: 'Need statement', ok: (v) => v.needStatement.trim().length > 0, step: 1},
  {label: 'Objectives', ok: (v) => v.objectives.trim().length > 0, step: 1},
  {label: 'Proposed intervention', ok: (v) => v.proposedIntervention.trim().length > 0, step: 1},
  {label: 'Block selected', ok: (v) => !!v.blockId, step: 2},
  {label: 'Target beneficiaries', ok: (v) => !!v.targetBeneficiaries, step: 3},
  {label: 'Beneficiary estimation method', ok: (v) => v.beneficiaryMethodology.trim().length > 0, step: 3},
  {label: 'Estimated cost', ok: (v) => !!v.estimatedBudget && v.estimatedBudget >= 1000, step: 4},
  {label: 'Expected duration', ok: (v) => !!v.durationMonths, step: 4},
  {label: 'Operation & maintenance plan', ok: (v) => v.operationMaintenancePlan.trim().length > 0, step: 5},
];

export function ProposalWizard({
  projectId,
  initial,
  blocks,
  departments,
  adminBase = false,
  status,
  referenceNumber,
  approval,
  loadedAt = '',
}: {
  projectId?: string;
  initial: WizardValues;
  blocks: Array<{id: string; name: string}>;
  departments?: Array<{id: string; name: string}>;
  adminBase?: boolean;
  status?: string;
  referenceNumber?: string;
  /** Pass this, with `loadedAt`, to correct a saved project at any stage and not only a draft. */
  approval?: ApprovalValues;
  loadedAt?: string;
}) {
  const router = useRouter();
  const [v, setV] = useState<WizardValues>(initial);
  const [a, setA] = useState<ApprovalValues | undefined>(approval);
  const STEPS = approval ? RECORD_STEPS : PROPOSAL_STEPS;
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState<'draft' | 'submit' | 'record' | null>(null);
  const [changeNote, setChangeNote] = useState('');
  const [isDirty, setIsDirty] = useState(false);
  const isReturned = status === 'CHANGES_REQUESTED';

  const set = <K extends Key>(k: K, val: WizardValues[K]) => {
    setV((p) => ({...p, [k]: val}));
    setIsDirty(true);
    if (errors[k]) setErrors((e) => ({...e, [k]: ''}));
  };
  const setApproval = <K extends keyof ApprovalValues>(k: K, val: ApprovalValues[K]) => {
    setA((p) => (p ? {...p, [k]: val} : p));
    setIsDirty(true);
    if (errors[k]) setErrors((e) => ({...e, [k]: ''}));
  };
  const err = (k: FieldKey) => errors[k] || undefined;
  const stepHasError = (i: number) => STEPS[i].fields.some((f) => Boolean(errors[f]));
  const checks = useMemo(() => CHECKS.map((c) => ({...c, done: c.ok(v)})), [v]);
  const ready = checks.every((c) => c.done);

  /** Shows what the server rejected and opens the first step that needs a correction. */
  const showErrors = (res: {error: string; fieldErrors?: Record<string, string>}) => {
    setErrors(res.fieldErrors ?? {});
    setFormError(res.error);
    const first = STEPS.findIndex((s) => s.fields.some((f) => res.fieldErrors?.[f]));
    if (first >= 0) setStep(first);
  };

  const toPayload = (): ProposalInput => ({
    ...v,
    id: projectId ?? null,
    departmentId: v.departmentId || null,
    sector: v.sector as ProposalInput['sector'],
    readinessStatus: v.readinessStatus as ProposalInput['readinessStatus'],
    latitude: v.latitude ?? '',
    longitude: v.longitude ?? '',
    targetBeneficiaries: v.targetBeneficiaries ?? '',
    durationMonths: v.durationMonths ?? '',
    estimatedBudget: v.estimatedBudget ?? ('' as unknown as number),
  });

  const saveRecord = async () => {
    if (!projectId || !a) return;
    setSaving('record');
    setFormError(null);
    const res = await updateProjectRecordAction({...toPayload(), ...a, loadedAt, id: projectId, departmentId: v.departmentId ?? '', approvedBudget: a.approvedBudget ?? ''});
    setSaving(null);
    if (!res.ok) {
      showErrors(res);
      return;
    }
    toast.success(res.message ?? 'Project saved.');
    router.push(`/admin/projects/${projectId}`);
  };

  const save = async (): Promise<string | null> => {
    setFormError(null);
    const res = await saveProposalAction(toPayload());
    if (!res.ok) {
      showErrors(res);
      return null;
    }
    setErrors({});
    setIsDirty(false);
    return res.data.id;
  };

  const saveDraft = async () => {
    setSaving('draft');
    const id = await save();
    setSaving(null);
    if (!id) return;
    toast.success(projectId ? 'Draft saved.' : 'Draft created.');
    if (!projectId) router.replace(adminBase ? `/admin/projects/${id}` : `/department/projects/${id}/edit`);
    else router.refresh();
  };

  const saveAndSubmit = async () => {
    if (isReturned && !changeNote.trim()) {
      setFormError('Describe what you changed in response to the reviewer before resubmitting.');
      return;
    }
    setSaving('submit');
    const id = await save();
    if (!id) {
      setSaving(null);
      return;
    }
    const res = await deptTransitionAction({projectId: id, key: isReturned ? 'resubmit' : 'submit', reason: isReturned ? changeNote : null});
    setSaving(null);
    if (!res.ok) {
      setFormError(res.error);
      if (!projectId) router.replace(adminBase ? `/admin/projects/${id}` : `/department/projects/${id}/edit`);
      return;
    }
    toast.success('Submitted for review.');
    router.push(adminBase ? `/admin/projects/${id}` : `/department/projects/${id}`);
    router.refresh();
  };

  const blockOptions = blocks.map((b) => ({value: b.id, label: b.name}));
  const sectorOptions = Object.entries(SECTOR_META).map(([value, m]) => ({value, label: `${m.label} · ${m.hi}`}));
  const readinessOptions = Object.entries(READINESS_LABEL).map(([value, label]) => ({value, label}));

  return (
    <div className="flex flex-col gap-5">
      <nav aria-label="Proposal steps" className="rounded-none border border-border-button-default bg-background-primary-default p-2.5 sm:p-3">
        <ol className={cx('grid grid-cols-2 gap-1.5 sm:gap-2', a ? 'sm:grid-cols-3 lg:grid-cols-6' : 'sm:grid-cols-4 lg:grid-cols-7')}>
          {STEPS.map((s, i) => {
            const active = i === step;
            const hasErr = stepHasError(i);
            const past = i < step && !hasErr;
            return (
              <li key={s.label}>
                <button
                  type="button"
                  onClick={() => setStep(i)}
                  aria-current={active ? 'step' : undefined}
                  className={cx(
                    'flex w-full cursor-pointer items-start gap-2 rounded-none border p-2 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring',
                    active
                      ? 'border-portal-active bg-portal-surface-tint text-text-primary dark:bg-background-secondary-default'
                      : 'border-transparent text-text-primary hover:bg-background-secondary-hover',
                  )}
                >
                  <span
                    className={cx(
                      'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full text-caption-1-semibold',
                      hasErr
                        ? 'bg-red-100 text-text-error-primary'
                        : active
                          ? 'bg-accent-600 text-white'
                          : past
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-background-tertiary-default text-text-secondary',
                    )}
                  >
                    {hasErr ? (
                      <RiErrorWarningLine className="size-3.5" aria-hidden />
                    ) : past ? (
                      <RiCheckLine className="size-3.5" aria-hidden />
                    ) : (
                      i + 1
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-caption-1-semibold">{s.label}</span>
                    <span className="block truncate text-caption-1-regular text-text-tertiary">{s.description}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {formError ? <AlertBanner status="error" title={formError} /> : null}

      <SurfaceCard
        title={STEPS[step].label}
        subtitle={`Step ${step + 1} of ${STEPS.length}${referenceNumber ? ` · ${referenceNumber}` : ' · A reference number is generated when you first save.'}`}
      >
        <div className="flex flex-col gap-4">
          {step === 0 ? (
            <>
              {departments && departments.length > 0 ? (
                <Select
                  label="Department"
                  placeholder="Select responsible department"
                  selectedKey={v.departmentId || undefined}
                  onSelectionChange={(k) => set('departmentId', k ? String(k) : '')}
                  isRequired
                >
                  {departments.map((d) => (
                    <SelectItem key={d.id} id={d.id}>
                      {d.name}
                    </SelectItem>
                  ))}
                </Select>
              ) : null}
              <Input
                label="Project title"
                hint="Say what will be done and where, e.g. “Solar water supply for 6 tolas in Dulmi”."
                value={v.title}
                onChange={(x) => set('title', x)}
                isRequired
                isInvalid={Boolean(err('title'))}
                errorMessage={err('title')}
              />
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="flex flex-col gap-1">
                  <Select
                    label="Sector"
                    placeholder="Choose a sector"
                    selectedKey={v.sector || undefined}
                    onSelectionChange={(k) => set('sector', k ? String(k) : '')}
                    isRequired
                    isInvalid={Boolean(err('sector'))}
                  >
                    {sectorOptions.map((o) => (
                      <SelectItem key={o.value} id={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </Select>
                  {err('sector') ? <span className="text-caption-1-regular text-text-error-primary">{err('sector')}</span> : null}
                </div>
                <Input label="Subsector" hint="Optional, e.g. “Digital learning”." value={v.subsector} onChange={(x) => set('subsector', x)} />
                <div className="flex flex-col gap-1">
                  <Select
                    label="Readiness"
                    selectedKey={v.readinessStatus}
                    onSelectionChange={(k) => set('readinessStatus', k ? String(k) : 'CONCEPT')}
                  >
                    {readinessOptions.map((o) => (
                      <SelectItem key={o.value} id={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </Select>
                  <span className="text-caption-1-regular text-text-tertiary">How ready is the project to start?</span>
                </div>
              </div>
              <div className="border-t border-separator-border pt-3">
                <p className="mb-2 text-body-2-medium text-text-primary">Project cover photo (optional)</p>
                <ProjectCoverEditor value={v.coverImageUrl} onChange={(url) => set('coverImageUrl', url ?? '')} />
              </div>
            </>
          ) : null}

          {step === 1 ? (
            <>
              <Textarea
                label="Need / problem statement"
                hint={err('needStatement') ?? 'Describe the gap with evidence (records, surveys). Avoid unverified figures.'}
                value={v.needStatement}
                onChange={(x) => set('needStatement', x)}
                rows={5}
                isRequired
                isInvalid={Boolean(err('needStatement'))}
                maxLength={5000}
              />
              <Textarea
                label="Objectives"
                hint={err('objectives')}
                value={v.objectives}
                onChange={(x) => set('objectives', x)}
                rows={3}
                isInvalid={Boolean(err('objectives'))}
                maxLength={5000}
              />
              <Textarea
                label="Proposed intervention"
                hint={err('proposedIntervention') ?? 'What will be built, supplied or delivered.'}
                value={v.proposedIntervention}
                onChange={(x) => set('proposedIntervention', x)}
                rows={4}
                isInvalid={Boolean(err('proposedIntervention'))}
                maxLength={5000}
              />
              <Textarea
                label="Project description"
                hint="Shown to companies on the public listing once approved."
                value={v.description}
                onChange={(x) => set('description', x)}
                rows={5}
                maxLength={8000}
              />
            </>
          ) : null}

          {step === 2 ? (
            <>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="flex flex-col gap-1">
                  <Select
                    label="Block"
                    placeholder="Choose a block"
                    selectedKey={v.blockId || undefined}
                    onSelectionChange={(k) => set('blockId', k ? String(k) : '')}
                    isRequired
                    isInvalid={Boolean(err('blockId'))}
                  >
                    {blockOptions.map((o) => (
                      <SelectItem key={o.value} id={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </Select>
                  {err('blockId') ? <span className="text-caption-1-regular text-text-error-primary">{err('blockId')}</span> : null}
                </div>
                <Input label="Panchayat" value={v.panchayat} onChange={(x) => set('panchayat', x)} />
                <Input label="Village / tola" value={v.village} onChange={(x) => set('village', x)} />
              </div>
              <Input
                label="Location description"
                hint="Public-safe description of the site."
                value={v.locationDescription}
                onChange={(x) => set('locationDescription', x)}
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <NumberField
                  label="Latitude"
                  hint={err('latitude') ?? 'Optional, decimal degrees'}
                  value={v.latitude ?? NaN}
                  onChange={(x) => set('latitude', Number.isFinite(x) ? x : null)}
                  formatOptions={COORDINATE_FORMAT}
                  isInvalid={Boolean(err('latitude'))}
                />
                <NumberField
                  label="Longitude"
                  hint={err('longitude') ?? 'Optional, decimal degrees'}
                  value={v.longitude ?? NaN}
                  onChange={(x) => set('longitude', Number.isFinite(x) ? x : null)}
                  formatOptions={COORDINATE_FORMAT}
                  isInvalid={Boolean(err('longitude'))}
                />
              </div>
              <div className="flex flex-col gap-1">
                <Switch isSelected={v.isLocationSensitive} onChange={(x) => set('isLocationSensitive', x)}>
                  Sensitive location
                </Switch>
                <p className="text-caption-1-regular text-text-secondary">
                  Turn on for schools, health facilities, shelters or vulnerable groups. Exact coordinates will never be shown publicly — only the block.
                </p>
              </div>
            </>
          ) : null}

          {step === 3 ? (
            <>
              <div className="max-w-sm">
                <NumberField
                  label="Target beneficiaries"
                  hint={err('targetBeneficiaries') ?? 'Direct beneficiaries expected.'}
                  value={v.targetBeneficiaries ?? NaN}
                  onChange={(x) => set('targetBeneficiaries', Number.isFinite(x) ? Math.round(x) : null)}
                  minValue={0}
                  isInvalid={Boolean(err('targetBeneficiaries'))}
                />
              </div>
              <Textarea
                label="Who counts as a beneficiary?"
                hint="e.g. “Students enrolled in classes 9–10”, “Households with a tap connection”. Distinguish individuals from households."
                value={v.beneficiaryDefinition}
                onChange={(x) => set('beneficiaryDefinition', x)}
                rows={2}
              />
              <Textarea
                label="How was the number estimated?"
                hint={err('beneficiaryMethodology') ?? 'Source records and method. Required before submission.'}
                value={v.beneficiaryMethodology}
                onChange={(x) => set('beneficiaryMethodology', x)}
                rows={3}
                isInvalid={Boolean(err('beneficiaryMethodology'))}
              />
            </>
          ) : null}

          {step === 4 ? (
            <>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <NumberField
                  label="Estimated project cost (₹)"
                  hint={
                    err('estimatedBudget') ??
                    (v.estimatedBudget ? `${formatINR(v.estimatedBudget)} · ${formatINRCompact(v.estimatedBudget)}` : 'Department estimate in rupees')
                  }
                  value={v.estimatedBudget ?? NaN}
                  onChange={(x) => set('estimatedBudget', Number.isFinite(x) ? x : null)}
                  minValue={0}
                  isRequired
                  isInvalid={Boolean(err('estimatedBudget'))}
                />
                <Input label="Estimate date" type="date" hint="When the estimate was prepared" value={v.estimateDate} onChange={(x) => set('estimateDate', x)} />
                <NumberField
                  label="Expected duration (months)"
                  hint={err('durationMonths') ?? 'Between 1 and 120 months'}
                  value={v.durationMonths ?? NaN}
                  onChange={(x) => set('durationMonths', Number.isFinite(x) ? Math.round(x) : null)}
                  minValue={1}
                  maxValue={120}
                  isInvalid={Boolean(err('durationMonths'))}
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input label="Proposed start date" type="date" value={v.startDate} onChange={(x) => set('startDate', x)} />
                <Input
                  label="Expected completion date"
                  type="date"
                  value={v.expectedCompletionDate}
                  onChange={(x) => set('expectedCompletionDate', x)}
                  isInvalid={Boolean(err('expectedCompletionDate'))}
                  errorMessage={err('expectedCompletionDate')}
                />
              </div>
              {a ? (
                <fieldset className="grid grid-cols-1 gap-4 border-t border-separator-border pt-4 sm:grid-cols-2">
                  <legend className="sr-only">Approval</legend>
                  <NumberField
                    label="Approved cost (₹)"
                    hint={err('approvedBudget') ?? (a.approvedBudget ? formatINRCompact(a.approvedBudget) : 'Leave empty until it is approved')}
                    value={a.approvedBudget ?? NaN}
                    onChange={(x) => setApproval('approvedBudget', Number.isFinite(x) ? x : null)}
                    minValue={0}
                    isInvalid={Boolean(err('approvedBudget'))}
                  />
                  <Input label="Sanction order number" value={a.approvalReference} onChange={(x) => setApproval('approvalReference', x)} />
                  <Input label="Sanction letter date" type="date" value={a.sanctionLetterDate} onChange={(x) => setApproval('sanctionLetterDate', x)} />
                  <Input
                    label="Financial year"
                    placeholder="2026-27"
                    value={a.financialYear}
                    onChange={(x) => setApproval('financialYear', x)}
                    isInvalid={Boolean(err('financialYear'))}
                    errorMessage={err('financialYear')}
                  />
                </fieldset>
              ) : null}
              <AlertBanner
                status="info"
                title="The portal does not collect or transfer money"
                description="This is an estimate for discovery and planning. Any CSR funding follows the company's own approvals and a separate agreement."
              />
            </>
          ) : null}

          {step === 5 ? (
            <>
              <Textarea
                label="Expected outputs"
                hint="Tangible deliverables (assets, trainings, services)."
                value={v.expectedOutputs}
                onChange={(x) => set('expectedOutputs', x)}
                rows={3}
              />
              <Textarea
                label="Expected outcomes"
                hint="Changes you expect to measure against a baseline."
                value={v.expectedOutcomes}
                onChange={(x) => set('expectedOutcomes', x)}
                rows={3}
              />
              <Textarea label="Environmental considerations" value={v.environmentalConsiderations} onChange={(x) => set('environmentalConsiderations', x)} rows={2} />
              <Textarea
                label="Operation & maintenance plan"
                hint={err('operationMaintenancePlan') ?? 'Who maintains the asset after handover, and how it is funded. Required before submission.'}
                value={v.operationMaintenancePlan}
                onChange={(x) => set('operationMaintenancePlan', x)}
                rows={3}
                isInvalid={Boolean(err('operationMaintenancePlan'))}
              />
              <Textarea
                label="Scheme convergence"
                hint="Other schemes funding related components. Must not duplicate CSR funding."
                value={v.schemeConvergence}
                onChange={(x) => set('schemeConvergence', x)}
                rows={2}
              />
            </>
          ) : null}

          {step === 6 ? (
            <div className="flex flex-col gap-4">
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="rounded-none border border-separator-border bg-background-secondary-default p-4">
                  <p className="mb-3 text-body-medium text-text-primary">Submission checklist</p>
                  <ul className="flex flex-col gap-2">
                    {checks.map((c) => (
                      <li key={c.label} className="flex items-center justify-between gap-2 text-body-2-regular text-text-primary">
                        <span className="flex items-center gap-2">
                          <StatusDot color={c.done ? 'green' : 'yellow'} halo={false} />
                          <span>{c.label}</span>
                        </span>
                        {!c.done ? (
                          <Button size="xs" variant="ghost" onClick={() => setStep(c.step)}>
                            Fix
                          </Button>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </div>
                <MetadataGrid
                  items={[
                    {label: 'Title', value: v.title || '—'},
                    {label: 'Sector', value: v.sector ? SECTOR_META[v.sector as keyof typeof SECTOR_META].label : '—'},
                    {label: 'Block', value: blocks.find((b) => b.id === v.blockId)?.name ?? '—'},
                    {label: 'Estimated cost', value: formatINR(v.estimatedBudget)},
                    {label: 'Beneficiaries', value: v.targetBeneficiaries ? v.targetBeneficiaries.toLocaleString('en-IN') : '—'},
                    {label: 'Duration', value: v.durationMonths ? `${v.durationMonths} months` : '—'},
                    {label: 'Location visibility', value: v.isLocationSensitive ? 'Block only (sensitive)' : 'Village shown'},
                  ]}
                />
              </div>
              {isReturned ? (
                <Textarea
                  label="What did you change?"
                  hint="Required to resubmit. The reviewer sees this note."
                  value={changeNote}
                  onChange={setChangeNote}
                  rows={3}
                  isRequired
                />
              ) : null}
              <p className="text-body-2-regular text-text-secondary">
                After submission the proposal is locked for editing. The department reviewer verifies it, the District CSR Cell recommends it, and only the competent authority can approve it for public listing.
              </p>
            </div>
          ) : null}
        </div>
      </SurfaceCard>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Button variant="secondary" isDisabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}>
            Back
          </Button>
          {step < STEPS.length - 1 ? (
            <Button variant="secondary" onClick={() => setStep((s) => s + 1)}>
              Next
            </Button>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isDirty ? <span className="text-caption-1-regular text-text-secondary">Unsaved changes</span> : null}
          {a ? (
            <Button variant="primary" onClick={() => void saveRecord()} isLoading={saving === 'record'} isDisabled={saving !== null || !isDirty}>
              Save changes
            </Button>
          ) : (
            <Button variant="secondary" onClick={() => void saveDraft()} isLoading={saving === 'draft'} isDisabled={saving !== null}>
              {projectId ? 'Save draft' : 'Create draft'}
            </Button>
          )}
          {!a && step === STEPS.length - 1 ? (
            <Button
              variant="primary"
              onClick={() => void saveAndSubmit()}
              isLoading={saving === 'submit'}
              isDisabled={!ready || saving !== null}
            >
              {isReturned ? 'Save & resubmit' : 'Save & submit for review'}
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
