'use client';

import {useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {Button} from '@/components/base/buttons/button';
import {Checkbox} from '@/components/base/checkbox/checkbox';
import {Input} from '@/components/base/input/input';
import {Radio, RadioGroup} from '@/components/base/radio/radio';
import {Select, SelectItem} from '@/components/base/select/select';
import {AlertBanner, SurfaceCard} from '@/components/ui/common';
import {MultiSelect} from '@/components/ui/multi-select';
import {registerOrganization} from '@/server/actions/public';
import {authClient} from '@/lib/auth-client';
import {SECTOR_META} from '@/lib/format';
import {SECTORS} from '@/server/db/schema';
import {useLocale, useT} from '@/lib/i18n/client';
import type {Dict} from '@/lib/i18n/dictionaries';

type Kind = 'CORPORATE' | 'IMPLEMENTING_AGENCY';
type TypeLabels = Dict['auth']['register']['types'];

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
    acceptTerms: false,
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const set = (k: keyof typeof v) => (val: unknown) => setV((s) => ({...s, [k]: val}));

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
      acceptTerms: v.acceptTerms,
    });
    if (!res.ok) {
      setIsLoading(false);
      setErrors(res.fieldErrors ?? {});
      setError(res.error);
      return;
    }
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
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1 className="text-title-1-semibold text-text-primary">{r.heading}</h1>
        <p className="text-body-regular text-text-secondary">{r.intro}</p>
      </div>

      <SurfaceCard tone="muted">
        <ol className="grid grid-cols-1 gap-3 sm:grid-cols-3" aria-label={r.stepsLabel}>
          {r.steps.map((s, i) => (
            <li key={s.label} className="flex flex-col gap-0.5">
              <span className="font-mono text-caption-1-semibold text-accent-600">0{i + 1}</span>
              <span className="text-body-2-medium font-semibold text-text-primary">{s.label}</span>
              <span className="text-caption-1-regular text-text-secondary">{s.description}</span>
            </li>
          ))}
        </ol>
      </SurfaceCard>

      <SurfaceCard padding="lg">
        <form
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            void submit();
          }}
        >
          {error ? <AlertBanner tone="danger" title={error} /> : null}

          <div className="flex flex-col gap-2">
            <span className="text-body-2-medium text-text-primary">{r.registeringAs}</span>
            <RadioGroup
              aria-label={r.registeringAs}
              value={v.kind}
              onChange={(k) => setV((s) => ({...s, kind: k as Kind, organizationType: TYPES[k as Kind][0].value}))}
            >
              <div className="flex flex-col gap-0.5">
                <Radio value="CORPORATE">{r.kindCorporate}</Radio>
                <p className="ps-6 text-caption-1-regular text-text-secondary">{r.kindCorporateText}</p>
              </div>
              <div className="flex flex-col gap-0.5">
                <Radio value="IMPLEMENTING_AGENCY">{r.kindAgency}</Radio>
                <p className="ps-6 text-caption-1-regular text-text-secondary">{r.kindAgencyText}</p>
              </div>
            </RadioGroup>
          </div>

          <div className="border-t border-separator-border pt-4">
            <h2 className="mb-3 text-title-3-semibold text-text-primary">{r.orgHeading}</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input
                label={r.legalName}
                value={v.legalName}
                onChange={set('legalName')}
                isRequired
                isInvalid={Boolean(errors.legalName)}
                errorMessage={errors.legalName}
                autoComplete="organization"
              />
              <Select
                label={r.type}
                selectedKey={v.organizationType}
                onSelectionChange={(k) => set('organizationType')(String(k ?? ''))}
              >
                {TYPES[v.kind].map((o) => (
                  <SelectItem key={o.value} id={o.value}>
                    {r.types[o.labelKey]}
                  </SelectItem>
                ))}
              </Select>
              <Input
                label={v.kind === 'CORPORATE' ? r.cin : r.regNumber}
                value={v.registrationReference}
                onChange={set('registrationReference')}
                hint={r.regHelp}
                isInvalid={Boolean(errors.registrationReference)}
                errorMessage={errors.registrationReference}
              />
              <Input
                label={r.website}
                value={v.website}
                onChange={set('website')}
                placeholder="https://"
                type="url"
                isInvalid={Boolean(errors.website)}
                errorMessage={errors.website}
              />
            </div>
            <div className="mt-4 flex flex-col gap-1.5">
              <span className="text-body-2-medium text-text-primary">{r.sectors}</span>
              <MultiSelect
                label={r.sectors}
                options={SECTORS.map((s) => ({value: s, label: locale === 'hi' ? SECTOR_META[s].hi : SECTOR_META[s].label}))}
                value={v.sectors}
                onChange={(x) => set('sectors')(x)}
              />
              <span className="text-caption-1-regular text-text-tertiary">{r.sectorsHelp}</span>
            </div>
          </div>

          <div className="border-t border-separator-border pt-4">
            <h2 className="mb-3 text-title-3-semibold text-text-primary">{r.accountHeading}</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Input label={r.name} value={v.name} onChange={set('name')} isRequired autoComplete="name" isInvalid={Boolean(errors.name)} errorMessage={errors.name} />
              <Input label={r.designation} value={v.designation} onChange={set('designation')} autoComplete="organization-title" />
              <Input label={r.workEmail} type="email" value={v.email} onChange={set('email')} isRequired autoComplete="email" isInvalid={Boolean(errors.email)} errorMessage={errors.email} />
              <Input label={r.phone} type="tel" value={v.phone} onChange={set('phone')} autoComplete="tel" isInvalid={Boolean(errors.phone)} errorMessage={errors.phone} />
              <Input
                label={r.password}
                type="password"
                value={v.password}
                onChange={set('password')}
                isRequired
                autoComplete="new-password"
                hint={r.passwordHelp}
                isInvalid={Boolean(errors.password)}
                errorMessage={errors.password}
              />
              <Input
                label={r.confirmPassword}
                type="password"
                value={v.confirmPassword}
                onChange={set('confirmPassword')}
                isRequired
                autoComplete="new-password"
                isInvalid={Boolean(errors.confirmPassword)}
                errorMessage={errors.confirmPassword}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <Checkbox isSelected={v.acceptTerms} onChange={(c) => set('acceptTerms')(c)}>
              <span>{r.acceptTerms}</span>
            </Checkbox>
            <p className="ps-6 text-caption-1-regular text-text-secondary">
              {r.termsTextBefore}
              <Link href="/terms" className="text-accent-600 underline">
                {r.termsLink}
              </Link>
              {r.termsAnd}
              <Link href="/privacy" className="text-accent-600 underline">
                {r.privacyLink}
              </Link>
              {r.termsTextAfter}
            </p>
            {errors.acceptTerms ? <p className="text-caption-1-regular text-text-error-primary">{errors.acceptTerms}</p> : null}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" variant="primary" disabled={isLoading}>
              {isLoading ? 'Registering…' : r.submit}
            </Button>
            <span className="text-body-2-regular text-text-secondary">
              {r.already}{' '}
              <Link href="/login" className="font-medium text-accent-600 hover:underline">
                {r.signIn}
              </Link>
            </span>
          </div>
        </form>
      </SurfaceCard>
    </div>
  );
}
