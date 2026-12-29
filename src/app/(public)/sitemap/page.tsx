import type {Metadata} from 'next';
import Link from 'next/link';
import {RiArrowRightLine, RiExternalLinkLine} from '@remixicon/react';
import {Band} from '@/components/public/blocks';
import {PageHeader, PortalPanel} from '@/components/ui/common';
import {getLocale, getT} from '@/lib/i18n/server';
import {breadcrumbJsonLd, collectionPageJsonLd} from '@/lib/seo';
import {publicPageMetadata} from '@/lib/seo-server';
import {JsonLd} from '@/components/seo/json-ld';
import {SECTORS} from '@/server/db/schema';
import {getBlocks} from '@/server/services/public';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  return publicPageMetadata('sitemap', '/sitemap');
}

export default async function SiteMapPage() {
  const blocks = await getBlocks();
  const [t, locale] = await Promise.all([getT(), getLocale()]);

  const sections = [
    {
      title: 'Primary Portal',
      links: [
        {href: '/', label: t.common.home},
        {href: '/about', label: 'About CSR'},
        {href: '/schemes', label: 'Schemes'},
        {href: '/success-stories', label: 'Success Stories'},
        {href: '/awards', label: 'District CSR Awards'},
        {href: '/news', label: 'News & Updates'},
        {href: '/gallery', label: 'Photo Gallery'},
        {href: '/suggest', label: 'Suggest a Need'},
        {href: '/contact', label: 'Contact Us'},
      ],
    },
    {
      title: 'Explore CSR Data',
      links: [
        {href: '/projects', label: 'Project Register'},
        {href: '/impact', label: 'FY & Impact Dashboard'},
        {href: '/map', label: 'District Block Map'},
        {href: '/partners', label: 'Verified CSR Partners'},
        {href: '/reports', label: 'Reports & Downloads'},
        {href: '/csr-calculator', label: 'CSR Calculator'},
      ],
    },
    {
      title: 'Projects by Block',
      links: blocks.map((b) => ({
        href: `/projects?block=${encodeURIComponent(b.name)}`,
        label: b.name,
      })),
    },
    {
      title: 'Development Sectors (Schedule VII)',
      links: SECTORS.map((s) => ({
        href: `/projects?sector=${s}`,
        label: t.tax.sectors[s].label,
      })),
    },
    {
      title: 'Portals & Policies',
      links: [
        {href: '/login', label: t.header.signIn},
        {href: '/contact', label: t.footer.initiative.contact},
        {href: '/privacy', label: t.footer.policies.privacy},
        {href: '/terms', label: t.footer.policies.terms},
        {href: '/accessibility', label: t.footer.policies.accessibility},
      ],
    },
  ];

  const external = [
    {href: 'https://www.csr.gov.in', label: t.footer.official.csrPortal},
    {href: 'https://www.mca.gov.in', label: t.footer.official.mca},
    {href: 'https://ramgarh.nic.in', label: t.footer.official.district},
    {href: 'https://www.jharkhand.gov.in', label: t.footer.official.jharkhand},
  ];

  const title = locale === 'hi' ? 'साइट मैप' : 'Site Map';
  return (
    <Band>
      <JsonLd
        data={[
          breadcrumbJsonLd([{name: t.common.home, path: '/'}, {name: title}]),
          collectionPageJsonLd({
            path: '/sitemap',
            name: t.seo.sitemap.title,
            description: t.seo.sitemap.description,
            inLanguage: locale === 'hi' ? 'hi-IN' : 'en-IN',
          }),
        ]}
      />
      <PageHeader
        title={title}
        description={t.seo.sitemap.description}
        breadcrumbs={[{label: t.common.home, href: '/'}, {label: title}]}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {sections.map((sec) => (
          <PortalPanel key={sec.title} title={sec.title} padding="md">
            <ul className="flex flex-col gap-2">
              {sec.links.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    className="inline-flex items-center gap-1.5 text-body-2-medium text-portal-active hover:underline"
                  >
                    <RiArrowRightLine className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>{l.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </PortalPanel>
        ))}

        <PortalPanel title={t.footer.official.title} padding="md">
          <ul className="flex flex-col gap-2">
            {external.map((l) => (
              <li key={l.href}>
                <a
                  href={l.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-body-2-medium text-portal-active hover:underline"
                >
                  <span>{l.label}</span>
                  <RiExternalLinkLine className="size-3.5 shrink-0" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </PortalPanel>
      </div>
    </Band>
  );
}
