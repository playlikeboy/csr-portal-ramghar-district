import Link from 'next/link';
import {eq} from 'drizzle-orm';
import {RiArrowRightUpLine, RiMailLine} from '@remixicon/react';
import {BrandMark} from '@/components/shell/brand-mark';
import {InstallAppButton} from '@/components/pwa/install-app';
import {getDb, schema} from '@/server/db';
import type {Dict} from '@/lib/i18n/dictionaries';
import {getLocale} from '@/lib/i18n/server';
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
        {label: f.explore.projects, href: '/projects'},
        {label: f.explore.impact, href: '/impact'},
        {label: f.explore.map, href: '/map'},
        {label: f.explore.reports, href: '/reports'},
      ],
    },
    {
      id: 'portal-sections',
      title: isHi ? 'पोर्टल अनुभाग' : 'Portal Sections',
      links: [
        {label: isHi ? 'ज़िला CSR पुरस्कार' : 'District CSR Awards', href: '/awards'},
        {label: isHi ? 'समाचार एवं अपडेट' : 'News & Updates', href: '/news'},
        {label: isHi ? 'फ़ोटो गैलरी' : 'Photo Gallery', href: '/gallery'},
        {label: f.explore.partners, href: '/partners'},
        {label: f.initiative.guide, href: '/guide'},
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
        {label: f.policies.disclaimer, href: '/disclaimer'},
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
      ],
    },
  ];
}

async function getSavedDisclaimer(): Promise<string> {
  try {
    const rows = await getDb()
      .select({value: schema.systemSetting.value})
      .from(schema.systemSetting)
      .where(eq(schema.systemSetting.key, 'public_disclaimer'));
    return typeof rows[0]?.value === 'string' ? rows[0].value.trim() : '';
  } catch {
    return '';
  }
}

/** Government-style navy footer with Quick Links, Clean Sitemap links, Contact CTA, and dynamic disclaimer. */
export async function PublicFooter({t}: {t: Dict}) {
  const locale = await getLocale();
  const isHi = locale === 'hi';
  const groups = buildFooterGroups(t, isHi);
  const savedDisclaimer = await getSavedDisclaimer();
  const disclaimer = savedDisclaimer || t.footer.defaultDisclaimer;

  return (
    <footer className="bg-portal-navy text-portal-navy-foreground border-t border-white/10">
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-6 px-4 py-10 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/15 pb-6">
          <div className="flex items-center gap-3">
            <BrandMark size={32} />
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
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-caption-1-medium text-portal-navy-foreground transition-colors hover:bg-white/20"
            >
              <RiMailLine className="size-3.5" aria-hidden="true" />
              <span>{t.footer.initiative.contact}</span>
            </Link>
            <Link
              href="/sitemap"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-caption-1-medium text-portal-navy-foreground transition-colors hover:bg-white/20"
            >
              <span>{isHi ? 'साइट मैप' : 'Site Map'}</span>
            </Link>
            <Link
              href="/login?demo=dc"
              className="inline-flex items-center gap-1 rounded-lg bg-portal-active px-3 py-1.5 text-caption-1-medium text-portal-navy-foreground transition-colors hover:opacity-90"
            >
              <span>{isHi ? 'अधिकारी साइन इन' : 'Official Sign In'}</span>
              <RiArrowRightUpLine className="size-3.5" aria-hidden="true" />
            </Link>
            <InstallAppButton />
          </div>
        </div>

        <FooterDirectory groups={groups} />

        <div className="flex flex-col gap-1.5 border-t border-white/15 pt-4 text-caption-1-regular text-portal-navy-foreground/75">
          <p>{disclaimer}</p>
          <p>{t.footer.legal}</p>
          <p className="text-portal-navy-foreground/60">
            {t.footer.devNote} · {t.footer.taglineOther}
          </p>
        </div>
      </div>
    </footer>
  );
}
