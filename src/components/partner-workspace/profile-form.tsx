'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Grid} from '@astryxdesign/core/Grid';
import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {TextInput} from '@astryxdesign/core/TextInput';
import {TextArea} from '@astryxdesign/core/TextArea';
import {NumberInput} from '@astryxdesign/core/NumberInput';
import {MultiSelector} from '@astryxdesign/core/MultiSelector';
import {Button} from '@astryxdesign/core/Button';
import {Banner} from '@astryxdesign/core/Banner';
import {useToast} from '@astryxdesign/core/Toast';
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
  const showToast = useToast();
  const [v, setV] = useState<ProfileValues>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const set = <K extends keyof ProfileValues>(k: K) => (val: ProfileValues[K]) => setV((p) => ({...p, [k]: val}));
  const err = (k: string) => (errors[k] ? {type: 'error' as const, message: errors[k]} : undefined);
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
    showToast({body: res.data.resetVerification ? 'Profile saved. Verification reset to pending because legal identifiers changed.' : 'Profile saved.'});
    router.refresh();
  };

  return (
    <VStack gap={4}>
      {formError ? <Banner status="error" title={formError} /> : null}
      {isVerified && legalChanged ? (
        <Banner
          status="warning"
          title="Saving will reset your verification"
          description="You changed a legal identifier. The District CSR Cell must verify your organization again before you can express new interest."
        />
      ) : null}
      <Card>
        <VStack gap={3}>
          <Heading level={2}>Legal identity</Heading>
          <Grid columns={{minWidth: 260, repeat: 'fill'}} gap={3}>
            <TextInput label="Legal name" value={v.legalName} onChange={set('legalName')} isRequired status={err('legalName')} />
            <TextInput label="Display name" description="Shown on public partner pages if approved." value={v.displayName} onChange={set('displayName')} isOptional />
            {isCorporate ? (
              <TextInput label="CIN" description="Corporate Identification Number (MCA)." value={v.cin} onChange={set('cin')} isOptional status={err('cin')} />
            ) : (
              <TextInput label="CSR-1 registration number (CRN)" description="Required to implement CSR projects under the CSR Rules." value={v.crn} onChange={set('crn')} isOptional status={err('crn')} />
            )}
            <TextInput label={isCorporate ? 'Other registration reference' : 'Society / trust / Section 8 registration'} value={v.registrationReference} onChange={set('registrationReference')} isOptional />
            <TextInput label="PAN" value={v.pan} onChange={set('pan')} isOptional status={err('pan')} />
            {!isCorporate ? (
              <NumberInput label="Year established" value={v.yearEstablished} onChange={(n) => set('yearEstablished')(Number.isFinite(n) ? n : null)} isIntegerOnly isOptional hasClear status={err('yearEstablished')} />
            ) : null}
          </Grid>
          <TextArea label="Registered address" description="Restricted: visible to the district team only." value={v.registeredAddress} onChange={set('registeredAddress')} rows={2} isOptional />
        </VStack>
      </Card>
      <Card>
        <VStack gap={3}>
          <Heading level={2}>{isCorporate ? 'CSR contact' : 'Contact'}</Heading>
          <Grid columns={{minWidth: 260, repeat: 'fill'}} gap={3}>
            <TextInput label="Contact person" value={v.csrContactName} onChange={set('csrContactName')} isOptional />
            <TextInput label="Contact email" type="email" value={v.csrContactEmail} onChange={set('csrContactEmail')} isOptional status={err('csrContactEmail')} />
            <TextInput label="Contact phone" type="tel" value={v.csrContactPhone} onChange={set('csrContactPhone')} isOptional />
            <TextInput label="Website" type="url" value={v.website} onChange={set('website')} isOptional status={err('website')} />
          </Grid>
        </VStack>
      </Card>
      <Card>
        <VStack gap={3}>
          <Heading level={2}>{isCorporate ? 'CSR preferences' : 'Focus areas'}</Heading>
          <Text type="supporting">These drive your match scores and recommendations. They are never shared publicly.</Text>
          <Grid columns={{minWidth: 260, repeat: 'fill'}} gap={3}>
            <MultiSelector label="Sectors of interest" options={sectorOptions} value={v.sectorsOfInterest} onChange={set('sectorsOfInterest')} triggerDisplay="badges" hasSelectAll />
            <MultiSelector label="Preferred blocks" options={blockOptions} value={v.blockPreferences} onChange={set('blockPreferences')} triggerDisplay="badges" hasSelectAll />
          </Grid>
          {isCorporate ? (
            <TextArea
              label="Annual CSR programme (optional)"
              description="Voluntary summary of focus areas or plans. Not treated as a commitment."
              value={v.annualCsrProgramme}
              onChange={set('annualCsrProgramme')}
              rows={3}
              isOptional
            />
          ) : (
            <>
              <TextArea label="Experience summary" value={v.experienceSummary} onChange={set('experienceSummary')} rows={3} isOptional />
              <TextArea label="Past projects" description="Project, location, year, funder, outcome — one per line." value={v.pastProjects} onChange={set('pastProjects')} rows={5} isOptional />
            </>
          )}
        </VStack>
      </Card>
      <HStack hAlign="end" gap={2}>
        <Button label="Reset changes" variant="ghost" onClick={() => setV(initial)} />
        <Button label="Save profile" variant="primary" isLoading={isSaving} onClick={() => void save()} />
      </HStack>
    </VStack>
  );
}
