import Link from 'next/link';
import {eq} from 'drizzle-orm';
import {RiArrowRightUpLine, RiMailLine} from '@remixicon/react';
import {BrandMark} from '@/components/shell/brand-mark';
import {InstallAppButton} from '@/components/pwa/install-app';
import {getDb, schema} from '@/server/db';
import type {Dict} from '@/lib/i18n/dictionaries';
import {FooterDirectory, type FooterGroup} from './footer-directory';

function buildFooterGroups(t: Dict): FooterGroup[] {
  const f = t.footer;
  return [
    {
      id: 'explore',
      title: f.explore.title,
      links: [
        {label: f.explore.projects, href: '/projects'},
        {label: f.explore.map, href: '/map'},
        {label: f.explore.impact, href: '/impact'},
        {label: f.explore.partners, href: '/partners'},
        {label: f.explore.reports, href: '/reports'},
        {label: 'Tokrie Ramgarh', href: 'https://ramgarh.tokrie.in/', external: true},
      ],
    },
    {
      id: 'governance',
      title: `${f.initiative.title} & ${f.policies.title}`,
      links: [
        {label: f.initiative.about, href: '/about'},
        {label: f.initiative.concept, href: '/concept'},
        {label: f.initiative.national, href: '/national-context'},
        {label: f.initiative.guide, href: '/guide'},
        {label: f.initiative.contact, href: '/contact'},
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

/** Server-component Bento public footer using BoardUI semantic surface, visible directory columns, contact CTA, and dynamic disclaimer. */
export async function PublicFooter({t}: {t: Dict}) {
  const groups = buildFooterGroups(t);
  const savedDisclaimer = await getSavedDisclaimer();
  const disclaimer = savedDisclaimer || t.footer.defaultDisclaimer;

  return (
    <footer className="border-t border-separator-border bg-background-secondary-default px-4 py-10 sm:px-6">
      <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="flex flex-col justify-between gap-4 rounded-3xl border border-border-button-default bg-background-primary-default p-5 lg:col-span-4">
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2.5">
                <BrandMark size={28} />
                <span className="font-display text-body-medium font-semibold text-text-primary">{t.common.brand}</span>
                <span className="text-caption-1-medium text-text-tertiary">Ramgarh · Jharkhand</span>
              </div>
              <p className="text-body-2-regular text-text-secondary">{t.footer.tagline}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link
                href="/contact"
                className="inline-flex items-center gap-1.5 rounded-full border border-border-button-default bg-background-secondary-default px-3 py-1.5 text-caption-1-medium text-text-primary transition-colors hover:bg-background-secondary-hover"
              >
                <RiMailLine className="size-3.5 text-accent-600" aria-hidden="true" />
                <span>{t.footer.initiative.contact}</span>
              </Link>
              <Link
                href="/login?demo=dc"
                className="inline-flex items-center gap-1 rounded-full border border-border-button-default bg-background-secondary-default px-3 py-1.5 text-caption-1-medium text-text-primary transition-colors hover:bg-background-secondary-hover"
              >
                <span>Official Sign In</span>
                <RiArrowRightUpLine className="size-3.5" aria-hidden="true" />
              </Link>
              <InstallAppButton />
            </div>
          </div>

          <div className="rounded-3xl border border-border-button-default bg-background-primary-default p-5 lg:col-span-8">
            <FooterDirectory groups={groups} />
          </div>
        </div>

        <div className="flex flex-col gap-1.5 border-t border-separator-border pt-4 text-caption-1-regular text-text-tertiary">
          <p>{disclaimer}</p>
          <p>{t.footer.legal}</p>
          <p>
            {t.footer.devNote} · {t.footer.taglineOther}
          </p>
        </div>
      </div>
    </footer>
  );
}
