'use client';

import type {ISODateString} from '@astryxdesign/core/utils';

import {useMemo, useState} from 'react';
import {useRouter} from 'next/navigation';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Card} from '@astryxdesign/core/Card';
import {Stepper, Step} from '@astryxdesign/core/Stepper';
import {FormLayout} from '@astryxdesign/core/FormLayout';
import {Grid} from '@astryxdesign/core/Grid';
import {TextInput} from '@astryxdesign/core/TextInput';
import {TextArea} from '@astryxdesign/core/TextArea';
import {Selector} from '@astryxdesign/core/Selector';
import {NumberInput} from '@astryxdesign/core/NumberInput';
import {DateInput} from '@astryxdesign/core/DateInput';
import {Switch} from '@astryxdesign/core/Switch';
import {Button} from '@astryxdesign/core/Button';
import {Banner} from '@astryxdesign/core/Banner';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {List, ListItem} from '@astryxdesign/core/List';
import {StatusDot} from '@astryxdesign/core/StatusDot';
import {MetadataList, MetadataListItem} from '@astryxdesign/core/MetadataList';
import {useToast} from '@astryxdesign/core/Toast';
import {saveProposalAction, deptTransitionAction, type ProposalInput} from '@/server/actions/department';
type ISO = ISODateString;
const iso = (x: string): ISO | undefined => (x ? (x as ISO) : undefined);

import {SECTOR_META, READINESS_LABEL, formatINR, formatINRCompact} from '@/lib/format';

export interface WizardValues {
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
}

export const EMPTY_WIZARD: WizardValues = {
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
};

type Key = keyof WizardValues;

