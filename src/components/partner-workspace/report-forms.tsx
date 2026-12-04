'use client';

import {useMemo, useState, type ComponentProps} from 'react';
import {useRouter} from 'next/navigation';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Grid} from '@astryxdesign/core/Grid';
import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Selector} from '@astryxdesign/core/Selector';
import {DateInput} from '@astryxdesign/core/DateInput';
import {TextArea} from '@astryxdesign/core/TextArea';
import {TextInput} from '@astryxdesign/core/TextInput';
import {NumberInput} from '@astryxdesign/core/NumberInput';
import {Slider} from '@astryxdesign/core/Slider';
import {Button} from '@astryxdesign/core/Button';
import {Banner} from '@astryxdesign/core/Banner';
import {useToast} from '@astryxdesign/core/Toast';
import {submitFinancialAction, submitImpactAction, submitProgressAction} from '@/server/actions/reporting';
import {DocumentUploader} from '@/components/documents/document-uploader';

export interface ReportProject {
  id: string;
  title: string;
  referenceNumber: string;
  milestones: Array<{id: string; title: string; progressPercent: number; status: string}>;
}

type ISODate = NonNullable<ComponentProps<typeof DateInput>['value']>;
const today = () => new Date().toISOString().slice(0, 10) as ISODate;
const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10) as ISODate;
const errStatus = (e: Record<string, string>, k: string) => (e[k] ? {type: 'error' as const, message: e[k]} : undefined);

