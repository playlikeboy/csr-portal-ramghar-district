import type {Metadata} from 'next';
import {ButtonLink} from '@/components/base/buttons/button';
import {ProsePage} from '@/components/public/prose';
import {SurfaceCard} from '@/components/ui/common';
import {getLocale, getT} from '@/lib/i18n/server';
import {publicPageMetadata} from '@/lib/seo-server';
import {CsrAnswers, DefinitionBlock} from '@/components/public/geo-blocks';
import {GovernanceSections} from '@/components/public/about/governance-sections';

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata('about', '/about');
}

export default async function AboutPage() {
  const [t, locale] = await Promise.all([getT(), getLocale()]);
  const p = t.pages.about;
  return (
    <ProsePage
      title={p.title}
      crumb={p.crumb}
      description={p.description}
      sections={p.sections}
      updated={t.common.updatedDate}
      intro={
        <SurfaceCard padding="lg">
          <DefinitionBlock t={t} />
        </SurfaceCard>
      }
      aside={
        <div className="flex flex-col gap-8">
          <GovernanceSections locale={locale} />
          <CsrAnswers t={t} />
          <div className="flex flex-col gap-4">
            <h2 className="text-title-2-semibold text-text-primary">{p.whoTitle}</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {p.roles.map((r) => (
                <SurfaceCard key={r.title}>
                  <div className="flex flex-col gap-1">
                    <div className="text-body-medium font-semibold text-text-primary">{r.title}</div>
                    <p className="text-body-2-regular text-text-secondary">{r.text}</p>
                  </div>
                </SurfaceCard>
              ))}
            </div>
          </div>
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
        </div>
      }
    />
  );
}
