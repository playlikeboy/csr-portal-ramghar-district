import type {Metadata} from 'next';
import {Accordion, AccordionItem} from '@/components/base/accordion/accordion';
import {ButtonLink} from '@/components/base/buttons/button';
import {Kbd} from '@/components/base/kbd/kbd';
import {GuideHost} from '@/components/guide/guide-host';
import {OpenGuideButton} from '@/components/guide/open-guide-button';
import {PageHeader, PortalPanel} from '@/components/ui/common';
import {Band} from '@/components/public/blocks';
import {PublicShell} from '@/components/public/public-shell';
import {PublicFooter} from '@/components/public/public-footer';
import {GlossaryAccordion, RoleGuideTabs} from '@/components/public/role-guide-tabs';
import {FAQ, GLOSSARY, LIFECYCLE, ROLE_GUIDES, SHORTCUTS} from '@/components/guide/guide-content';
import {LifecycleInfographic, RoleStartInfographic} from '@/components/public/infographics';
import {Illustration, SectorBadge as IllustrationSectorBadge} from '@/components/illustrations';
import type {Role} from '@/server/db/schema';
import {buildPageMetadata} from '@/lib/seo';
import {enSeo} from '@/lib/i18n/seo.en';
import {getStaticT} from '@/lib/i18n/server';

const GUIDE_ROLE_BADGES = [
  {sector: 'people', label: 'Public'},
  {sector: 'partnership', label: 'Corporate'},
  {sector: 'value', label: 'DC Sir'},
  {sector: 'verified', label: 'CSR Nodal'},
  {sector: 'education', label: 'IT Admin'},
] as const;

export const revalidate = 3600;

export function generateMetadata(): Metadata {
  const seo = buildPageMetadata({path: '/guide', title: enSeo.guide.title, description: enSeo.guide.description, locale: 'en'});
  return {...seo, alternates: {canonical: '/guide'}, openGraph: {...seo.openGraph, alternateLocale: undefined}};
}

const CORE_GUIDE_ROLES: Role[] = [
  'PUBLIC',
  'CORPORATE_USER',
  'COMPETENT_AUTHORITY',
  'DISTRICT_CSR_NODAL_OFFICER',
  'SYSTEM_ADMIN',
];

const ROLE_SHORT_LABELS: Record<Role, string> = {
  PUBLIC: 'Public',
  COMPETENT_AUTHORITY: 'DC Sir',
  DISTRICT_CSR_NODAL_OFFICER: 'CSR Nodal (All Powers)',
  SYSTEM_ADMIN: 'IT Admin',
  CORPORATE_USER: 'Corporate',
  IMPLEMENTING_AGENCY_USER: 'NGO / Agency',
  DEPARTMENT_SUBMITTER: 'Dept Submitter',
  DEPARTMENT_REVIEWER: 'Dept Reviewer',
  AUDITOR_READ_ONLY: 'Auditor',
};

export default function GuidePage() {
  const t = getStaticT();
  const role: Role = 'PUBLIC';
  const visibleRoles = CORE_GUIDE_ROLES;

  return (
    <PublicShell footer={<PublicFooter t={t} />}>
      <Band>
        <div className="relative overflow-hidden">
          <div className="mb-4 flex flex-col items-center gap-4 sm:flex-row sm:items-end sm:justify-between">
            <Illustration
              src="/illustrations/city/cityscape.svg"
              alt=""
              aria-hidden
              className="h-auto w-full max-w-md max-h-28 object-contain"
            />
            <Illustration
              src="/illustrations/nature/growth-scene.svg"
              alt=""
              aria-hidden
              className="h-auto w-full max-w-md max-h-28 object-contain"
            />
          </div>
          <PageHeader
            title="Help & FAQs — Portal User Guide"
            description="Step-by-step instructions by role, CSR project lifecycle, glossary, and frequently asked questions."
            breadcrumbs={[{label: t.common.home, href: '/'}, {label: 'Help & FAQs'}]}
            actions={
              <div className="flex flex-wrap gap-2">
                <OpenGuideButton label="Take interactive tour" variant="primary" />
                <ButtonLink href="#lifecycle" variant="secondary" size="small">
                  Project lifecycle
                </ButtonLink>
                <ButtonLink href="#faq" variant="ghost" size="small">
                  FAQs
                </ButtonLink>
              </div>
            }
          />
          <ul className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
            {GUIDE_ROLE_BADGES.map((item) => (
              <li key={item.label}>
                <IllustrationSectorBadge
                  sector={item.sector}
                  label={item.label}
                  badgeClassName="h-9 w-12"
                  width={48}
                  height={32}
                />
              </li>
            ))}
          </ul>
        </div>

        <PortalPanel title="Where each role starts">
          <RoleStartInfographic locale="en" />
        </PortalPanel>

        <PortalPanel title="Step-by-step by role">
          <RoleGuideTabs
            defaultRoleKey={role}
            roles={visibleRoles.map((r) => {
              const g = ROLE_GUIDES[r];
              return {
                roleKey: r,
                shortLabel: ROLE_SHORT_LABELS[r],
                title: g.title,
                summary: g.summary,
                isCurrent: false,
                steps: g.steps.map((s) => ({
                  title: s.title,
                  body: s.body,
                  href: s.href,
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
          <LifecycleInfographic locale="en" />
          <ol className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {LIFECYCLE.map((l) => (
              <li key={l.stage} className="min-w-0 border border-border-button-default bg-background-primary-default p-3.5">
                <div className="break-words text-body-medium font-semibold text-text-primary">
                  {l.stage} · {l.who}
                </div>
                <p className="mt-1 break-words text-caption-1-regular text-text-secondary">{l.what}</p>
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
                    <span className="min-w-0 break-words text-text-secondary">{s.label}</span>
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