/** Progress update with optional resubmission of a returned report, followed by an evidence upload step. */
export function ProgressForm({projects, replaces}: {projects: ReportProject[]; replaces?: {id: string; projectId: string; milestoneId: string | null; narrative: string; periodStart: string; periodEnd: string; reviewComment: string | null} | null}) {
  const router = useRouter();
  const showToast = useToast();
  const [projectId, setProjectId] = useState<string>(replaces?.projectId ?? projects[0]?.id ?? '');
  const project = useMemo(() => projects.find((p) => p.id === projectId), [projects, projectId]);
  const [milestoneId, setMilestoneId] = useState<string | null>(replaces?.milestoneId ?? null);
  const [periodStart, setPeriodStart] = useState<ISODate | undefined>((replaces?.periodStart as ISODate | undefined) ?? daysAgo(30));
  const [periodEnd, setPeriodEnd] = useState<ISODate | undefined>((replaces?.periodEnd as ISODate | undefined) ?? today());
  const [narrative, setNarrative] = useState(replaces?.narrative ?? '');
  const [value, setValue] = useState<number | null>(null);
  const [unit, setUnit] = useState('');
  const [pct, setPct] = useState<number>(project?.milestones.find((m) => m.id === milestoneId)?.progressPercent ?? 0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [submittedFor, setSubmittedFor] = useState<string | null>(null);

  if (projects.length === 0) return <Banner status="info" title="No projects to report on yet" description="Progress reporting opens once your organization is a party to a formalized partnership." />;

  const submit = async () => {
    setIsSaving(true);
    setFormError(null);
    const res = await submitProgressAction({
      projectId,
      milestoneId: milestoneId ?? '',
      periodStart,
      periodEnd,
      narrative,
      physicalProgressValue: value ?? '',
      physicalProgressUnit: unit,
      milestoneProgressPercent: milestoneId ? pct : '',
      replacesId: replaces?.id ?? '',
    });
    setIsSaving(false);
    if (!res.ok) {
      setErrors(res.fieldErrors ?? {});
      setFormError(res.error);
      return;
    }
    setErrors({});
    setSubmittedFor(projectId);
    setNarrative('');
    showToast({body: res.message ?? 'Submitted'});
    router.refresh();
  };

  return (
    <Card>
      <VStack gap={4}>
        <Heading level={2}>{replaces ? 'Correct a returned report' : 'Submit a progress update'}</Heading>
        {replaces?.reviewComment ? <Banner status="warning" title="Reviewer’s comment" description={replaces.reviewComment} /> : null}
        {formError ? <Banner status="error" title={formError} /> : null}
        <Grid columns={{minWidth: 240, repeat: 'fill'}} gap={3}>
          <Selector label="Project" options={projects.map((p) => ({value: p.id, label: p.title, description: p.referenceNumber}))} value={projectId} onChange={(v) => (v && setProjectId(v), setMilestoneId(null))} isRequired />
          <Selector
            label="Milestone"
            options={(project?.milestones ?? []).map((m) => ({value: m.id, label: m.title, description: `${m.progressPercent}% · ${m.status.replace('_', ' ').toLowerCase()}`}))}
            value={milestoneId}
            hasClear
            onChange={(v) => {
              setMilestoneId(v);
              setPct(project?.milestones.find((m) => m.id === v)?.progressPercent ?? 0);
            }}
            placeholder="General project update"
            isOptional
          />
          <DateInput label="Period start" value={periodStart} onChange={setPeriodStart} max={today()} isRequired status={errStatus(errors, 'periodStart')} />
          <DateInput label="Period end" value={periodEnd} onChange={setPeriodEnd} max={today()} isRequired status={errStatus(errors, 'periodEnd')} />
        </Grid>
        <TextArea
          label="What was achieved in this period?"
          description="Activities completed, deviations from plan, risks, and support needed from the department or district."
          value={narrative}
          onChange={setNarrative}
          rows={5}
          maxLength={5000}
          isRequired
          status={errStatus(errors, 'narrative')}
        />
        <Grid columns={{minWidth: 200, repeat: 'fill'}} gap={3}>
          <NumberInput label="Physical progress value" description="Only with a defined unit." value={value} onChange={(n) => setValue(Number.isFinite(n) ? n : null)} min={0} hasClear isOptional />
          <TextInput label="Unit" placeholder="e.g. schools installed, % of works" value={unit} onChange={setUnit} isOptional />
          {milestoneId ? (
            <Slider label="Milestone completion" value={pct} onChange={(n: number) => setPct(n)} min={0} max={100} step={5} />
          ) : null}
        </Grid>
        <HStack hAlign="end">
          <Button label={replaces ? 'Submit correction' : 'Submit update'} variant="primary" isLoading={isSaving} onClick={() => void submit()} />
        </HStack>
        {submittedFor ? (
          <VStack gap={2}>
            <Banner status="success" title="Update submitted for district review" description="Now attach photographs or evidence documents for this project. Uploaded files are private to the district, department and project partners." />
            <DocumentUploader projectId={submittedFor} allowedTypes={['PROGRESS_EVIDENCE', 'PHOTOGRAPH']} defaultType="PROGRESS_EVIDENCE" allowPublic={false} />
          </VStack>
        ) : null}
      </VStack>
    </Card>
  );
}

export interface IndicatorOption {
  id: string;
  name: string;
  unit: string;
  projectTitle: string;
  definition: string;
  methodology: string;
}

export function ImpactForm({indicators}: {indicators: IndicatorOption[]}) {
  const router = useRouter();
  const showToast = useToast();
  const [indicatorId, setIndicatorId] = useState<string>(indicators[0]?.id ?? '');
  const ind = indicators.find((i) => i.id === indicatorId);
  const [periodStart, setPeriodStart] = useState<ISODate | undefined>(daysAgo(90));
  const [periodEnd, setPeriodEnd] = useState<ISODate | undefined>(today());
  const [value, setValue] = useState<number | null>(null);
  const [method, setMethod] = useState('');
  const [evidence, setEvidence] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  if (indicators.length === 0) return <Banner status="info" title="No impact indicators defined yet" description="The district team defines indicators (with baseline, target and method) for each partnered project." />;
  return (
    <Card>
      <VStack gap={4}>
        <Heading level={2}>Report an impact observation</Heading>
        {formError ? <Banner status="error" title={formError} /> : null}
        <Selector label="Indicator" options={indicators.map((i) => ({value: i.id, label: i.name, description: `${i.projectTitle} · ${i.unit}`}))} value={indicatorId} onChange={(v) => v && setIndicatorId(v)} isRequired />
        {ind ? (
          <Text type="supporting" as="p">
            Definition: {ind.definition}. Agreed method: {ind.methodology}
          </Text>
        ) : null}
        <Grid columns={{minWidth: 200, repeat: 'fill'}} gap={3}>
          <DateInput label="Period start" value={periodStart} onChange={setPeriodStart} max={today()} isRequired />
          <DateInput label="Period end" value={periodEnd} onChange={setPeriodEnd} max={today()} isRequired />
          <NumberInput label={`Actual value${ind ? ` (${ind.unit})` : ''}`} value={value} onChange={(n) => setValue(Number.isFinite(n) ? n : null)} min={0} isRequired status={errStatus(errors, 'actualValue')} />
        </Grid>
        <TextInput label="How was this measured?" placeholder="e.g. attendance register count, verified on sample basis" value={method} onChange={setMethod} isRequired status={errStatus(errors, 'measurementMethod')} />
        <TextInput label="Evidence source" placeholder="e.g. Quarterly report Q2, register photos uploaded" value={evidence} onChange={setEvidence} isOptional />
        <Text type="supporting" size="sm">
          Report what was measured. Do not attribute outcomes to the project without an evaluation; the district reviews every observation before it appears in analytics.
        </Text>
        <HStack hAlign="end">
          <Button
            label="Submit observation"
            variant="primary"
            isLoading={isSaving}
            onClick={async () => {
              setIsSaving(true);
              setFormError(null);
              const res = await submitImpactAction({indicatorId, periodStart, periodEnd, actualValue: value ?? '', measurementMethod: method, evidenceSource: evidence});
              setIsSaving(false);
              if (!res.ok) {
                setErrors(res.fieldErrors ?? {});
                return setFormError(res.error);
              }
              setErrors({});
              setValue(null);
              showToast({body: res.message ?? 'Submitted'});
              router.refresh();
            }}
          />
        </HStack>
      </VStack>
    </Card>
  );
}

export function FinancialForm({projects, canStateCommitment}: {projects: Array<{id: string; title: string; referenceNumber: string}>; canStateCommitment: boolean}) {
  const router = useRouter();
  const showToast = useToast();
  const [projectId, setProjectId] = useState<string>(projects[0]?.id ?? '');
  const [periodStart, setPeriodStart] = useState<ISODate | undefined>(daysAgo(90));
  const [periodEnd, setPeriodEnd] = useState<ISODate | undefined>(today());
  const [commit, setCommit] = useState<number | null>(null);
  const [released, setReleased] = useState<number | null>(null);
  const [spent, setSpent] = useState<number | null>(null);
  const [other, setOther] = useState<number | null>(null);
  const [otherName, setOtherName] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [submittedFor, setSubmittedFor] = useState<string | null>(null);
  if (projects.length === 0) return <Banner status="info" title="No projects to report on yet" description="Financial reporting opens once your organization is a party to a formalized partnership." />;
  const rupees = (n: number | null) => (n !== null && n > 0 ? Math.round(n * 1e5) : '');
  return (
    <Card>
      <VStack gap={4}>
        <Heading level={2}>Submit a financial report</Heading>
        <Banner
          status="info"
          title="The portal records figures — it never handles money"
          description="Enter cumulative amounts to the end of the period, in ₹ lakh. Each category stays separate. Verified expenditure is recorded only by the district after checking evidence."
        />
        {formError ? <Banner status="error" title={formError} /> : null}
        <Grid columns={{minWidth: 220, repeat: 'fill'}} gap={3}>
          <Selector label="Project" options={projects.map((p) => ({value: p.id, label: p.title, description: p.referenceNumber}))} value={projectId} onChange={(v) => v && setProjectId(v)} isRequired />
          <DateInput label="Period start" value={periodStart} onChange={setPeriodStart} max={today()} isRequired />
          <DateInput label="Period end" value={periodEnd} onChange={setPeriodEnd} max={today()} isRequired />
        </Grid>
        <Grid columns={{minWidth: 220, repeat: 'fill'}} gap={3}>
          {canStateCommitment ? <NumberInput label="CSR commitment (₹ lakh)" description="As per signed agreement." value={commit} onChange={(n) => setCommit(Number.isFinite(n) ? n : null)} min={0} step={0.5} hasClear isOptional /> : null}
          <NumberInput label="Funds released / received (₹ lakh)" description="As reported; cumulative." value={released} onChange={(n) => setReleased(Number.isFinite(n) ? n : null)} min={0} step={0.5} hasClear isOptional />
          <NumberInput label="Expenditure incurred (₹ lakh)" description="Cumulative, as per books." value={spent} onChange={(n) => setSpent(Number.isFinite(n) ? n : null)} min={0} step={0.5} hasClear isOptional />
          <NumberInput label="Other scheme funding (₹ lakh)" description="Convergence funds, kept separate from CSR." value={other} onChange={(n) => setOther(Number.isFinite(n) ? n : null)} min={0} step={0.5} hasClear isOptional />
          {other ? <TextInput label="Scheme name" value={otherName} onChange={setOtherName} isRequired status={errStatus(errors, 'otherSchemeName')} /> : null}
        </Grid>
        {released !== null && spent !== null && spent > released ? (
          <Banner status="warning" title="Expenditure exceeds funds received" description="This is allowed if bridged from other sources, but explain it in the supporting statement you upload." />
        ) : null}
        <HStack hAlign="end">
          <Button
            label="Submit financial report"
            variant="primary"
            isLoading={isSaving}
            onClick={async () => {
              setIsSaving(true);
              setFormError(null);
              const res = await submitFinancialAction({
                projectId,
                periodStart,
                periodEnd,
                csrCommitment: rupees(commit),
                fundsReleased: rupees(released),
                expenditureReported: rupees(spent),
                otherSchemeFunding: rupees(other),
                otherSchemeName: otherName,
              });
              setIsSaving(false);
              if (!res.ok) {
                setErrors(res.fieldErrors ?? {});
                return setFormError(res.error);
              }
              setErrors({});
              setSubmittedFor(projectId);
              showToast({body: res.message ?? 'Submitted'});
              router.refresh();
            }}
          />
        </HStack>
        {submittedFor ? (
          <VStack gap={2}>
            <Banner status="success" title="Report submitted" description="Upload the supporting statement (utilisation certificate or statement of expenditure)." />
            <DocumentUploader projectId={submittedFor} allowedTypes={['FINANCIAL_STATEMENT']} defaultType="FINANCIAL_STATEMENT" allowPublic={false} />
          </VStack>
        ) : null}
      </VStack>
    </Card>
  );
}
