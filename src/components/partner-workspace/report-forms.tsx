'use client';

import {useMemo, useState} from 'react';
import {useRouter} from 'next/navigation';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {NumberField} from '@/components/base/number-field/number-field';
import {Select, SelectItem} from '@/components/base/select/select';
import {Slider} from '@/components/base/slider/slider';
import {Textarea} from '@/components/base/textarea/textarea';
import {toast} from '@/components/base/toast/toast';
import {DocumentUploader} from '@/components/documents/document-uploader';
import {AlertBanner, SurfaceCard} from '@/components/ui/common';
import {submitFinancialAction, submitImpactAction, submitProgressAction} from '@/server/actions/reporting';
import {todayIST} from '@/lib/format';

export interface ReportProject {
  id: string;
  title: string;
  referenceNumber: string;
  milestones: Array<{id: string; title: string; progressPercent: number; status: string}>;
}

const today = () => todayIST();
const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
const NO_MILESTONE = '__none__';

/** Progress update with optional resubmission of a returned report, followed by an evidence upload step. */
export function ProgressForm({
  projects,
  replaces,
}: {
  projects: ReportProject[];
  replaces?: {
    id: string;
    projectId: string;
    milestoneId: string | null;
    narrative: string;
    periodStart: string;
    periodEnd: string;
    reviewComment: string | null;
  } | null;
}) {
  const router = useRouter();
  const [projectId, setProjectId] = useState<string>(replaces?.projectId ?? projects[0]?.id ?? '');
  const project = useMemo(() => projects.find((p) => p.id === projectId), [projects, projectId]);
  const [milestoneId, setMilestoneId] = useState<string | null>(replaces?.milestoneId ?? null);
  const [periodStart, setPeriodStart] = useState(replaces?.periodStart ?? daysAgo(30));
  const [periodEnd, setPeriodEnd] = useState(replaces?.periodEnd ?? today());
  const [narrative, setNarrative] = useState(replaces?.narrative ?? '');
  const [value, setValue] = useState<number | null>(null);
  const [unit, setUnit] = useState('');
  const [pct, setPct] = useState<number>(project?.milestones.find((m) => m.id === milestoneId)?.progressPercent ?? 0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [submittedFor, setSubmittedFor] = useState<string | null>(null);

  if (projects.length === 0) {
    return (
      <AlertBanner
        tone="info"
        title="No projects to report on yet"
        description="Progress reporting opens once your organization is a party to a formalized partnership."
      />
    );
  }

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
    toast.success(res.message ?? 'Submitted');
    router.refresh();
  };

  return (
    <SurfaceCard title={replaces ? 'Correct a returned report' : 'Submit a progress update'}>
      <div className="flex flex-col gap-4">
        {replaces?.reviewComment ? <AlertBanner tone="warning" title="Reviewer’s comment" description={replaces.reviewComment} /> : null}
        {formError ? <AlertBanner tone="danger" title={formError} /> : null}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Select
            label="Project"
            selectedKey={projectId}
            onSelectionChange={(k) => {
              if (!k) return;
              setProjectId(String(k));
              setMilestoneId(null);
            }}
            isRequired
          >
            {projects.map((p) => (
              <SelectItem key={p.id} id={p.id}>
                {`${p.title} (${p.referenceNumber})`}
              </SelectItem>
            ))}
          </Select>

          <Select
            label="Milestone"
            selectedKey={milestoneId ?? NO_MILESTONE}
            onSelectionChange={(k) => {
              const v = k && String(k) !== NO_MILESTONE ? String(k) : null;
              setMilestoneId(v);
              setPct(project?.milestones.find((m) => m.id === v)?.progressPercent ?? 0);
            }}
          >
            <SelectItem id={NO_MILESTONE}>General project update</SelectItem>
            {(project?.milestones ?? []).map((m) => (
              <SelectItem key={m.id} id={m.id}>
                {`${m.title} (${m.progressPercent}% · ${m.status.replace('_', ' ').toLowerCase()})`}
              </SelectItem>
            ))}
          </Select>

          <Input
            label="Period start"
            type="date"
            value={periodStart}
            onChange={setPeriodStart}
            isRequired
            isInvalid={Boolean(errors.periodStart)}
            errorMessage={errors.periodStart}
          />
          <Input
            label="Period end"
            type="date"
            value={periodEnd}
            onChange={setPeriodEnd}
            isRequired
            isInvalid={Boolean(errors.periodEnd)}
            errorMessage={errors.periodEnd}
          />
        </div>

        <Textarea
          label="What was achieved in this period?"
          hint={errors.narrative ?? 'Activities completed, deviations from plan, risks, and support needed from the department or district.'}
          value={narrative}
          onChange={setNarrative}
          rows={5}
          maxLength={5000}
          isRequired
          isInvalid={Boolean(errors.narrative)}
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <NumberField
            label="Physical progress value"
            hint="Only with a defined unit."
            value={value ?? NaN}
            onChange={(n) => setValue(Number.isFinite(n) ? n : null)}
            minValue={0}
          />
          <Input label="Unit" placeholder="e.g. schools installed, % of works" value={unit} onChange={setUnit} />
          {milestoneId ? (
            <Slider
              label="Milestone completion"
              value={pct}
              onChange={(n) => typeof n === 'number' && setPct(n)}
              minValue={0}
              maxValue={100}
              step={5}
            />
          ) : null}
        </div>

        <div className="flex justify-end">
          <Button variant="primary" isLoading={isSaving} onClick={() => void submit()}>
            {replaces ? 'Submit correction' : 'Submit update'}
          </Button>
        </div>

        {submittedFor ? (
          <div className="flex flex-col gap-3 pt-2">
            <AlertBanner
              tone="success"
              title="Update submitted for district review"
              description="Now attach photographs or evidence documents for this project. Uploaded files are private to the district, department and project partners."
            />
            <DocumentUploader projectId={submittedFor} allowedTypes={['PROGRESS_EVIDENCE', 'PHOTOGRAPH']} defaultType="PROGRESS_EVIDENCE" allowPublic={false} />
          </div>
        ) : null}
      </div>
    </SurfaceCard>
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
  const [indicatorId, setIndicatorId] = useState<string>(indicators[0]?.id ?? '');
  const ind = indicators.find((i) => i.id === indicatorId);
  const [periodStart, setPeriodStart] = useState(daysAgo(90));
  const [periodEnd, setPeriodEnd] = useState(today());
  const [value, setValue] = useState<number | null>(null);
  const [method, setMethod] = useState('');
  const [evidence, setEvidence] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  if (indicators.length === 0) {
    return (
      <AlertBanner
        tone="info"
        title="No impact indicators defined yet"
        description="The district team defines indicators (with baseline, target and method) for each partnered project."
      />
    );
  }

  return (
    <SurfaceCard title="Report an impact observation">
      <div className="flex flex-col gap-4">
        {formError ? <AlertBanner tone="danger" title={formError} /> : null}
        <Select
          label="Indicator"
          selectedKey={indicatorId}
          onSelectionChange={(k) => k && setIndicatorId(String(k))}
          isRequired
        >
          {indicators.map((i) => (
            <SelectItem key={i.id} id={i.id}>
              {`${i.name} (${i.projectTitle} · ${i.unit})`}
            </SelectItem>
          ))}
        </Select>
        {ind ? (
          <p className="text-body-2-regular text-text-secondary">
            Definition: {ind.definition}. Agreed method: {ind.methodology}
          </p>
        ) : null}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Input label="Period start" type="date" value={periodStart} onChange={setPeriodStart} isRequired />
          <Input label="Period end" type="date" value={periodEnd} onChange={setPeriodEnd} isRequired />
          <NumberField
            label={`Actual value${ind ? ` (${ind.unit})` : ''}`}
            value={value ?? NaN}
            onChange={(n) => setValue(Number.isFinite(n) ? n : null)}
            minValue={0}
            isRequired
            isInvalid={Boolean(errors.actualValue)}
            hint={errors.actualValue}
          />
        </div>
        <Input
          label="How was this measured?"
          placeholder="e.g. attendance register count, verified on sample basis"
          value={method}
          onChange={setMethod}
          isRequired
          isInvalid={Boolean(errors.measurementMethod)}
          errorMessage={errors.measurementMethod}
        />
        <Input
          label="Evidence source"
          placeholder="e.g. Quarterly report Q2, register photos uploaded"
          value={evidence}
          onChange={setEvidence}
        />
        <p className="text-caption-1-regular text-text-secondary">
          Report what was measured. Do not attribute outcomes to the project without an evaluation; the district reviews every observation before it appears in analytics.
        </p>
        <div className="flex justify-end">
          <Button
            variant="primary"
            isLoading={isSaving}
            onClick={async () => {
              setIsSaving(true);
              setFormError(null);
              const res = await submitImpactAction({
                indicatorId,
                periodStart,
                periodEnd,
                actualValue: value ?? '',
                measurementMethod: method,
                evidenceSource: evidence,
              });
              setIsSaving(false);
              if (!res.ok) {
                setErrors(res.fieldErrors ?? {});
                return setFormError(res.error);
              }
              setErrors({});
              setValue(null);
              toast.success(res.message ?? 'Submitted');
              router.refresh();
            }}
          >
            Submit observation
          </Button>
        </div>
      </div>
    </SurfaceCard>
  );
}

export function FinancialForm({
  projects,
  canStateCommitment,
}: {
  projects: Array<{id: string; title: string; referenceNumber: string}>;
  canStateCommitment: boolean;
}) {
  const router = useRouter();
  const [projectId, setProjectId] = useState<string>(projects[0]?.id ?? '');
  const [periodStart, setPeriodStart] = useState(daysAgo(90));
  const [periodEnd, setPeriodEnd] = useState(today());
  const [commit, setCommit] = useState<number | null>(null);
  const [released, setReleased] = useState<number | null>(null);
  const [spent, setSpent] = useState<number | null>(null);
  const [other, setOther] = useState<number | null>(null);
  const [otherName, setOtherName] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [submittedFor, setSubmittedFor] = useState<string | null>(null);

  if (projects.length === 0) {
    return (
      <AlertBanner
        tone="info"
        title="No projects to report on yet"
        description="Financial reporting opens once your organization is a party to a formalized partnership."
      />
    );
  }
  const rupees = (n: number | null) => (n !== null && n > 0 ? Math.round(n * 1e5) : '');

  return (
    <SurfaceCard title="Submit a financial report">
      <div className="flex flex-col gap-4">
        <AlertBanner
          tone="info"
          title="The portal records figures — it never handles money"
          description="Enter cumulative amounts to the end of the period, in ₹ lakh. Each category stays separate. Verified expenditure is recorded only by the district after checking evidence."
        />
        {formError ? <AlertBanner tone="danger" title={formError} /> : null}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Select label="Project" selectedKey={projectId} onSelectionChange={(k) => k && setProjectId(String(k))} isRequired>
            {projects.map((p) => (
              <SelectItem key={p.id} id={p.id}>
                {`${p.title} (${p.referenceNumber})`}
              </SelectItem>
            ))}
          </Select>
          <Input label="Period start" type="date" value={periodStart} onChange={setPeriodStart} isRequired />
          <Input label="Period end" type="date" value={periodEnd} onChange={setPeriodEnd} isRequired />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {canStateCommitment ? (
            <NumberField
              label="CSR commitment (₹ lakh)"
              hint="As per signed agreement."
              value={commit ?? NaN}
              onChange={(n) => setCommit(Number.isFinite(n) ? n : null)}
              minValue={0}
              step={0.5}
            />
          ) : null}
          <NumberField
            label="Funds released / received (₹ lakh)"
            hint="As reported; cumulative."
            value={released ?? NaN}
            onChange={(n) => setReleased(Number.isFinite(n) ? n : null)}
            minValue={0}
            step={0.5}
          />
          <NumberField
            label="Expenditure incurred (₹ lakh)"
            hint="Cumulative, as per books."
            value={spent ?? NaN}
            onChange={(n) => setSpent(Number.isFinite(n) ? n : null)}
            minValue={0}
            step={0.5}
          />
          <NumberField
            label="Other scheme funding (₹ lakh)"
            hint="Convergence funds, kept separate from CSR."
            value={other ?? NaN}
            onChange={(n) => setOther(Number.isFinite(n) ? n : null)}
            minValue={0}
            step={0.5}
          />
        </div>
        {other ? (
          <div className="max-w-sm">
            <Input
              label="Scheme name"
              value={otherName}
              onChange={setOtherName}
              isRequired
              isInvalid={Boolean(errors.otherSchemeName)}
              errorMessage={errors.otherSchemeName}
            />
          </div>
        ) : null}
        {released !== null && spent !== null && spent > released ? (
          <AlertBanner
            tone="warning"
            title="Expenditure exceeds funds received"
            description="This is allowed if bridged from other sources, but explain it in the supporting statement you upload."
          />
        ) : null}
        <div className="flex justify-end">
          <Button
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
              toast.success(res.message ?? 'Submitted');
              router.refresh();
            }}
          >
            Submit financial report
          </Button>
        </div>
        {submittedFor ? (
          <div className="flex flex-col gap-3 pt-2">
            <AlertBanner
              tone="success"
              title="Report submitted"
              description="Upload the supporting statement (utilisation certificate or statement of expenditure)."
            />
            <DocumentUploader projectId={submittedFor} allowedTypes={['FINANCIAL_STATEMENT']} defaultType="FINANCIAL_STATEMENT" allowPublic={false} />
          </div>
        ) : null}
      </div>
    </SurfaceCard>
  );
}
