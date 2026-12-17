import type {Metadata} from 'next';
import Link from 'next/link';
import {RiArrowRightLine, RiExternalLinkLine} from '@remixicon/react';
import {Band} from '@/components/public/blocks';
import {PageHeader, PortalPanel} from '@/components/ui/common';
import {getLocale, getT} from '@/lib/i18n/server';
import {buildPageMetadata} from '@/lib/seo';
import {SECTORS} from '@/server/db/schema';
import {getBlocks} from '@/server/services/public';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  return buildPageMetadata({
    path: '/sitemap',
    title: locale === 'hi' ? 'साइट मैप' : 'Site Map',
    description:
      locale === 'hi'
        ? 'रामगढ़ CSR कनेक्ट पोर्टल के सभी अनुभागों, प्रखंडों और क्षेत्रों की निर्देशिका।'
        : 'Directory of all Ramgarh CSR Connect sections, blocks, sectors, and official links.',
    locale,
  });
}

export const dynamic = 'force-dynamic';

export default async function SiteMapPage() {
  const [blocks, t, locale] = await Promise.all([getBlocks(), getT(), getLocale()]);
  const isHi = locale === 'hi';

  const sections = [
    {
      title: isHi ? 'मुख्य पोर्टल पृष्ठ' : 'Primary Portal',
      links: [
        {href: '/', label: t.common.home},
        {href: '/about', label: isHi ? 'CSR परिचय' : 'About CSR'},
        {href: '/awards', label: isHi ? 'ज़िला CSR पुरस्कार' : 'District CSR Awards'},
        {href: '/news', label: isHi ? 'समाचार एवं अपडेट' : 'News & Updates'},
        {href: '/gallery', label: isHi ? 'फ़ोटो गैलरी' : 'Photo Gallery'},
        {href: '/guide', label: isHi ? 'सहायता और प्रश्न' : 'Help & FAQs'},
        {href: '/contact', label: isHi ? 'संपर्क करें' : 'Contact Us'},
      ],
    },
    {
      title: isHi ? 'CSR डेटा और रिपोर्ट' : 'Explore CSR Data',
      links: [
        {href: '/projects', label: isHi ? 'परियोजना सूची' : 'Project Register'},
        {href: '/impact', label: isHi ? 'वित्तीय एवं प्रभाव डैशबोर्ड' : 'FY & Impact Dashboard'},
        {href: '/map', label: isHi ? 'ज़िला प्रखंड नक्शा' : 'District Block Map'},
        {href: '/partners', label: isHi ? 'CSR साझेदार' : 'Verified CSR Partners'},
        {href: '/reports', label: isHi ? 'रिपोर्ट और डाउनलोड' : 'Reports & Downloads'},
      ],
    },
    {
      title: isHi ? 'प्रखंड के अनुसार परियोजनाएँ' : 'Projects by Block',
      links: blocks.map((b) => ({
        href: `/projects?block=${encodeURIComponent(b.name)}`,
        label: isHi ? b.nameHi ?? b.name : b.name,
      })),
    },
    {
      title: isHi ? 'विकास क्षेत्र (अनुसूची VII)' : 'Development Sectors (Schedule VII)',
      links: SECTORS.map((s) => ({
        href: `/projects?sector=${s}`,
        label: t.tax.sectors[s].label,
      })),
    },
    {
      title: isHi ? 'खाता एवं कार्यक्षेत्र' : 'Portals & Policies',
      links: [
        {href: '/login', label: t.header.signIn},
        {href: '/register', label: t.header.becomePartner},
        {href: '/privacy', label: t.footer.policies.privacy},
        {href: '/terms', label: t.footer.policies.terms},
        {href: '/accessibility', label: t.footer.policies.accessibility},
        {href: '/disclaimer', label: t.footer.policies.disclaimer},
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
        title={isHi ? 'साइट मैप' : 'Site Map'}
        description={isHi ? 'रामगढ़ CSR पोर्टल के सभी पृष्ठों और डेटा अनुभागों की सूची।' : 'Clean directory of all portal pages, blocks, and CSR sectors.'}
        breadcrumbs={[{label: t.common.home, href: '/'}, {label: isHi ? 'साइट मैप' : 'Site Map'}]}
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
