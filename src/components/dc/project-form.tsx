'use client';

import {useEffect, useRef, useState, type FormEvent, type ReactNode} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {RiArrowDownSLine, RiSaveLine} from '@remixicon/react';
import {Button, ButtonLink} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {Select, SelectItem} from '@/components/base/select/select';
import {Textarea} from '@/components/base/textarea/textarea';
import {useActionRunner} from '@/components/monitoring/use-action-runner';
import {ProjectCoverEditor} from '@/components/projects/project-cover-editor';
import {AlertBanner, SurfaceCard} from '@/components/ui/common';
import {SECTOR_META, formatINR, todayIST} from '@/lib/format';
import {createDirectProjectAction, updateDirectProjectAction} from '@/server/actions/direct-projects';
import type {Sector} from '@/server/db/schema';
import type {MasterRegisterBucket} from '@/server/sanction-stage';
import type {DirectProjectOptions, DirectProjectRecord} from '@/server/services/direct-projects';
import {cx} from '@/utils/cx';

const HOME = '/dc/projects';
const NONE = '__none__';
const FIRST_CSR_YEAR = 2014;
/** Fields kept under “More details”. */
const MORE_FIELDS: Array<keyof Values> = ['panchayat', 'village', 'expenditureVerified', 'coverImageUrl'];
const WORK_STATUS: Array<{id: MasterRegisterBucket; label: string}> = [
  {id: 'COMPLETED', label: 'Completed'},
  {id: 'IN_PROGRESS', label: 'In progress'},
  {id: 'DELAYED', label: 'Delayed'},
  {id: 'SANCTIONED_NOT_STARTED', label: 'Sanctioned, not started'},
];

/** Financial years from the start of the CSR law to the current one, newest first. */
function financialYears(saved: string | undefined): string[] {
  const [year, month] = todayIST().split('-').map(Number);
  const latest = month >= 4 ? year : year - 1;
  const years = Array.from({length: latest - FIRST_CSR_YEAR + 1}, (_, i) => `${latest - i}-${String((latest - i + 1) % 100).padStart(2, '0')}`);
  return saved && !years.includes(saved) ? [saved, ...years] : years;
}

/** A blank field must fail the check on the server instead of counting as zero. */
const toNumber = (text: string): number => (text.trim() === '' ? Number.NaN : Number(text));

function initialValues(options: DirectProjectOptions, project?: DirectProjectRecord) {
  return {
    title: project?.title ?? '',
    financialYear: project?.financialYear || financialYears(undefined)[0],
    sector: project?.sector ?? ('EDUCATION' as Sector),
    blockId: project?.blockId ?? options.blocks[0]?.id ?? '',
    departmentId: project?.departmentId ?? options.departments[0]?.id ?? '',
    sanctionedAmount: project ? String(project.sanctionedAmount) : '',
    releasedAmount: project ? String(project.releasedAmount) : '',
    releasedDate: project?.releasedDate ?? '',
    targetBeneficiaries: project?.targetBeneficiaries?.toString() ?? '',
    progressBucket: project?.progressBucket ?? ('COMPLETED' as MasterRegisterBucket),
    physicalPercent: project ? String(project.physicalPercent) : '100',
    sanctionLetterNo: project?.sanctionLetterNo ?? '',
    sanctionLetterDate: project?.sanctionLetterDate ?? '',
    needStatement: project?.needStatement ?? '',
    panchayat: project?.panchayat ?? '',
    village: project?.village ?? '',
    corporateId: options.corporates.find((c) => c.id === project?.organizationId)?.id ?? NONE,
    agencyId: options.agencies.find((a) => a.id === project?.agencyId)?.id ?? NONE,
    expenditureVerified: project ? String(project.expenditureVerified) : '',
    coverImageUrl: project?.coverImageUrl ?? '',
  };
}
type Values = ReturnType<typeof initialValues>;

const toInput = (v: Values, documentId: string | null) => ({
  ...v,
  sanctionedAmount: toNumber(v.sanctionedAmount),
  releasedAmount: toNumber(v.releasedAmount),
  expenditureVerified: Number(v.expenditureVerified || 0),
  targetBeneficiaries: v.targetBeneficiaries.trim() === '' ? null : Number(v.targetBeneficiaries),
  physicalPercent: Number(v.physicalPercent || 0),
  corporateId: v.corporateId === NONE ? null : v.corporateId,
  agencyId: v.agencyId === NONE ? null : v.agencyId,
  documentId,
});

