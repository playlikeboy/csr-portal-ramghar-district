import Link from 'next/link';
import {RiExternalLinkLine} from '@remixicon/react';
import {BrandMark} from '@/components/shell/brand-mark';
import {InstallAppButton} from '@/components/pwa/install-app';
import type {Dict} from '@/lib/i18n/dictionaries';

type FooterCol = {title: string; links: Array<{label: string; href: string; external?: boolean}>};

function footerColumns(t: Dict): FooterCol[] {
  const f = t.footer;
  return [
    {
      title: f.explore.title,
      links: [
        {label: f.explore.projects, href: '/projects'},
        {label: f.explore.map, href: '/map'},
        {label: f.explore.impact, href: '/impact'},
        {label: f.explore.partners, href: '/partners'},
        {label: f.explore.reports, href: '/reports'},
      ],
    },
    {
      title: f.initiative.title,
      links: [
        {label: f.initiative.about, href: '/about'},
        {label: f.initiative.concept, href: '/concept'},
        {label: f.initiative.national, href: '/national-context'},
        {label: f.initiative.guide, href: '/guide'},
        {label: f.initiative.contact, href: '/contact'},
        {label: 'Tokrie Ramgarh', href: 'https://ramgarh.tokrie.in/', external: true},
      ],
    },
    {
      title: f.policies.title,
      links: [
        {label: f.policies.privacy, href: '/privacy'},
        {label: f.policies.terms, href: '/terms'},
        {label: f.policies.accessibility, href: '/accessibility'},
        {label: f.policies.disclaimer, href: '/disclaimer'},
      ],
    },
    {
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

/** Server-component public footer using BoardUI semantic surface and typography tokens. */
export function PublicFooter({t}: {t: Dict}) {
  const cols = footerColumns(t);
  return (
    <footer className="border-t border-separator-border bg-background-secondary-default px-4 py-12 sm:px-6">
      <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-6">
          <div className="flex flex-col gap-3 lg:col-span-2">
            <div className="flex items-center gap-2.5">
              <BrandMark size={28} />
              <span className="text-body-medium font-semibold text-text-primary">{t.common.brand}</span>
              <span className="text-caption-1-medium text-text-tertiary">Ramgarh · Jharkhand</span>
            </div>
            <p className="text-body-2-regular text-text-secondary">{t.footer.tagline}</p>
            <p className="text-body-2-regular text-text-tertiary">{t.footer.taglineOther}</p>
            <div>
              <InstallAppButton />
            </div>
          </div>

          {cols.map((col) => (
            <div key={col.title} className="flex flex-col gap-2">
              <h2 className="text-body-medium font-semibold text-text-primary">{col.title}</h2>
              <ul className="flex flex-col gap-1.5">
                {col.links.map((l) => (
                  <li key={l.href}>
                    {l.external ? (
                      <a
                        href={l.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-body-2-regular text-text-secondary transition-colors hover:text-text-primary"
                      >
                        <span>{l.label}</span>
                        <RiExternalLinkLine className="size-3.5 text-foreground-icon-tertiary" aria-hidden />
                      </a>
                    ) : (
                      <Link href={l.href} className="text-body-2-regular text-text-secondary transition-colors hover:text-text-primary">
                        {l.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <p className="border-t border-separator-border pt-6 text-caption-1-regular text-text-tertiary">
          {t.footer.devNote}
        </p>
      </div>
    </footer>
  );
}
