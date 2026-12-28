import type {Metadata} from 'next';
import {ButtonLink} from '@/components/base/buttons/button';
import {Band} from '@/components/public/blocks';
import {PageHeader} from '@/components/ui/common';
import {getLocale, getT} from '@/lib/i18n/server';
import {publicPageMetadata} from '@/lib/seo-server';
import {JsonLd} from '@/components/seo/json-ld';
import {breadcrumbJsonLd} from '@/lib/seo';
import {CsrAnswers, DefinitionBlock} from '@/components/public/geo-blocks';
import {DistrictProfile} from '@/components/public/about/district-profile';
import {GovernanceSections} from '@/components/public/about/governance-sections';
import {StakeholderInfographic} from '@/components/public/infographics';
import {Illustration} from '@/components/illustrations';

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata('about', '/about');
}

/** Rendered per request so it follows the visitor's language. It reads no database. */
export default async function AboutPage() {
  const [t, locale] = await Promise.all([getT(), getLocale()]);
  const p = t.pages.about;
  return (
    <Band>
      <JsonLd data={breadcrumbJsonLd([{name: t.common.home, path: '/'}, {name: p.crumb}])} />
      <PageHeader
        title={p.title}
        description={locale === 'hi' ? 'रामगढ़ का ज़िला CSR पोर्टल।' : 'District CSR portal for Ramgarh.'}
        breadcrumbs={[{label: t.common.home, href: '/'}, {label: p.crumb}]}
      />

      <section className="grid grid-cols-1 overflow-hidden border border-border-button-default bg-background-primary-default shadow-xs lg:grid-cols-[1.1fr_1fr]">
        <div className="flex flex-col justify-center px-5 py-8 sm:px-8">
          <DefinitionBlock t={t} />
        </div>
        <Illustration src="/illustrations/scenes/about-growth.svg" width={640} height={400} className="h-52 w-full object-cover object-bottom sm:h-64 lg:h-full" />
      </section>

      <DistrictProfile locale={locale} />

      <section className="border border-border-button-default bg-portal-surface-tint p-5 shadow-2xs">
        <div className="mb-4 flex justify-center">
          <Illustration src="/illustrations/scenes/about-office.svg" width={640} height={400} className="h-auto max-h-56 w-full max-w-xl object-contain" />
        </div>
        <StakeholderInfographic locale={locale} />
      </section>

      <GovernanceSections locale={locale} />

      <CsrAnswers t={t} />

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
