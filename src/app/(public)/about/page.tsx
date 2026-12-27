import type {Metadata} from 'next';
import {ButtonLink} from '@/components/base/buttons/button';
import {Band} from '@/components/public/blocks';
import {PageHeader, PortalPanel} from '@/components/ui/common';
import {DEFAULT_LOCALE} from '@/lib/i18n/config';
import {getStaticT} from '@/lib/i18n/server';
import {staticPublicPageMetadata} from '@/lib/seo-server';
import {JsonLd} from '@/components/seo/json-ld';
import {breadcrumbJsonLd} from '@/lib/seo';
import {CsrAnswers, DefinitionBlock} from '@/components/public/geo-blocks';
import {GovernanceSections} from '@/components/public/about/governance-sections';
import {FinanceTrailInfographic, LifecycleInfographic, StakeholderInfographic} from '@/components/public/infographics';
import {Illustration, SectorBadge as IllustrationSectorBadge} from '@/components/illustrations';

const ABOUT_ROLE_BADGES = ['education', 'verified', 'value', 'partnership', 'livelihood', 'people'] as const;

export const revalidate = 3600;

export function generateMetadata(): Metadata {
  return staticPublicPageMetadata('about', '/about');
}

export default function AboutPage() {
  const locale = DEFAULT_LOCALE;
  const t = getStaticT(locale);
  const p = t.pages.about;
  return (
    <Band>
      <JsonLd data={breadcrumbJsonLd([{name: t.common.home, path: '/'}, {name: p.crumb}])} />
      <PageHeader
        title={p.title}
        description={p.description}
        breadcrumbs={[{label: t.common.home, href: '/'}, {label: p.crumb}]}
        actions={
          <div className="flex flex-wrap gap-2">
            <ButtonLink href="/documents/District_CSR_Management_Portal_Concept_Note.docx" variant="primary" size="small">
              Concept Note (DOCX)
            </ButtonLink>
            <ButtonLink href="/documents/PsuNonPSUWiseReport_filled.xlsx" variant="secondary" size="small">
              PSU / Non-PSU CSR Report (XLSX)
            </ButtonLink>
          </div>
        }
      />

      <PortalPanel title={p.crumb} tinted>
        <div className="mb-4 flex justify-center">
          <Illustration
            src="/illustrations/nature/growth-scene.svg"
            alt=""
            aria-hidden
            className="h-auto w-full max-w-xl max-h-40 object-contain"
          />
        </div>
        <DefinitionBlock t={t} />
      </PortalPanel>

      <PortalPanel title={locale === 'hi' ? 'परियोजना कैसे चलती है' : 'How a project moves'} tinted>
        <div className="mb-4 flex justify-center">
          <Illustration
            src="/illustrations/city/cityscape.svg"
            alt=""
            aria-hidden
            className="h-auto w-full max-w-xl max-h-40 object-contain"
          />
        </div>
        <StakeholderInfographic locale={locale} />
      </PortalPanel>
      <PortalPanel title={locale === 'hi' ? 'दर्ज जीवनचक्र' : 'Recorded lifecycle'}>
        <LifecycleInfographic locale={locale} />
      </PortalPanel>
      <PortalPanel title={locale === 'hi' ? 'धन के अलग चरण' : 'Separate money stages'} tinted>
        <FinanceTrailInfographic locale={locale} />
      </PortalPanel>

      <GovernanceSections locale={locale} />

      <CsrAnswers t={t} />

      <PortalPanel title={p.whoTitle} tinted>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {p.roles.map((r, index) => (
            <div key={r.title} className="flex min-w-0 flex-col gap-1 border border-border-button-default bg-background-primary-default p-4 transition-colors hover:border-portal-active">
              <IllustrationSectorBadge
                sector={ABOUT_ROLE_BADGES[index] ?? 'partnership'}
                showLabel={false}
                width={48}
                height={32}
                badgeClassName="h-9 w-12"
              />
              <div className="break-words text-body-medium font-semibold text-text-primary">{r.title}</div>
              <p className="break-words text-body-2-regular text-text-secondary">{r.text}</p>
            </div>
          ))}
        </div>
      </PortalPanel>

      <div className="flex flex-wrap gap-3">
        <ButtonLink href="/projects" variant="primary" size="small">
          {t.header.nav.projects}
        </ButtonLink>
        <ButtonLink href="/impact" variant="secondary" size="small">
          {t.header.nav.impact}
        </ButtonLink>
        <ButtonLink href="/reports" variant="secondary" size="small">
          {t.header.nav.reports}
        </ButtonLink>
        <ButtonLink href="/contact" variant="ghost" size="small">
          {t.footer.initiative.contact}
        </ButtonLink>
      </div>
    </Band>
  );
}