/** What this save does to the fund, or why the fund does not cover it. Only a change in released money moves the fund. */
function fundNote(released: string, fundLeft: number | null, project?: DirectProjectRecord): {text: string; isShort: boolean} {
  const deducted = project?.deducted ?? 0;
  const moved = Math.max(0, deducted + (Number(released) || 0) - (project?.releasedAmount ?? 0)) - deducted;
  if (project && moved === 0) return {text: 'The CSR fund does not change.', isShort: false};
  if (fundLeft === null) return {text: 'Add the bank account under Funds first.', isShort: moved > 0};
  if (moved > 0 && project?.hasSanction) return {text: 'Money for this project is sanctioned under Funds. Record the release there.', isShort: true};
  // Bank tax can push the free money below zero. A project that takes nothing is still fine then.
  if (moved > 0 && moved > fundLeft) return {text: `Only ${formatINR(Math.max(0, fundLeft))} is left in the CSR fund.`, isShort: true};
  const left = `${formatINR(fundLeft - moved)} left after this.`;
  return {text: moved < 0 ? `${formatINR(-moved)} goes back to the CSR fund. ${left}` : `Deducted from the CSR fund. ${left}`, isShort: false};
}

async function uploadDocument(file: File, title: string): Promise<string> {
  const body = new FormData();
  body.set('documentType', 'APPROVAL_ORDER');
  body.set('classification', 'INTERNAL');
  body.set('title', title || file.name);
  body.set('file', file);
  const res = await fetch('/api/documents', {method: 'POST', body});
  const json = (await res.json()) as {ok: boolean; data?: {id: string}; error?: string};
  if (!res.ok || !json.ok || !json.data?.id) throw new Error(json.error ?? 'The document could not be uploaded.');
  return json.data.id;
}

function Choice({label, value, options, onChange, isRequired}: {label: string; value: string; options: Array<{id: string; name: string}>; onChange: (id: string) => void; isRequired?: boolean}) {
  return (
    <Select label={label} selectedKey={value} onSelectionChange={(key) => key !== null && onChange(String(key))} isRequired={isRequired}>
      {options.map((o) => (
        <SelectItem key={o.id} id={o.id}>
          {o.name}
        </SelectItem>
      ))}
    </Select>
  );
}

const Row = ({children, className}: {children: ReactNode; className?: string}) => <div className={cx('grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2', className)}>{children}</div>;

