import type {Metadata} from 'next';
import Link from 'next/link';
import {redirect} from 'next/navigation';
import {getActor} from '@/server/authz';
import {homeForRole} from '@/server/rbac';
import {isDemoMode} from '@/server/env';
import {BrandMark} from '@/components/shell/brand-mark';
import {LoginForm, type DemoCredentialPreset} from './login-form';
import {LanguageSwitcher} from '@/components/i18n/language-switcher';
import {PageDecor} from '@/components/illustrations';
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
  const demoEnabled = isDemoMode();

  return (
    <div className="relative flex min-h-dvh w-full items-center justify-center overflow-hidden bg-background-full px-4 py-10">
      <PageDecor corners={false} className="opacity-50" />
      <div className="absolute end-4 top-4 z-10">
        <LanguageSwitcher />
      </div>
      <div className="relative flex w-full max-w-md flex-col items-center gap-5 pt-8">
        <Link href="/" className="flex flex-col items-center gap-3 text-center">
          <BrandMark size={112} className="h-24 w-24 sm:h-28 sm:w-28" />
          <span className="text-title-2-semibold text-text-primary sm:text-title-1-semibold">Ramgarh CSR Connect</span>
        </Link>
        <div className="w-full">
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
