import type {Metadata} from 'next';
import {ButtonLink} from '@/components/base/buttons/button';
import {ProsePage} from '@/components/public/prose';
import {SurfaceCard} from '@/components/ui/common';
import {getT} from '@/lib/i18n/server';
import {publicPageMetadata} from '@/lib/seo-server';
import {CsrAnswers, DefinitionBlock} from '@/components/public/geo-blocks';

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata('about', '/about');
}

export default async function AboutPage() {
  const t = await getT();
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
        <div className="flex flex-col gap-5">
          <CsrAnswers t={t} />
          <h2 className="text-title-2-semibold text-text-primary">{p.whoTitle}</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {p.roles.map((r) => (
              <SurfaceCard key={r.title}>
                <div className="flex flex-col gap-1">
                  <div className="text-body-medium font-semibold text-text-primary">{r.title}</div>
                  <p className="text-body-2-regular text-text-secondary">{r.text}</p>
                </div>
              </SurfaceCard>
            ))}
          </div>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/concept" variant="primary" size="small">
              {p.ctaConcept}
            </ButtonLink>
            <ButtonLink href="/national-context" variant="secondary" size="small">
              {p.ctaNational}
            </ButtonLink>
            <ButtonLink href="/projects" variant="secondary" size="small">
              {p.ctaProjects}
            </ButtonLink>
          </div>
        </div>
      }
    />
  );
}
