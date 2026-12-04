'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Grid} from '@astryxdesign/core/Grid';
import {Card} from '@astryxdesign/core/Card';
import {Text} from '@astryxdesign/core/Text';
import {Heading} from '@astryxdesign/core/Heading';
import {TextInput} from '@astryxdesign/core/TextInput';
import {Selector} from '@astryxdesign/core/Selector';
import {MultiSelector} from '@astryxdesign/core/MultiSelector';
import {RadioList, RadioListItem} from '@astryxdesign/core/RadioList';
import {CheckboxList, CheckboxListItem} from '@astryxdesign/core/CheckboxList';
import {Button} from '@astryxdesign/core/Button';
import {Banner} from '@astryxdesign/core/Banner';
import {Link} from '@astryxdesign/core/Link';
import {Divider} from '@astryxdesign/core/Divider';
import {Stepper, Step} from '@astryxdesign/core/Stepper';
import {registerOrganization} from '@/server/actions/public';
import {authClient} from '@/lib/auth-client';
import {SECTOR_META} from '@/lib/format';
import {SECTORS} from '@/server/db/schema';

type Kind = 'CORPORATE' | 'IMPLEMENTING_AGENCY';

const TYPES: Record<Kind, Array<{value: string; label: string}>> = {
  CORPORATE: [
    {value: 'CORPORATE', label: 'Company'},
    {value: 'PSU', label: 'Public sector undertaking'},
    {value: 'FOUNDATION', label: 'Corporate foundation'},
    {value: 'OTHER', label: 'Other'},
  ],
  IMPLEMENTING_AGENCY: [
    {value: 'NGO', label: 'NGO / society'},
    {value: 'TRUST', label: 'Trust'},
    {value: 'SECTION_8_COMPANY', label: 'Section 8 company'},
    {value: 'FOUNDATION', label: 'Foundation'},
    {value: 'OTHER', label: 'Other'},
  ],
};