const STEPS: Array<{label: string; description: string; fields: Key[]}> = [
  {label: 'Basics', description: 'Title, sector, readiness', fields: ['title', 'sector', 'subsector', 'readinessStatus']},
  {label: 'Need', description: 'Problem and objectives', fields: ['needStatement', 'objectives', 'proposedIntervention', 'description']},
  {label: 'Location', description: 'Block, panchayat, village', fields: ['blockId', 'panchayat', 'village', 'locationDescription', 'latitude', 'longitude', 'isLocationSensitive']},
  {label: 'Beneficiaries', description: 'Who benefits and how counted', fields: ['targetBeneficiaries', 'beneficiaryDefinition', 'beneficiaryMethodology']},
  {label: 'Budget & timeline', description: 'Cost estimate and schedule', fields: ['estimatedBudget', 'estimateDate', 'durationMonths', 'startDate', 'expectedCompletionDate']},
  {label: 'Results & sustainability', description: 'Outputs, outcomes, O&M', fields: ['expectedOutputs', 'expectedOutcomes', 'environmentalConsiderations', 'operationMaintenancePlan', 'schemeConvergence']},
  {label: 'Review', description: 'Check and submit', fields: []},
];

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
  status,
  referenceNumber,
}: {
  projectId?: string;
  initial: WizardValues;
  blocks: Array<{id: string; name: string}>;
  status?: string;
  referenceNumber?: string;
}) {
  const router = useRouter();
  const showToast = useToast();
  const [v, setV] = useState<WizardValues>(initial);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState<'draft' | 'submit' | null>(null);
  const [changeNote, setChangeNote] = useState('');
  const [isDirty, setIsDirty] = useState(false);
  const isReturned = status === 'CHANGES_REQUESTED';

  const set = <K extends Key>(k: K, val: WizardValues[K]) => {
    setV((p) => ({...p, [k]: val}));
    setIsDirty(true);
    if (errors[k]) setErrors((e) => ({...e, [k]: ''}));
  };
  const st = (k: Key) => (errors[k] ? {type: 'error' as const, message: errors[k]} : undefined);
  const stepHasError = (i: number) => STEPS[i].fields.some((f) => errors[f]);
  const checks = useMemo(() => CHECKS.map((c) => ({...c, done: c.ok(v)})), [v]);
  const ready = checks.every((c) => c.done);

  const save = async (): Promise<string | null> => {
    setFormError(null);
    const payload: ProposalInput = {
      ...v,
      id: projectId ?? null,
      sector: v.sector as ProposalInput['sector'],
      readinessStatus: v.readinessStatus as ProposalInput['readinessStatus'],
      latitude: v.latitude ?? '',
      longitude: v.longitude ?? '',
      targetBeneficiaries: v.targetBeneficiaries ?? '',
      durationMonths: v.durationMonths ?? '',
      estimatedBudget: v.estimatedBudget ?? ('' as unknown as number),
    };
    const res = await saveProposalAction(payload);
    if (!res.ok) {
      setErrors(res.fieldErrors ?? {});
      setFormError(res.error);
      const first = STEPS.findIndex((s) => s.fields.some((f) => res.fieldErrors?.[f]));
      if (first >= 0) setStep(first);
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
    showToast({body: projectId ? 'Draft saved.' : 'Draft created. You can come back to it anytime.'});
    if (!projectId) router.replace(`/department/projects/${id}/edit`);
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
      if (!projectId) router.replace(`/department/projects/${id}/edit`);
      return;
    }
    showToast({body: 'Submitted for department review. The reviewer and district CSR cell have been notified.'});
    router.push(`/department/projects/${id}`);
    router.refresh();
  };

  const blockOptions = blocks.map((b) => ({value: b.id, label: b.name}));
  const sectorOptions = Object.entries(SECTOR_META).map(([value, m]) => ({value, label: `${m.label} · ${m.hi}`, description: m.description}));
  const readinessOptions = Object.entries(READINESS_LABEL).map(([value, label]) => ({value, label}));

  return (
    <VStack gap={5}>
      <Card>
        <Stepper activeStep={step} onStepClick={setStep} label="Proposal steps" density="compact" horizontalOptions={{minimumStepWidth: 110, collapsedVariant: 'withLabelAndControls'}}>
          {STEPS.map((s, i) => (
            <Step key={s.label} step={i} label={s.label} description={s.description} status={stepHasError(i) ? 'error' : i < step ? 'success' : undefined} />
          ))}
        </Stepper>
      </Card>

      {formError ? <Banner status="error" title={formError} /> : null}

      <Card padding={6}>
        <VStack gap={5}>
          <VStack gap={1}>
            <Heading level={2}>{STEPS[step].label}</Heading>
            <Text type="supporting">
              Step {step + 1} of {STEPS.length}
              {referenceNumber ? ` · ${referenceNumber}` : ' · A reference number is generated when you first save.'}
            </Text>
          </VStack>

          {step === 0 ? (
            <FormLayout>
              <TextInput label="Project title" description="Say what will be done and where, e.g. “Solar water supply for 6 tolas in Dulmi”." value={v.title} onChange={(x) => set('title', x)} isRequired status={st('title')} />
              <Grid columns={{minWidth: 240, repeat: 'fit'}} gap={4}>
                <Selector label="Sector" options={sectorOptions} value={v.sector || undefined} onChange={(x) => set('sector', x ?? '')} isRequired status={st('sector')} placeholder="Choose a sector" />
                <TextInput label="Subsector" description="Optional, e.g. “Digital learning”." value={v.subsector} onChange={(x) => set('subsector', x)} isOptional />
                <Selector label="Readiness" description="How ready is the project to start?" options={readinessOptions} value={v.readinessStatus} onChange={(x) => set('readinessStatus', x ?? 'CONCEPT')} />
              </Grid>
            </FormLayout>
          ) : null}

          {step === 1 ? (
            <FormLayout>
              <TextArea label="Need / problem statement" description="Describe the gap with evidence (records, surveys). Avoid unverified figures." value={v.needStatement} onChange={(x) => set('needStatement', x)} rows={5} isRequired status={st('needStatement')} maxLength={5000} />
              <TextArea label="Objectives" value={v.objectives} onChange={(x) => set('objectives', x)} rows={3} status={st('objectives')} maxLength={5000} />
              <TextArea label="Proposed intervention" description="What will be built, supplied or delivered." value={v.proposedIntervention} onChange={(x) => set('proposedIntervention', x)} rows={4} status={st('proposedIntervention')} maxLength={5000} />
              <TextArea label="Project description" description="Shown to companies on the public listing once approved." value={v.description} onChange={(x) => set('description', x)} rows={5} isOptional maxLength={8000} />
            </FormLayout>
          ) : null}

          {step === 2 ? (
            <FormLayout>
              <Grid columns={{minWidth: 220, repeat: 'fit'}} gap={4}>
                <Selector label="Block" options={blockOptions} value={v.blockId || undefined} onChange={(x) => set('blockId', x ?? '')} isRequired status={st('blockId')} placeholder="Choose a block" />
                <TextInput label="Panchayat" value={v.panchayat} onChange={(x) => set('panchayat', x)} isOptional />
                <TextInput label="Village / tola" value={v.village} onChange={(x) => set('village', x)} isOptional />
              </Grid>
              <TextInput label="Location description" description="Public-safe description of the site." value={v.locationDescription} onChange={(x) => set('locationDescription', x)} isOptional />
              <Grid columns={{minWidth: 200, repeat: 'fit'}} gap={4}>
                <NumberInput label="Latitude" description="Optional, decimal degrees" value={v.latitude} onChange={(x) => set('latitude', Number.isFinite(x) ? x : null)} step={0.0001} hasClear status={st('latitude')} />
                <NumberInput label="Longitude" description="Optional, decimal degrees" value={v.longitude} onChange={(x) => set('longitude', Number.isFinite(x) ? x : null)} step={0.0001} hasClear status={st('longitude')} />
              </Grid>
              <Switch
                label="Sensitive location"
                description="Turn on for schools, health facilities, shelters or vulnerable groups. Exact coordinates will never be shown publicly — only the block."
                value={v.isLocationSensitive}
                onChange={(x) => set('isLocationSensitive', x)}
              />
            </FormLayout>
          ) : null}

          {step === 3 ? (
            <FormLayout>
              <NumberInput label="Target beneficiaries" description="Direct beneficiaries expected." value={v.targetBeneficiaries} onChange={(x) => set('targetBeneficiaries', Number.isFinite(x) ? x : null)} min={0} isIntegerOnly hasClear status={st('targetBeneficiaries')} formatValue={(n) => n.toLocaleString('en-IN')} />
              <TextArea label="Who counts as a beneficiary?" description="e.g. “Students enrolled in classes 9–10”, “Households with a tap connection”. Distinguish individuals from households." value={v.beneficiaryDefinition} onChange={(x) => set('beneficiaryDefinition', x)} rows={2} />
              <TextArea label="How was the number estimated?" description="Source records and method. Required before submission." value={v.beneficiaryMethodology} onChange={(x) => set('beneficiaryMethodology', x)} rows={3} status={st('beneficiaryMethodology')} />
            </FormLayout>
          ) : null}

          {step === 4 ? (
            <FormLayout>
              <Grid columns={{minWidth: 220, repeat: 'fit'}} gap={4}>
                <NumberInput
                  label="Estimated project cost (₹)"
                  description={v.estimatedBudget ? `${formatINR(v.estimatedBudget)} · ${formatINRCompact(v.estimatedBudget)}` : 'Department estimate in rupees'}
                  value={v.estimatedBudget}
                  onChange={(x) => set('estimatedBudget', Number.isFinite(x) ? x : null)}
                  min={0}
                  isRequired
                  status={st('estimatedBudget')}
                  formatValue={(n) => n.toLocaleString('en-IN')}
                />
                <DateInput label="Estimate date" description="When the estimate was prepared" value={iso(v.estimateDate)} onChange={(x) => set('estimateDate', x ?? '')} hasClear />
                <NumberInput label="Expected duration" value={v.durationMonths} onChange={(x) => set('durationMonths', Number.isFinite(x) ? x : null)} min={1} max={120} isIntegerOnly units="months" hasClear status={st('durationMonths')} />
              </Grid>
              <Grid columns={{minWidth: 220, repeat: 'fit'}} gap={4}>
                <DateInput label="Proposed start date" value={iso(v.startDate)} onChange={(x) => set('startDate', x ?? '')} hasClear isOptional />
                <DateInput label="Expected completion date" value={iso(v.expectedCompletionDate)} onChange={(x) => set('expectedCompletionDate', x ?? '')} min={iso(v.startDate)} hasClear isOptional />
              </Grid>
              <Banner status="info" title="The portal does not collect or transfer money" description="This is an estimate for discovery and planning. Any CSR funding follows the company's own approvals and a separate agreement." />
            </FormLayout>
          ) : null}

          {step === 5 ? (
            <FormLayout>
              <TextArea label="Expected outputs" description="Tangible deliverables (assets, trainings, services)." value={v.expectedOutputs} onChange={(x) => set('expectedOutputs', x)} rows={3} />
              <TextArea label="Expected outcomes" description="Changes you expect to measure against a baseline." value={v.expectedOutcomes} onChange={(x) => set('expectedOutcomes', x)} rows={3} />
              <TextArea label="Environmental considerations" value={v.environmentalConsiderations} onChange={(x) => set('environmentalConsiderations', x)} rows={2} isOptional />
              <TextArea label="Operation & maintenance plan" description="Who maintains the asset after handover, and how it is funded. Required before submission." value={v.operationMaintenancePlan} onChange={(x) => set('operationMaintenancePlan', x)} rows={3} status={st('operationMaintenancePlan')} />
              <TextArea label="Scheme convergence" description="Other schemes funding related components. Must not duplicate CSR funding; DMFT records are kept separate." value={v.schemeConvergence} onChange={(x) => set('schemeConvergence', x)} rows={2} isOptional />
            </FormLayout>
          ) : null}

          {step === 6 ? (
            <VStack gap={4}>
              <Grid columns={{minWidth: 280, repeat: 'fit'}} gap={4} align="start">
                <Card variant="muted">
                  <VStack gap={2}>
                    <Text weight="semibold">Submission checklist</Text>
                    <List density="compact">
                      {checks.map((c) => (
                        <ListItem
                          key={c.label}
                          label={c.label}
                          startContent={<StatusDot variant={c.done ? 'success' : 'warning'} label={c.done ? 'Complete' : 'Missing'} />}
                          endContent={c.done ? undefined : <Button size="sm" variant="ghost" label="Fix" onClick={() => setStep(c.step)} />}
                        />
                      ))}
                    </List>
                  </VStack>
                </Card>
                <MetadataList title="Summary">
                  <MetadataListItem label="Title">{v.title || '—'}</MetadataListItem>
                  <MetadataListItem label="Sector">{v.sector ? SECTOR_META[v.sector as keyof typeof SECTOR_META].label : '—'}</MetadataListItem>
                  <MetadataListItem label="Block">{blocks.find((b) => b.id === v.blockId)?.name ?? '—'}</MetadataListItem>
                  <MetadataListItem label="Estimated cost">{formatINR(v.estimatedBudget)}</MetadataListItem>
                  <MetadataListItem label="Beneficiaries">{v.targetBeneficiaries ? v.targetBeneficiaries.toLocaleString('en-IN') : '—'}</MetadataListItem>
                  <MetadataListItem label="Duration">{v.durationMonths ? `${v.durationMonths} months` : '—'}</MetadataListItem>
                  <MetadataListItem label="Location visibility">{v.isLocationSensitive ? 'Block only (sensitive)' : 'Village shown'}</MetadataListItem>
                </MetadataList>
              </Grid>
              {isReturned ? (
                <TextArea label="What did you change?" description="Required to resubmit. The reviewer sees this note." value={changeNote} onChange={setChangeNote} rows={3} isRequired />
              ) : null}
              <Text type="supporting" as="p">
                After submission the proposal is locked for editing. The department reviewer verifies it, the District CSR Cell recommends it, and only the competent authority can approve it for public listing.
              </Text>
            </VStack>
          ) : null}
        </VStack>
      </Card>

      <HStack hAlign="between" wrap="wrap" gap={2}>
        <HStack gap={2}>
          <Button label="Back" isDisabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))} />
          {step < STEPS.length - 1 ? <Button label="Next" variant="secondary" onClick={() => setStep((s) => s + 1)} /> : null}
        </HStack>
        <HStack gap={2} vAlign="center">
          {isDirty ? <Text type="supporting" size="sm">Unsaved changes</Text> : null}
          <Button label={projectId ? 'Save draft' : 'Create draft'} onClick={() => void saveDraft()} isLoading={saving === 'draft'} isDisabled={saving !== null} />
          {step === STEPS.length - 1 ? (
            <Button
              label={isReturned ? 'Save & resubmit' : 'Save & submit for review'}
              variant="primary"
              onClick={() => void saveAndSubmit()}
              isLoading={saving === 'submit'}
              isDisabled={!ready || saving !== null}
              tooltip={ready ? undefined : 'Complete the checklist first'}
            />
          ) : null}
        </HStack>
      </HStack>
    </VStack>
  );
}
