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
import {getT} from '@/lib/i18n/server';

const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD ?? 'Ramgarh@Demo2026';

const DEMO_PRESETS: DemoCredentialPreset[] = [
  {
    id: 'dc',
    label: 'DC Sir (Competent Authority)',
    roleTag: 'DC Executive View',
    email: 'authority@demo.ramgarh-csr.in',
    summary: 'Bird’s-eye CSR fund balance, sanctions, post/pre-sanction monitoring & industry register.',
    highlight: true,
  },
  {
    id: 'nodal',
    label: 'District CSR Nodal Officer',
    roleTag: 'District Cell',
    email: 'nodal@demo.ramgarh-csr.in',
    summary: 'Fund ledger, company receipts, interest credits, verification & partnerships.',
  },
  {
    id: 'submitter',
    label: 'Department Submitter (Education)',
    roleTag: 'Line Dept',
    email: 'education@demo.ramgarh-csr.in',
    summary: 'Draft and submit department CSR project proposals and DPR documents.',
  },
  {
    id: 'reviewer',
    label: 'Department Reviewer (Education)',
    roleTag: 'Dept Review',
    email: 'education.review@demo.ramgarh-csr.in',
    summary: 'Technical review and recommendation of department proposals.',
  },
  {
    id: 'corporate',
    label: 'Corporate CSR Partner',
    roleTag: 'Corporate',
    email: 'csr@damodar.demo',
    summary: 'Browse approved CSR projects, express interest, and track funding.',
  },
  {
    id: 'agency',
    label: 'Implementing Agency (NGO)',
    roleTag: 'NGO / Agency',
    email: 'programs@sahyog.demo',
    summary: 'Submit physical milestones, site photos, and financial utilization.',
  },
  {
    id: 'auditor',
    label: 'Internal Auditor (Read-Only)',
    roleTag: 'Audit',
    email: 'auditor@demo.ramgarh-csr.in',
    summary: 'Read-only access to audit trail, sanctions, and fund ledgers.',
  },
  {
    id: 'admin',
    label: 'System Administrator',
    roleTag: 'IT Admin',
    email: 'admin@demo.ramgarh-csr.in',
    summary: 'User accounts, master departments, blocks, and portal settings.',
  },
];

export async function generateMetadata(): Promise<Metadata> {
  return {title: (await getT()).auth.login.metaTitle};
}

export default async function LoginPage({searchParams}: {searchParams: Promise<{next?: string; demo?: string}>}) {
  const {next, demo} = await searchParams;
  const actor = await getActor();
  if (actor) redirect(homeForRole(actor.role));
  const l = (await getT()).auth.login;
  const demoEnabled = isDemoMode();

  return (
    <div className="flex min-h-dvh w-full items-center justify-center bg-background-full px-4 py-10">
      <div className="grid w-full max-w-5xl grid-cols-1 items-start gap-8 lg:grid-cols-12">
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
          <SurfaceCard tone="muted">
            <div className="flex flex-col gap-2">
              <div className="text-body-medium font-semibold text-text-primary">{l.roleTitle}</div>
              <p className="text-body-2-regular text-text-secondary">{l.roleText}</p>
              <Link href="/" className="text-body-2-medium text-accent-600 hover:underline">
                {l.back}
              </Link>
            </div>
          </SurfaceCard>
        </div>

        <div className="lg:col-span-6">
          <LoginForm
            next={next}
            demoPresets={demoEnabled ? DEMO_PRESETS : []}
            demoPassword={demoEnabled ? DEMO_PASSWORD : undefined}
            initialPresetId={demoEnabled ? demo : undefined}
          />
        </div>
      </div>
    </div>
  );
}
