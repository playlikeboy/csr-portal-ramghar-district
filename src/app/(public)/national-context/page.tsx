import type {Metadata} from 'next';
import {ButtonLink} from '@/components/base/buttons/button';
import {ProsePage} from '@/components/public/prose';
import {SurfaceCard} from '@/components/ui/common';
import {getT} from '@/lib/i18n/server';
import {publicPageMetadata} from '@/lib/seo-server';

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata('national', '/national-context');
}

export default async function NationalContextPage() {
  const t = await getT();
  const p = t.pages.national;
  const [law, ...rest] = p.sections;
  return (
    <ProsePage
      title={p.title}
      crumb={p.crumb}
      description={p.description}
      sections={[
        law,
        {
          heading: p.portal.heading,
          paragraphs: [
            <>
              {p.portal.before}
              <a href="https://www.csr.gov.in" target="_blank" rel="noopener noreferrer" className="font-medium text-accent-600 hover:underline">
                {p.portal.link}
              </a>
              {p.portal.after}
            </>,
            p.portal.noFigures,
          ],
        },
        ...rest,
      ]}
      aside={
        <SurfaceCard tone="muted">
          <div className="flex flex-col gap-3">
            <div className="text-body-medium font-semibold text-text-primary">{p.resourcesTitle}</div>
            <div className="flex flex-wrap gap-2">
              <ButtonLink href="https://www.csr.gov.in" target="_blank" rel="noopener noreferrer" variant="secondary" size="small">
                {p.resourceCsr}
              </ButtonLink>
              <ButtonLink href="https://www.mca.gov.in" target="_blank" rel="noopener noreferrer" variant="secondary" size="small">
                {p.resourceMca}
              </ButtonLink>
              <ButtonLink href="https://ramgarh.nic.in" target="_blank" rel="noopener noreferrer" variant="secondary" size="small">
                {p.resourceDistrict}
              </ButtonLink>
            </div>
            <p className="text-caption-1-regular text-text-tertiary">{p.externalNote}</p>
          </div>
        </SurfaceCard>
      }
    />
  );
}