/** One form for adding and correcting a project. The few fields that matter come first; the rest are optional. */
export function ProjectForm({options, fundLeft, project}: {options: DirectProjectOptions; fundLeft: number | null; project?: DirectProjectRecord}) {
  const router = useRouter();
  const {run, isPending, error, fieldErrors, fieldError, setError} = useActionRunner();
  const formRef = useRef<HTMLFormElement>(null);
  const uploaded = useRef<{file: File; id: string} | null>(null);
  const [values, setValues] = useState(() => initialValues(options, project));
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const [formKey, setFormKey] = useState(0);

  const set = <K extends keyof Values>(key: K) => (value: Values[K]) => setValues((v) => ({...v, [key]: value}));
  const text = (key: keyof Values) => ({value: values[key], onChange: set(key) as (value: string) => void, isInvalid: Boolean(fieldError(key)), errorMessage: fieldError(key)});
  const hasOwnMoney = project?.hasOwnMoney ?? true;
  const hasOwnProgress = project?.hasOwnProgress ?? true;
  // Money released before this form existed, or under Funds, has no debit here that could carry the date.
  const hasOwnRelease = !project || project.releasedAmount === 0 || project.deducted > 0;
  const isUnderway = values.progressBucket === 'IN_PROGRESS' || values.progressBucket === 'DELAYED';
  const note = fundNote(values.releasedAmount, fundLeft, project);
  const isBusy = isPending || isUploading;
  // An error inside the closed section would be invisible, so it opens itself.
  const isMoreShown = isMoreOpen || MORE_FIELDS.some((key) => fieldError(key));

  useEffect(() => {
    if (Object.keys(fieldErrors).length === 0) return;
    formRef.current?.querySelector<HTMLElement>('[data-invalid="true"] input, [data-invalid="true"] textarea')?.focus();
  }, [fieldErrors]);

  const changeStatus = (id: string) => {
    const progressBucket = id as MasterRegisterBucket;
    const physicalPercent = progressBucket === 'COMPLETED' ? '100' : progressBucket === 'SANCTIONED_NOT_STARTED' ? '0' : values.physicalPercent === '100' ? '' : values.physicalPercent;
    setValues((v) => ({...v, progressBucket, physicalPercent}));
  };

  /** A retry after a failed save uses the copy that is already uploaded. */
  const documentId = async (): Promise<string | null> => {
    if (!file) return null;
    if (uploaded.current?.file !== file) uploaded.current = {file, id: await uploadDocument(file, `${values.sanctionLetterNo || values.title} (${values.financialYear})`)};
    return uploaded.current.id;
  };

  const save = async (isAddingAnother: boolean) => {
    let attached: string | null;
    setIsUploading(true);
    try {
      attached = await documentId();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'The document could not be uploaded.');
      return;
    } finally {
      setIsUploading(false);
    }
    const input = toInput(values, attached);
    const res = project
      ? // Money kept in several partner records is not shown here, and the server leaves it alone.
        await run(() => updateDirectProjectAction({...input, releasedAmount: hasOwnMoney ? input.releasedAmount : 0, id: project.id, version: project.version}))
      : await run(() => createDirectProjectAction(input));
    if (!res.ok) return;
    if (!isAddingAnother) {
      router.push(HOME);
      return;
    }
    // Projects are often entered in batches, so the shared answers stay.
    const {financialYear, sector, blockId, departmentId, progressBucket, physicalPercent} = values;
    setValues({...initialValues(options), financialYear, sector, blockId, departmentId, progressBucket, physicalPercent});
    setFile(null);
    uploaded.current = null;
    setFormKey((key) => key + 1);
    window.requestAnimationFrame(() => formRef.current?.querySelector('input')?.focus());
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!isBusy) void save(false);
  };

  return (
    <form ref={formRef} key={formKey} noValidate onSubmit={submit} className="flex min-w-0 flex-col gap-5">
      {error ? <AlertBanner tone="danger" title={error} /> : null}
      <SurfaceCard>
        <div className="flex min-w-0 flex-col gap-4">
          <Input label="Project name" {...text('title')} placeholder="Digital classrooms at Patratu High School" maxLength={240} isRequired autoFocus={!project} />
          <Row className="lg:grid-cols-4">
            <Choice label="Financial year" value={values.financialYear} options={financialYears(project?.financialYear).map((y) => ({id: y, name: y}))} onChange={set('financialYear')} isRequired />
            <Choice label="Sector" value={values.sector} options={Object.entries(SECTOR_META).map(([id, meta]) => ({id, name: meta.label}))} onChange={(id) => set('sector')(id as Sector)} isRequired />
            <Choice label="Block" value={values.blockId} options={options.blocks} onChange={set('blockId')} isRequired />
            <Choice label="Department" value={values.departmentId} options={options.departments} onChange={set('departmentId')} isRequired />
          </Row>
          <Row>
            <Choice label="CSR company" value={values.corporateId} options={[{id: NONE, name: 'Not linked'}, ...options.corporates]} onChange={set('corporateId')} />
            <Choice label="Implementing agency" value={values.agencyId} options={[{id: NONE, name: 'Department'}, ...options.agencies]} onChange={set('agencyId')} />
          </Row>
          {hasOwnMoney ? (
            <Row className={hasOwnRelease ? 'lg:grid-cols-3' : undefined}>
              <Input label="Sanctioned amount (₹)" type="number" inputMode="decimal" {...text('sanctionedAmount')} isRequired />
              <Input
                label="Funds released (₹)"
                type="number"
                inputMode="decimal"
                {...text('releasedAmount')}
                isInvalid={Boolean(fieldError('releasedAmount')) || note.isShort}
                errorMessage={fieldError('releasedAmount') ?? note.text}
                hint={note.text}
                isRequired
              />
              {hasOwnRelease ? <Input label="Funds released date" type="date" {...text('releasedDate')} hint="Left blank, the sanction date is used." /> : null}
            </Row>
          ) : (
            <>
              <Input label="Sanctioned amount (₹)" type="number" inputMode="decimal" {...text('sanctionedAmount')} isRequired />
              <p className="text-body-2-regular text-text-secondary">
                Several money records exist.{' '}
                <Link href={`/admin/projects/${project?.id}?tab=financials`} className="text-portal-active underline">
                  Change released money there
                </Link>
                .
              </p>
            </>
          )}
          <Row className={isUnderway && hasOwnProgress ? 'lg:grid-cols-3' : undefined}>
            <Input label="No. of beneficiaries" type="number" inputMode="numeric" {...text('targetBeneficiaries')} />
            <Choice label="Work status" value={values.progressBucket} options={WORK_STATUS.map((s) => ({id: s.id, name: s.label}))} onChange={changeStatus} isRequired />
            {isUnderway && hasOwnProgress ? <Input label="Work done (%)" type="number" inputMode="numeric" {...text('physicalPercent')} /> : null}
          </Row>
          <Row>
            <Input label="Sanction order no." {...text('sanctionLetterNo')} maxLength={120} isRequired />
            <Input label="Sanction date" type="date" {...text('sanctionLetterDate')} isRequired />
          </Row>
          <Textarea label="Work details" value={values.needStatement} onChange={set('needStatement')} rows={3} maxLength={2000} isInvalid={Boolean(fieldError('needStatement'))} hint={fieldError('needStatement')} isRequired />
        </div>
      </SurfaceCard>

      <SurfaceCard>
        <button
          type="button"
          aria-expanded={isMoreShown}
          onClick={() => setIsMoreOpen(!isMoreShown)}
          className="flex w-full cursor-pointer items-center justify-between gap-3 text-start text-body-semibold text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
        >
          <span>
            More details <span className="text-body-2-regular text-text-tertiary">(optional)</span>
          </span>
          <RiArrowDownSLine className={cx('size-5 shrink-0 text-text-secondary transition-transform duration-150', isMoreShown && 'rotate-180')} aria-hidden="true" />
        </button>
        <div hidden={!isMoreShown} className="mt-4">
          <div className="flex min-w-0 flex-col gap-4">
            <Row>
              <Input label="Panchayat" {...text('panchayat')} maxLength={120} />
              <Input label="Village" {...text('village')} maxLength={120} />
              {hasOwnMoney ? <Input label="Verified expenditure (₹)" type="number" inputMode="decimal" {...text('expenditureVerified')} /> : null}
            </Row>
            <div className="flex min-w-0 flex-col gap-1">
              <label htmlFor="project-document" className="text-body-medium text-text-primary">
                Sanction order or completion document
              </label>
              <input
                id="project-document"
                type="file"
                accept=".pdf,image/*"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="block w-full min-w-0 border border-border-button-default bg-background-secondary-default px-3 py-2 text-body-2-regular text-text-primary file:me-3 file:border-0 file:bg-background-primary-default file:px-3 file:py-1 file:text-caption-1-semibold file:text-text-primary"
              />
            </div>
            <div className="flex min-w-0 flex-col gap-2">
              <p className="text-body-medium text-text-primary">Photo</p>
              <ProjectCoverEditor value={values.coverImageUrl} onChange={(url) => set('coverImageUrl')(url ?? '')} />
              {fieldError('coverImageUrl') ? (
                <p role="alert" className="text-body-2-regular text-text-error-primary">
                  {fieldError('coverImageUrl')}
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </SurfaceCard>

      <div className="flex flex-wrap items-center gap-2">
        <Button type="submit" variant="primary" leadingIcon={RiSaveLine} isLoading={isBusy} disabled={isBusy}>
          Save project
        </Button>
        {project ? null : (
          <Button variant="secondary" disabled={isBusy} onClick={() => void save(true)}>
            Save and add another
          </Button>
        )}
        <ButtonLink href={HOME} variant="ghost">
          Cancel
        </ButtonLink>
      </div>
    </form>
  );
}
