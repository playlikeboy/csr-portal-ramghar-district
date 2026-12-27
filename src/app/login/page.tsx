import type {Metadata} from 'next';
import Link from 'next/link';
import {redirect} from 'next/navigation';
import {getActor} from '@/server/authz';
import {homeForRole} from '@/server/rbac';
import {isDemoMode} from '@/server/env';
import {BrandMark} from '@/components/shell/brand-mark';
import {LoginForm, type DemoCredentialPreset} from './login-form';
import {LanguageSwitcher} from '@/components/i18n/language-switcher';
import {SurfaceCard} from '@/components/ui/common';
import {Illustration, PageDecor} from '@/components/illustrations';
import {getT} from '@/lib/i18n/server';

const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD ?? 'Ramgarh@Demo2026';

const DEMO_PRESETS: DemoCredentialPreset[] = [
  {
    id: 'dc',
    label: 'DC Sir (Competent Authority)',
    roleTag: 'DC Executive View',
    email: 'authority@demo.ramgarh-csr.in',
    summary: 'Executive CSR balance, company contributions, Recharts graphs, Excel slicers & sanctions.',
    highlight: true,
  },
  {
    id: 'nodal',
    label: 'District CSR Nodal Officer',
    roleTag: 'All Powers',
    email: 'nodal@demo.ramgarh-csr.in',
    summary: 'Full operations: create projects, manage funds, companies, sanctions & monitoring.',
  },
  {
    id: 'admin',
    label: 'IT Administrator',
    roleTag: 'IT Admin',
    email: 'admin@demo.ramgarh-csr.in',
    summary: 'Multi-slide Gallery, Success Stories, News PDFs, Awards, User Logins, Blocks & Settings.',
  },
  {
    id: 'pvunl',
    label: 'PVUNL — CSR Partner',
    roleTag: 'CSR Company',
    email: 'pvunl@demo.ramgarh-csr.in',
    summary: 'Log CSR funds sent, upload bank proofs for Nodal approval & view PVUNL project utilisation.',
  },
  {
    id: 'ccl',
    label: 'CCL — CSR Partner',
    roleTag: 'CSR Company',
    email: 'ccl@demo.ramgarh-csr.in',
    summary: 'Track CCL ₹3.67 Cr passbook credits, log remittances & monitor 157 AWCs / Bijulia Pond.',
  },
  {
    id: 'dayal',
    label: 'Dayal Steels — CSR Partner',
    roleTag: 'CSR Company',
    email: 'dayal@demo.ramgarh-csr.in',
    summary: 'Manage company CSR transfers, upload transfer advices & track district approvals.',
  },
];

export async function generateMetadata(): Promise<Metadata> {
  return {title: (await getT()).auth.login.metaTitle};
}

export default async function LoginPage({searchParams}: {searchParams: Promise<{next?: string; demo?: string; reset?: string}>}) {
  const {next, demo, reset} = await searchParams;
  const actor = await getActor();
  if (actor) redirect(homeForRole(actor.role));
  const l = (await getT()).auth.login;
  const demoEnabled = isDemoMode();

  return (
    <div className="relative flex min-h-dvh w-full items-center justify-center overflow-hidden bg-background-full px-4 py-10">
      <PageDecor corners={false} className="opacity-50" />
      <div className="relative grid w-full max-w-5xl grid-cols-1 items-start gap-8 lg:grid-cols-12">
        <div className="flex flex-col gap-5 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link href="/" className="flex items-center gap-2.5">
              <BrandMark size={36} />
              <div className="flex flex-col">
                <span className="text-headline-medium text-text-primary">Ramgarh CSR Connect</span>
                <span className="text-caption-1-regular text-text-tertiary">{l.subtitle}</span>
              </div>
            </Link>
            <LanguageSwitcher />
          </div>
          <h1 className="text-title-1-semibold text-text-primary sm:text-3xl">{l.headline}</h1>
          <p className="text-body-regular leading-relaxed text-text-secondary">{l.intro}</p>
          <Illustration
            src="/illustrations/nature/growth-scene.svg"
            alt=""
            aria-hidden
            width={420}
            height={260}
            className="mx-auto hidden h-auto w-full max-w-md object-contain lg:block"
          />
          <SurfaceCard tone="muted">
            <div className="flex flex-col gap-2">
              <div className="text-body-medium font-semibold text-text-primary">{l.roleTitle}</div>
              <p className="text-body-2-regular text-text-secondary">{l.roleText}</p>
              <div className="flex flex-wrap items-center gap-4 pt-1">
                <Link href="/" className="text-body-2-medium text-accent-600 hover:underline">
                  {l.back}
                </Link>
                <Link href="/pitch#logins" className="text-body-2-medium text-text-secondary hover:text-text-primary hover:underline">
                  Logins &amp; Walkthrough Guide
                </Link>
                <Link href="/guide" className="text-body-2-medium text-text-secondary hover:text-text-primary hover:underline">
                  Help &amp; FAQs
                </Link>
              </div>
            </div>
          </SurfaceCard>
        </div>

        <div className="lg:col-span-6">
          <LoginForm
            next={next}
            resetDone={reset === '1'}
            demoPresets={demoEnabled ? DEMO_PRESETS : []}
            demoPassword={demoEnabled ? DEMO_PASSWORD : undefined}
            initialPresetId={demoEnabled ? demo : undefined}
          />
        </div>
      </div>
    </div>
  );
}