export function RegisterForm({initialKind}: {initialKind: Kind}) {
  const router = useRouter();
  const [v, setV] = useState({
    kind: initialKind as Kind,
    organizationType: initialKind === 'CORPORATE' ? 'CORPORATE' : 'NGO',
    legalName: '',
    registrationReference: '',
    website: '',
    sectors: [] as string[],
    name: '',
    designation: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    terms: [] as string[],
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const set = (k: keyof typeof v) => (val: unknown) => setV((s) => ({...s, [k]: val}));
  const err = (k: string) => (errors[k] ? {type: 'error' as const, message: errors[k]} : undefined);

  const submit = async () => {
    setIsLoading(true);
    setError(null);
    const res = await registerOrganization({
      kind: v.kind,
      organizationType: v.organizationType,
      legalName: v.legalName,
      registrationReference: v.registrationReference,
      website: v.website,
      sectors: v.sectors,
      name: v.name,
      designation: v.designation,
      email: v.email,
      phone: v.phone,
      password: v.password,
      confirmPassword: v.confirmPassword,
      acceptTerms: v.terms.includes('yes'),
    });
    if (!res.ok) {
      setIsLoading(false);
      setErrors(res.fieldErrors ?? {});
      setError(res.error);
      return;
    }
    // Sign straight in so the user lands in their workspace to finish the profile.
    const signIn = await authClient.signIn.email({email: res.data.email, password: v.password});
    setIsLoading(false);
    if (signIn.error) {
      router.push('/login');
      return;
    }
    router.push(v.kind === 'CORPORATE' ? '/corporate/dashboard?welcome=1' : '/agency/dashboard?welcome=1');
    router.refresh();
  };

  return (
    <VStack gap={5}>
      <VStack gap={1}>
        <Heading level={1}>Register your organization</Heading>
        <Text type="supporting" as="p">
          For companies with CSR obligations and for implementing agencies (NGOs, trusts, Section 8 companies). Accounts for district and department officials
          are created by the district team.
        </Text>
      </VStack>
      <Card padding={5} variant="muted">
        <Stepper activeStep={0} label="What happens after you register" density="compact">
          <Step step={0} label="Register" description="Takes about 3 minutes" />
          <Step step={1} label="Complete your profile" description="CIN / registration, CSR policy" />
          <Step step={2} label="District verification" description="Usually a few working days" />
          <Step step={3} label="Express interest" description="In any published project" />
        </Stepper>
      </Card>
      <Card padding={6}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}>
          <VStack gap={5}>
            {error ? <Banner status="error" title={error} /> : null}
            <RadioList
              label="You are registering as"
              value={v.kind}
              onChange={(k) => setV((s) => ({...s, kind: k as Kind, organizationType: TYPES[k as Kind][0].value}))}>
              <RadioListItem value="CORPORATE" label="A company / CSR funder" description="Discover projects and express interest in supporting them." />
              <RadioListItem value="IMPLEMENTING_AGENCY" label="An implementing agency" description="Implement CSR projects and report progress for partnerships." />
            </RadioList>
            <Divider />
            <Heading level={2}>Organization</Heading>
            <Grid columns={{minWidth: 260, repeat: 'fit'}} gap={4}>
              <TextInput label="Legal name" value={v.legalName} onChange={set('legalName')} isRequired status={err('legalName')} autoComplete="organization" />
              <Selector label="Type" options={TYPES[v.kind]} value={v.organizationType} onChange={(x) => set('organizationType')(x)} status={err('organizationType')} />
              <TextInput
                label={v.kind === 'CORPORATE' ? 'CIN' : 'Registration number'}
                value={v.registrationReference}
                onChange={set('registrationReference')}
                isOptional
                description="You can add this later; it is required for verification."
                status={err('registrationReference')}
              />
              <TextInput label="Website" value={v.website} onChange={set('website')} isOptional placeholder="https://" status={err('website')} type="url" />
            </Grid>
            <MultiSelector
              label="Sectors of interest"
              isOptional
              options={SECTORS.map((s) => ({value: s, label: SECTOR_META[s].label}))}
              value={v.sectors}
              onChange={(x) => set('sectors')(x)}
              description="Used to recommend matching projects."
            />
            <Divider />
            <Heading level={2}>Your account</Heading>
            <Grid columns={{minWidth: 260, repeat: 'fit'}} gap={4}>
              <TextInput label="Your name" value={v.name} onChange={set('name')} isRequired autoComplete="name" status={err('name')} />
              <TextInput label="Designation" value={v.designation} onChange={set('designation')} isOptional autoComplete="organization-title" />
              <TextInput label="Work email" type="email" value={v.email} onChange={set('email')} isRequired autoComplete="email" status={err('email')} />
              <TextInput label="Phone" type="tel" value={v.phone} onChange={set('phone')} isOptional autoComplete="tel" status={err('phone')} />
              <TextInput
                label="Password"
                type="password"
                value={v.password}
                onChange={set('password')}
                isRequired
                autoComplete="new-password"
                description="At least 10 characters, with letters and numbers."
                status={err('password')}
              />
              <TextInput label="Confirm password" type="password" value={v.confirmPassword} onChange={set('confirmPassword')} isRequired autoComplete="new-password" status={err('confirmPassword')} />
            </Grid>
            <CheckboxList label="Terms" isLabelHidden value={v.terms} onChange={(x) => set('terms')(x)} status={err('acceptTerms')}>
              <CheckboxListItem
                value="yes"
                label="I accept the terms of use"
                description={
                  <Text type="supporting" size="sm">
                    I confirm the details are correct and I am authorised to register this organization. I understand that registration and expressions of interest
                    are not commitments, and that verification is not an endorsement. See the <Link href="/terms">terms</Link> and{' '}
                    <Link href="/privacy">privacy notice</Link>.
                  </Text>
                }
              />
            </CheckboxList>
            <HStack gap={3} wrap="wrap" vAlign="center">
              <Button type="submit" variant="primary" size="lg" label="Create account" isLoading={isLoading} />
              <Text type="supporting">
                Already registered? <Link href="/login">Sign in</Link>
              </Text>
            </HStack>
          </VStack>
        </form>
      </Card>
    </VStack>
  );
}
