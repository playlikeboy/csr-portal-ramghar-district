import type {Metadata} from 'next';
import {Accordion, AccordionItem} from '@/components/base/accordion/accordion';
import {ButtonLink} from '@/components/base/buttons/button';
import {Kbd} from '@/components/base/kbd/kbd';
import {getActor} from '@/server/authz';
import {homeForRole} from '@/server/rbac';
import {GuideHost} from '@/components/guide/guide-host';
import {OpenGuideButton} from '@/components/guide/open-guide-button';
import {PageHeader, PortalPanel} from '@/components/ui/common';
import {Band} from '@/components/public/blocks';
import {PublicShell} from '@/components/public/public-shell';
import {PublicFooter} from '@/components/public/public-footer';
import {GlossaryAccordion, RoleGuideTabs} from '@/components/public/role-guide-tabs';
import {FAQ, GLOSSARY, LIFECYCLE, ROLE_GUIDES, SHORTCUTS} from '@/components/guide/guide-content';
import type {Role} from '@/server/db/schema';
import {buildPageMetadata} from '@/lib/seo';
import {enSeo} from '@/lib/i18n/seo.en';
import {getT} from '@/lib/i18n/server';

export function generateMetadata(): Metadata {
  const seo = buildPageMetadata({path: '/guide', title: enSeo.guide.title, description: enSeo.guide.description, locale: 'en'});
  return {...seo, alternates: {canonical: '/guide'}, openGraph: {...seo.openGraph, alternateLocale: undefined}};
}

const ROLE_ORDER: Role[] = [
  'PUBLIC',
  'CORPORATE_USER',
  'IMPLEMENTING_AGENCY_USER',
  'DEPARTMENT_SUBMITTER',
  'DEPARTMENT_REVIEWER',
  'DISTRICT_CSR_NODAL_OFFICER',
  'COMPETENT_AUTHORITY',
  'SYSTEM_ADMIN',
  'AUDITOR_READ_ONLY',
];

const ROLE_SHORT_LABELS: Record<Role, string> = {
  PUBLIC: 'Public',
  CORPORATE_USER: 'Corporate',
  IMPLEMENTING_AGENCY_USER: 'NGO / Agency',
  DEPARTMENT_SUBMITTER: 'Dept Submitter',
  DEPARTMENT_REVIEWER: 'Dept Reviewer',
  DISTRICT_CSR_NODAL_OFFICER: 'CSR Nodal',
  COMPETENT_AUTHORITY: 'DC Sir',
  SYSTEM_ADMIN: 'System Admin',
  AUDITOR_READ_ONLY: 'Auditor',
};

export default async function GuidePage() {
  const [actor, t] = await Promise.all([getActor(), getT()]);
  const role: Role = actor?.role ?? 'PUBLIC';

  return (
    <PublicShell signedInHref={actor ? homeForRole(actor.role) : null} footer={<PublicFooter t={t} />}>
      <Band>
        <PageHeader
          title="Help & FAQs — Portal User Guide"
          description="Step-by-step instructions by role, CSR project lifecycle, glossary, and frequently asked questions."
          breadcrumbs={[{label: t.common.home, href: '/'}, {label: 'Help & FAQs'}]}
          actions={
            <div className="flex flex-wrap gap-2">
              <OpenGuideButton label={actor ? 'Take role tour' : 'Take interactive tour'} variant="primary" />
              <ButtonLink href="#lifecycle" variant="secondary" size="small">
                Project lifecycle
              </ButtonLink>
              <ButtonLink href="#faq" variant="ghost" size="small">
                FAQs
              </ButtonLink>
            </div>
          }
        />

        <PortalPanel title="Step-by-step by role">
          <RoleGuideTabs
            defaultRoleKey={role}
            roles={ROLE_ORDER.map((r) => {
              const g = ROLE_GUIDES[r];
              return {
                roleKey: r,
                shortLabel: ROLE_SHORT_LABELS[r],
                title: g.title,
                summary: g.summary,
                isCurrent: r === role && Boolean(actor),
                steps: g.steps.slice(1).map((s) => ({
                  title: s.title,
                  body: s.body,
                  href: s.href && (r === 'PUBLIC' || r === role) ? s.href : undefined,
                  cta: s.cta,
                })),
              };
            })}
          />
        </PortalPanel>

        <PortalPanel
          id="lifecycle"
          tinted
          title="The project lifecycle"
          subtitle="Every CSR proposal follows a recorded, auditable workflow from proposal to impact reporting."
        >
          <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {LIFECYCLE.map((l, i) => (
              <li key={l.stage} className="border border-border-button-default bg-background-primary-default p-3.5">
                <div className="font-mono text-caption-1-semibold text-portal-active">0{i + 1}</div>
                <div className="text-body-medium font-semibold text-text-primary">
                  {l.stage} — {l.who}
                </div>
                <p className="mt-1 text-caption-1-regular text-text-secondary">{l.what}</p>
              </li>
            ))}
          </ol>
        </PortalPanel>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <PortalPanel id="glossary" title="Glossary" className="lg:col-span-6">
            <GlossaryAccordion items={GLOSSARY} />
          </PortalPanel>

          <div className="flex flex-col gap-6 lg:col-span-6">
            <PortalPanel id="faq" title="Frequently asked questions">
              <Accordion variant="separated" defaultExpandedKeys={[FAQ[0]?.q ?? '']}>
                {FAQ.map((f) => (
                  <AccordionItem key={f.q} id={f.q} title={f.q}>
                    <p className="text-body-2-regular text-text-secondary">{f.a}</p>
                  </AccordionItem>
                ))}
              </Accordion>
            </PortalPanel>

            <PortalPanel id="shortcuts" title="Keyboard shortcuts" padding="sm">
              <ul className="divide-y divide-separator-border">
                {SHORTCUTS.map((s) => (
                  <li key={s.keys} className="flex items-center justify-between gap-2 px-2 py-2 text-body-2-regular">
                    <span className="text-text-secondary">{s.label}</span>
                    <Kbd>{s.keys}</Kbd>
                  </li>
                ))}
              </ul>
            </PortalPanel>

            <PortalPanel tinted title="Still need help?">
              <div className="flex flex-col gap-3">
                <p className="text-body-2-regular text-text-secondary">
                  Write to the district team through the contact page. Tell us your role and the page you were on.
                </p>
                <div>
                  <ButtonLink href="/contact" variant="primary" size="small">
                    Contact the district team
                  </ButtonLink>
                </div>
              </div>
            </PortalPanel>
          </div>
        </div>
      </Band>
      <GuideHost role={role} autoOpen={false} />
    </PublicShell>
  );
}
