'use client';

import Link from 'next/link';
import {RiArrowRightUpLine, RiMailLine, RiStore2Line} from '@remixicon/react';
import {Illustration} from '@/components/illustrations';
import {BrandMark} from '@/components/shell/brand-mark';
import {InstallAppButton} from '@/components/pwa/install-app';
import type {Dict} from '@/lib/i18n/dictionaries';
import {useLocale, useT} from '@/lib/i18n/client';
import {FooterDirectory, type FooterGroup} from './footer-directory';

function buildFooterGroups(t: Dict, isHi: boolean): FooterGroup[] {
  const f = t.footer;
  return [
    {
      id: 'quick-links',
      title: isHi ? 'त्वरित लिंक' : 'Quick Links',
      links: [
        {label: t.common.home, href: '/'},
        {label: f.initiative.about, href: '/about'},
        {label: isHi ? 'योजनाएँ' : 'Schemes', href: '/schemes'},
        {label: f.explore.projects, href: '/projects'},
        {label: f.explore.impact, href: '/impact'},
        {label: f.explore.map, href: '/map'},
        {label: f.explore.reports, href: '/reports'},
        {label: isHi ? 'CSR कैलकुलेटर' : 'CSR calculator', href: '/csr-calculator'},
      ],
    },
    {
      id: 'portal-sections',
      title: isHi ? 'पोर्टल अनुभाग' : 'Portal Sections',
      links: [
        {label: isHi ? 'सफलता की कहानियाँ' : 'Success Stories', href: '/success-stories'},
        {label: isHi ? 'ज़िला CSR पुरस्कार' : 'District CSR Awards', href: '/awards'},
        {label: isHi ? 'समाचार एवं अपडेट' : 'News & Updates', href: '/news'},
        {label: isHi ? 'फ़ोटो गैलरी' : 'Photo Gallery', href: '/gallery'},
        {label: f.explore.partners, href: '/partners'},
        {label: isHi ? 'ज़रूरत बताएँ' : 'Suggest a need', href: '/suggest'},
        {label: f.initiative.contact, href: '/contact'},
      ],
    },
    {
      id: 'policies-sitemap',
      title: isHi ? 'नीतियाँ एवं साइट मैप' : 'Policies & Site Map',
      links: [
        {label: isHi ? 'साइट मैप' : 'Site Map', href: '/sitemap'},
        {label: f.policies.privacy, href: '/privacy'},
        {label: f.policies.terms, href: '/terms'},
        {label: f.policies.accessibility, href: '/accessibility'},
      ],
    },
    {
      id: 'official',
      title: f.official.title,
      links: [
        {label: f.official.csrPortal, href: 'https://www.csr.gov.in', external: true},
        {label: f.official.mca, href: 'https://www.mca.gov.in', external: true},
        {label: f.official.district, href: 'https://ramgarh.nic.in', external: true},
        {label: f.official.jharkhand, href: 'https://www.jharkhand.gov.in', external: true},
        {label: isHi ? 'रामगढ़ की टोकरी (उत्पाद पोर्टल)' : 'Ramgarh की Tokrie (Local Products)', href: 'https://tokrie.in/', external: true},
      ],
    },
  ];
}

/** Crisp navy portal footer without disclaimers or demo notices. */
export function PublicFooter({t: propT}: {t?: Dict}) {
  const ctxT = useT();
  const locale = useLocale();
  const t = propT ?? ctxT;
  const isHi = locale === 'hi';
  const groups = buildFooterGroups(t, isHi);

  return (
    <footer className="border-t border-white/10 bg-portal-navy text-portal-navy-foreground">
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-6 px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/15 pb-6">
          <div className="flex items-center gap-3">
            <BrandMark size={32} decorative />
            <div className="flex flex-col">
              <span className="font-display text-body-medium font-semibold text-portal-navy-foreground">{t.common.brand}</span>
              <span className="text-caption-1-regular text-portal-navy-foreground/75">
                {isHi ? 'रामगढ़ ज़िला · झारखंड' : 'Ramgarh District · Jharkhand'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/contact"
              className="inline-flex items-center gap-1.5 border border-white/25 bg-white/10 px-3 py-1.5 text-caption-1-medium text-portal-navy-foreground transition-colors hover:bg-white/20"
            >
              <RiMailLine className="size-3.5" aria-hidden="true" />
              <span>{t.footer.initiative.contact}</span>
            </Link>
            <Link
              href="/sitemap"
              className="inline-flex items-center gap-1.5 border border-white/25 bg-white/10 px-3 py-1.5 text-caption-1-medium text-portal-navy-foreground transition-colors hover:bg-white/20"
            >
              <span>{isHi ? 'साइट मैप' : 'Site Map'}</span>
            </Link>
            <a
              href="https://tokrie.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 border border-white/25 bg-white/10 px-3 py-1.5 text-caption-1-medium text-portal-navy-foreground transition-colors hover:bg-white/20"
            >
              <RiStore2Line className="size-3.5" aria-hidden="true" />
              <span>{isHi ? 'टोकरी उत्पाद (tokrie.in)' : 'Tokrie Store (tokrie.in)'}</span>
              <RiArrowRightUpLine className="size-3.5" aria-hidden="true" />
            </a>
            <Link
              href="/login"
              className="inline-flex items-center gap-1 bg-portal-active px-3 py-1.5 text-caption-1-medium text-portal-navy-foreground transition-colors hover:opacity-90"
            >
              <span>{isHi ? 'अधिकारी साइन इन' : 'Official Sign In'}</span>
              <RiArrowRightUpLine className="size-3.5" aria-hidden="true" />
            </Link>
            <InstallAppButton />
          </div>
        </div>

        <FooterDirectory groups={groups} />

        <div className="flex flex-wrap items-center justify-center gap-3 border-t border-white/15 pt-4" aria-hidden="true">
          {[
            '/illustrations/nature/trees.svg',
            '/illustrations/city/school.svg',
            '/illustrations/city/hospital.svg',
            '/illustrations/nature/houses.svg',
            '/illustrations/city/handshake.svg',
            '/illustrations/nature/wheat.svg',
          ].map((src) => (
            <Illustration
              key={src}
              src={src}
              alt=""
              aria-hidden
              width={28}
              height={28}
              className="h-7 w-7 object-contain opacity-80"
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/15 pt-4 text-caption-1-regular text-portal-navy-foreground/75">
          <span>{isHi ? 'रामगढ़ CSR कनेक्ट · ज़िला CSR साझेदारी एवं प्रभाव पोर्टल' : 'Ramgarh CSR Connect · District CSR Partnership & Impact Portal'}</span>
          <span>{isHi ? 'रामगढ़ ज़िला, झारखंड' : 'Ramgarh District, Jharkhand'}</span>
        </div>
      </div>
    </footer>
  );
}
