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
import {useLocale, useT} from '@/lib/i18n/client';
import type {Dict} from '@/lib/i18n/dictionaries';

type Kind = 'CORPORATE' | 'IMPLEMENTING_AGENCY';

type TypeLabels = Dict['auth']['register']['types'];

/** Organization types offered for each kind. The first entry is the default. */
const TYPES: Record<Kind, Array<{value: string; labelKey: keyof TypeLabels}>> = {
  CORPORATE: [
    {value: 'CORPORATE', labelKey: 'CORPORATE'},
    {value: 'PSU', labelKey: 'PSU'},
    {value: 'FOUNDATION', labelKey: 'FOUNDATION_CORPORATE'},
    {value: 'OTHER', labelKey: 'OTHER'},
  ],
  IMPLEMENTING_AGENCY: [
    {value: 'NGO', labelKey: 'NGO'},
    {value: 'TRUST', labelKey: 'TRUST'},
    {value: 'SECTION_8_COMPANY', labelKey: 'SECTION_8_COMPANY'},
    {value: 'FOUNDATION', labelKey: 'FOUNDATION'},
    {value: 'OTHER', labelKey: 'OTHER'},
  ],
};

export function RegisterForm({initialKind}: {initialKind: Kind}) {
  const router = useRouter();
  const r = useT().auth.register;
  const locale = useLocale();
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
        <Heading level={1}>{r.heading}</Heading>
        <Text type="supporting" as="p">
          {r.intro}
        </Text>
      </VStack>
      <Card padding={5} variant="muted">
        <Stepper activeStep={0} label={r.stepsLabel} density="compact">
          {r.steps.map((s, i) => (
            <Step key={s.label} step={i} label={s.label} description={s.description} />
          ))}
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
              label={r.registeringAs}
              value={v.kind}
              onChange={(k) => setV((s) => ({...s, kind: k as Kind, organizationType: TYPES[k as Kind][0].value}))}>
              <RadioListItem value="CORPORATE" label={r.kindCorporate} description={r.kindCorporateText} />
              <RadioListItem value="IMPLEMENTING_AGENCY" label={r.kindAgency} description={r.kindAgencyText} />
            </RadioList>
            <Divider />
            <Heading level={2}>{r.orgHeading}</Heading>
            <Grid columns={{minWidth: 260, repeat: 'fit'}} gap={4}>
              <TextInput label={r.legalName} value={v.legalName} onChange={set('legalName')} isRequired status={err('legalName')} autoComplete="organization" />
              <Selector label={r.type} options={TYPES[v.kind].map((o) => ({value: o.value, label: r.types[o.labelKey]}))} value={v.organizationType} onChange={(x) => set('organizationType')(x)} status={err('organizationType')} />
              <TextInput
                label={v.kind === 'CORPORATE' ? r.cin : r.regNumber}
                value={v.registrationReference}
                onChange={set('registrationReference')}
                isOptional
                description={r.regHelp}
                status={err('registrationReference')}
              />
              <TextInput label={r.website} value={v.website} onChange={set('website')} isOptional placeholder="https://" status={err('website')} type="url" />
            </Grid>
            <MultiSelector
              label={r.sectors}
              isOptional
              options={SECTORS.map((s) => ({value: s, label: locale === 'hi' ? SECTOR_META[s].hi : SECTOR_META[s].label}))}
              value={v.sectors}
              onChange={(x) => set('sectors')(x)}
              description={r.sectorsHelp}
            />
            <Divider />
            <Heading level={2}>{r.accountHeading}</Heading>
            <Grid columns={{minWidth: 260, repeat: 'fit'}} gap={4}>
              <TextInput label={r.name} value={v.name} onChange={set('name')} isRequired autoComplete="name" status={err('name')} />
              <TextInput label={r.designation} value={v.designation} onChange={set('designation')} isOptional autoComplete="organization-title" />
              <TextInput label={r.workEmail} type="email" value={v.email} onChange={set('email')} isRequired autoComplete="email" status={err('email')} />
              <TextInput label={r.phone} type="tel" value={v.phone} onChange={set('phone')} isOptional autoComplete="tel" status={err('phone')} />
              <TextInput
                label={r.password}
                type="password"
                value={v.password}
                onChange={set('password')}
                isRequired
                autoComplete="new-password"
                description={r.passwordHelp}
                status={err('password')}
              />
              <TextInput label={r.confirmPassword} type="password" value={v.confirmPassword} onChange={set('confirmPassword')} isRequired autoComplete="new-password" status={err('confirmPassword')} />
            </Grid>
            <CheckboxList label={r.termsGroup} isLabelHidden value={v.terms} onChange={(x) => set('terms')(x)} status={err('acceptTerms')}>
              <CheckboxListItem
                value="yes"
                label={r.acceptTerms}
                description={
                  <Text type="supporting" size="sm">
                    {r.termsTextBefore}
                    <Link href="/terms">{r.termsLink}</Link>
                    {r.termsAnd}
                    <Link href="/privacy">{r.privacyLink}</Link>
                    {r.termsTextAfter}
                  </Text>
                }
              />
            </CheckboxList>
            <HStack gap={3} wrap="wrap" vAlign="center">
              <Button type="submit" variant="primary" size="lg" label={r.submit} isLoading={isLoading} />
              <Text type="supporting">
                {r.already} <Link href="/login">{r.signIn}</Link>
              </Text>
            </HStack>
          </VStack>
        </form>
      </Card>
    </VStack>
  );
}
