'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {NumberField} from '@/components/base/number-field/number-field';
import {Textarea} from '@/components/base/textarea/textarea';
import {toast} from '@/components/base/toast/toast';
import {AlertBanner, SurfaceCard} from '@/components/ui/common';
import {MultiSelect} from '@/components/ui/multi-select';
import {updateOrganizationProfileAction} from '@/server/actions/partner';

export interface ProfileValues {
  legalName: string;
  displayName: string;
  cin: string;
  crn: string;
  registrationReference: string;
  pan: string;
  registeredAddress: string;
  website: string;
  csrContactName: string;
  csrContactEmail: string;
  csrContactPhone: string;
  sectorsOfInterest: string[];
  blockPreferences: string[];
  annualCsrProgramme: string;
  experienceSummary: string;
  pastProjects: string;
  yearEstablished: number | null;
}

/** Organization profile editor. Legal identifiers of a verified organization trigger re-verification. */
export function ProfileForm({
  kind,
  initial,
  sectorOptions,
  blockOptions,
  isVerified,
}: {
  kind: 'CORPORATE' | 'IMPLEMENTING_AGENCY';
  initial: ProfileValues;
  sectorOptions: Array<{value: string; label: string}>;
  blockOptions: string[];
  isVerified: boolean;
}) {
  const router = useRouter();
  const [v, setV] = useState<ProfileValues>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const set = <K extends keyof ProfileValues>(k: K) => (val: ProfileValues[K]) => setV((p) => ({...p, [k]: val}));
  const err = (k: string) => errors[k] || undefined;
  const legalChanged = (['legalName', 'cin', 'crn', 'registrationReference', 'pan'] as const).some((k) => (v[k] ?? '') !== (initial[k] ?? ''));
  const isCorporate = kind === 'CORPORATE';

  const save = async () => {
    setIsSaving(true);
    setFormError(null);
    const res = await updateOrganizationProfileAction({...v, yearEstablished: v.yearEstablished ?? ''});
    setIsSaving(false);
    if (!res.ok) {
      setErrors(res.fieldErrors ?? {});
      setFormError(res.error);
      return;
    }
    setErrors({});
    toast.success(
      res.data.resetVerification
        ? 'Profile saved. Verification reset to pending because legal identifiers changed.'
        : 'Profile saved.',
    );
    router.refresh();
  };

  return (
    <div className="flex flex-col gap-4">
      {formError ? <AlertBanner tone="danger" title={formError} /> : null}
      {isVerified && legalChanged ? (
        <AlertBanner
          tone="warning"
          title="Saving will reset your verification"
          description="You changed a legal identifier. The District CSR Cell must verify your organization again before you can express new interest."
        />
      ) : null}

      <SurfaceCard title="Legal identity">
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Input
              label="Legal name"
              value={v.legalName}
              onChange={set('legalName')}
              isRequired
              isInvalid={Boolean(err('legalName'))}
              errorMessage={err('legalName')}
            />
            <Input label="Display name" hint="Shown on public partner pages if approved." value={v.displayName} onChange={set('displayName')} />
            {isCorporate ? (
              <Input
                label="CIN"
                hint="Corporate Identification Number (MCA)."
                value={v.cin}
                onChange={set('cin')}
                isInvalid={Boolean(err('cin'))}
                errorMessage={err('cin')}
              />
            ) : (
              <Input
                label="CSR-1 registration number (CRN)"
                hint="Required to implement CSR projects under the CSR Rules."
                value={v.crn}
                onChange={set('crn')}
                isInvalid={Boolean(err('crn'))}
                errorMessage={err('crn')}
              />
            )}
            <Input
              label={isCorporate ? 'Other registration reference' : 'Society / trust / Section 8 registration'}
              value={v.registrationReference}
              onChange={set('registrationReference')}
            />
            <Input label="PAN" value={v.pan} onChange={set('pan')} isInvalid={Boolean(err('pan'))} errorMessage={err('pan')} />
            {!isCorporate ? (
              <NumberField
                label="Year established"
                value={v.yearEstablished ?? NaN}
                formatOptions={{useGrouping: false}}
                onChange={(n) => set('yearEstablished')(Number.isFinite(n) ? Math.round(n) : null)}
                isInvalid={Boolean(err('yearEstablished'))}
                hint={err('yearEstablished')}
              />
            ) : null}
          </div>
          <Textarea
            label="Registered address"
            hint="Restricted: visible to the district team only."
            value={v.registeredAddress}
            onChange={set('registeredAddress')}
            rows={2}
          />
        </div>
      </SurfaceCard>

      <SurfaceCard title={isCorporate ? 'CSR contact' : 'Contact'}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Input label="Contact person" value={v.csrContactName} onChange={set('csrContactName')} />
          <Input
            label="Contact email"
            type="email"
            value={v.csrContactEmail}
            onChange={set('csrContactEmail')}
            isInvalid={Boolean(err('csrContactEmail'))}
            errorMessage={err('csrContactEmail')}
          />
          <Input label="Contact phone" type="tel" value={v.csrContactPhone} onChange={set('csrContactPhone')} />
          <Input label="Website" type="url" value={v.website} onChange={set('website')} isInvalid={Boolean(err('website'))} errorMessage={err('website')} />
        </div>
      </SurfaceCard>

      <SurfaceCard title={isCorporate ? 'CSR preferences' : 'Focus areas'} subtitle="We suggest projects from these. Not shown to the public.">
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <MultiSelect
              label="Sectors of interest"
              options={sectorOptions}
              value={v.sectorsOfInterest}
              onChange={set('sectorsOfInterest')}
              hasSearch
            />
            <MultiSelect
              label="Preferred blocks"
              options={blockOptions.map((b) => ({value: b, label: b}))}
              value={v.blockPreferences}
              onChange={set('blockPreferences')}
            />
          </div>
          {isCorporate ? (
            <Textarea
              label="Annual CSR programme (optional)"
              hint="Voluntary summary of focus areas or plans. Not treated as a commitment."
              value={v.annualCsrProgramme}
              onChange={set('annualCsrProgramme')}
              rows={3}
            />
          ) : (
            <>
              <Textarea label="Experience summary" value={v.experienceSummary} onChange={set('experienceSummary')} rows={3} />
              <Textarea
                label="Past projects"
                hint="Project, location, year, funder, outcome — one per line."
                value={v.pastProjects}
                onChange={set('pastProjects')}
                rows={5}
              />
            </>
          )}
        </div>
      </SurfaceCard>

      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={() => setV(initial)}>
          Reset changes
        </Button>
        <Button variant="primary" isLoading={isSaving} onClick={() => void save()}>
          Save profile
        </Button>
      </div>
    </div>
  );
}
