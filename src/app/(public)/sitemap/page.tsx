import type {Metadata} from 'next';
import Link from 'next/link';
import {RiArrowRightLine, RiExternalLinkLine} from '@remixicon/react';
import {Band} from '@/components/public/blocks';
import {PageHeader, PortalPanel} from '@/components/ui/common';
import {DEFAULT_LOCALE} from '@/lib/i18n/config';
import {getStaticT} from '@/lib/i18n/server';
import {buildPageMetadata} from '@/lib/seo';
import {SECTORS} from '@/server/db/schema';
import {getBlocks} from '@/server/services/public';

export const dynamic = 'force-dynamic';

export function generateMetadata(): Metadata {
  return buildPageMetadata({
    path: '/sitemap',
    title: 'Site Map',
    description: 'Directory of all Ramgarh CSR Connect sections, blocks, sectors, and official links.',
    locale: DEFAULT_LOCALE,
  });
}

export default async function SiteMapPage() {
  const blocks = await getBlocks();
  const t = getStaticT();

  const sections = [
    {
      title: 'Primary Portal',
      links: [
        {href: '/', label: t.common.home},
        {href: '/about', label: 'About CSR'},
        {href: '/success-stories', label: 'Success Stories'},
        {href: '/awards', label: 'District CSR Awards'},
        {href: '/news', label: 'News & Updates'},
        {href: '/gallery', label: 'Photo Gallery'},
        {href: '/guide', label: 'Help & FAQs'},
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

  return (
    <Band>
      <PageHeader
        title="Site Map"
        description="Clean directory of all portal pages, blocks, and CSR sectors."
        breadcrumbs={[{label: t.common.home, href: '/'}, {label: 'Site Map'}]}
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
