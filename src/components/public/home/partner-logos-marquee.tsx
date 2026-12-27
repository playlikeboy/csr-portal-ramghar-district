'use client';

import {useRef} from 'react';
import Link from 'next/link';
import {RiArrowLeftSLine, RiArrowRightSLine, RiExternalLinkLine} from '@remixicon/react';
import type {Locale} from '@/lib/i18n/config';
import type {Dict} from '@/lib/i18n/dictionaries';
import {useLocale, useT} from '@/lib/i18n/client';
import {isExternalHref, type PartnerPortalItem} from '@/lib/home-showcase';
import {isDisplayablePartnerName, resolvePartnerLogo} from '@/lib/partner-logos';
import type {getVerifiedPartnerOrgs} from '@/server/services/public';

export type VerifiedPartnerOrg = Awaited<ReturnType<typeof getVerifiedPartnerOrgs>>[number];

interface MarqueeEntry {
  key: string;
  name: string;
  logoSrc: string;
  subtitle: string;
  href: string;
  external?: boolean;
}

function MarqueeTile({item}: {item: MarqueeEntry}) {
  const inner = (
    <div className="flex h-[74px] min-w-[240px] shrink-0 items-center gap-3 border border-border-button-default bg-background-primary-default px-3.5 py-2 transition-all duration-200 hover:-translate-y-0.5 hover:border-portal-active hover:shadow-sm">
      <div className="flex h-12 w-16 shrink-0 items-center justify-center border border-separator-border bg-portal-logo-surface p-1.5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={item.logoSrc}
          alt={item.name}
          loading="lazy"
          className="max-h-9 max-w-full object-contain"
        />
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <span className="flex items-center gap-1 truncate text-body-2-semibold font-semibold text-text-primary">
          <span className="max-w-[140px] truncate">{item.name}</span>
          {item.external ? <RiExternalLinkLine className="size-3 shrink-0 text-text-tertiary" aria-hidden="true" /> : null}
        </span>
        <span className="max-w-[155px] truncate text-caption-1-regular text-text-tertiary">{item.subtitle}</span>
      </div>
    </div>
  );

  if (item.external) {
    return (
      <a href={item.href} target="_blank" rel="noopener noreferrer" className="outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring">
        {inner}
      </a>
    );
  }
  return (
    <Link href={item.href} className="outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring">
      {inner}
    </Link>
  );
}

/**
 * Horizontal marquee strip of scraped real CSR partner & government initiative logos (like csr.gov.in bottom strip).
 */
export function PartnerLogosMarquee({
  partners,
  partnerPortals,
  t: propT,
  locale: propLocale,
}: {
  partners: VerifiedPartnerOrg[];
  partnerPortals: PartnerPortalItem[];
  t: Dict;
  locale: Locale;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const ctxLocale = useLocale();
  const ctxT = useT();
  const isHi = (ctxLocale || propLocale) === 'hi';
  const t = ctxT || propT;
  const typeLabels = t.orgTypes as Record<string, string>;

  const dbEntries: MarqueeEntry[] = partners
    .filter((org) => isDisplayablePartnerName(org.name))
    .map((org) => ({
      key: `org-${org.id}`,
      name: org.name,
      logoSrc: resolvePartnerLogo(org.name) ?? '/logo.png',
      subtitle: typeLabels[org.organizationType] ?? org.organizationType,
      href: `/projects?org=${encodeURIComponent(org.id)}`,
    }));

  const officialEntries: MarqueeEntry[] = partnerPortals.map((item) => ({
    key: `portal-${item.id}`,
    name: item.name,
    logoSrc: item.logoSrc,
    subtitle: isHi ? item.subtitleHi : item.subtitleEn,
    href: item.href,
    external: item.external || isExternalHref(item.href),
  }));

  const items = [...officialEntries, ...dbEntries];

  const nudge = (dir: -1 | 1) => {
    scrollerRef.current?.scrollBy({left: dir * 280, behavior: 'smooth'});
  };

  return (
    <section
      aria-label={isHi ? 'प्रमुख CSR साझेदार एवं संस्थागत पोर्टल' : 'CSR Partners & Institutional Portals'}
      className="border-t border-separator-border bg-background-primary-default py-6"
    >
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-3 px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-separator-border pb-2">
          <h2 className="text-body-medium font-semibold uppercase tracking-wide text-text-primary">
            {isHi ? 'CSR साझेदार, सार्वजनिक उपक्रम एवं संस्थागत लिंक' : 'CSR Partners, PSUs & Institutional Portals'}
          </h2>
          <Link href="/partners" className="text-caption-1-semibold text-portal-active hover:underline">
            {isHi ? 'सभी पंजीकृत साझेदार देखें →' : 'View verified partners →'}
          </Link>
        </div>

        <div className="relative flex items-center gap-2">
          <button
            type="button"
            aria-label={isHi ? 'पिछला साझेदार' : 'Scroll partners left'}
            onClick={() => nudge(-1)}
            className="hidden size-9 shrink-0 cursor-pointer items-center justify-center border border-border-button-default bg-background-secondary-default text-text-secondary hover:border-portal-active hover:text-text-primary sm:inline-flex"
          >
            <RiArrowLeftSLine className="size-5" aria-hidden="true" />
          </button>

          <div
            ref={scrollerRef}
            className="portal-marquee min-w-0 flex-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <div className="portal-marquee-track gap-3">
              {items.map((item) => (
                <MarqueeTile key={`a-${item.key}`} item={item} />
              ))}
              {items.map((item) => (
                <div key={`b-${item.key}`} aria-hidden="true" className="portal-marquee-clone">
                  <MarqueeTile item={item} />
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            aria-label={isHi ? 'अगला साझेदार' : 'Scroll partners right'}
            onClick={() => nudge(1)}
            className="hidden size-9 shrink-0 cursor-pointer items-center justify-center border border-border-button-default bg-background-secondary-default text-text-secondary hover:border-portal-active hover:text-text-primary sm:inline-flex"
          >
            <RiArrowRightSLine className="size-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
