'use client';

import {useRef} from 'react';
import Link from 'next/link';
import {RiArrowLeftSLine, RiArrowRightSLine, RiBuilding2Line, RiTeamLine} from '@remixicon/react';
import type {Locale} from '@/lib/i18n/config';
import type {Dict} from '@/lib/i18n/dictionaries';
import type {getVerifiedPartnerOrgs} from '@/server/services/public';

export type VerifiedPartnerOrg = Awaited<ReturnType<typeof getVerifiedPartnerOrgs>>[number];

const TONES = [
  'bg-accent-50 text-accent-700 border-accent-200 dark:bg-accent-950/50 dark:text-accent-300 dark:border-accent-800',
  'bg-status-lime-background/50 text-status-lime-text border-border-button-default',
  'bg-status-orange-background/50 text-status-orange-text border-border-button-default',
  'bg-background-secondary-default text-text-primary border-border-button-default',
] as const;

function monogram(name: string): string {
  const words = name
    .replace(/\(.*?\)/g, '')
    .trim()
    .split(/\s+/)
    .filter((w) => !['and', 'of', 'the', 'pvt', 'ltd', 'limited', '&'].includes(w.toLowerCase()));
  return (words.slice(0, 2).map((w) => w[0]?.toUpperCase() ?? '').join('') || name.slice(0, 2).toUpperCase() || 'CS');
}

function LogoCard({org, idx, typeLabel}: {org: VerifiedPartnerOrg; idx: number; typeLabel: string}) {
  const tone = TONES[idx % TONES.length];
  return (
    <Link
      href={`/projects?org=${encodeURIComponent(org.id)}`}
      className="flex min-w-[230px] shrink-0 items-center gap-3 rounded-xl border border-border-button-default bg-background-primary-default px-4 py-2.5 shadow-2xs transition-colors hover:border-portal-active"
    >
      <span className={`relative flex size-10 shrink-0 items-center justify-center rounded-xl border font-display text-body-2-semibold font-bold ${tone}`}>
        {monogram(org.name)}
        <span className="absolute -end-1 -bottom-1 flex size-4 items-center justify-center rounded-full border border-border-button-default bg-background-primary-default text-foreground-icon-secondary">
          {org.kind === 'CORPORATE' ? <RiBuilding2Line className="size-2.5" aria-hidden="true" /> : <RiTeamLine className="size-2.5" aria-hidden="true" />}
        </span>
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="max-w-[160px] truncate text-body-2-medium font-semibold text-text-primary">{org.name}</span>
        <span className="text-caption-1-regular text-text-tertiary">{typeLabel}</span>
      </span>
    </Link>
  );
}

/**
 * Horizontal CSR partners logo marquee strip (like csr.gov.in bottom partner strip).
 */
export function PartnerLogosMarquee({
  partners,
  t,
  locale,
}: {
  partners: VerifiedPartnerOrg[];
  t: Dict;
  locale: Locale;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const isHi = locale === 'hi';
  const typeLabels = t.orgTypes as Record<string, string>;

  if (partners.length === 0) return null;

  const nudge = (dir: -1 | 1) => {
    scrollerRef.current?.scrollBy({left: dir * 280, behavior: 'smooth'});
  };

  return (
    <section
      aria-label={isHi ? 'पंजीकृत CSR साझेदार' : 'Verified CSR Partners'}
      className="border-t border-separator-border bg-background-primary-default py-6"
    >
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-3 px-4 sm:px-6">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-body-medium font-semibold uppercase tracking-wide text-text-secondary">
            {isHi ? 'CSR साझेदार एवं कार्यान्वयन एजेंसियाँ' : 'CSR Partners & Implementing Agencies'}
          </h2>
          <Link href="/partners" className="text-caption-1-semibold text-accent-600 hover:underline">
            {isHi ? 'सभी देखें →' : 'View all →'}
          </Link>
        </div>

        <div className="relative flex items-center gap-2">
          <button
            type="button"
            aria-label={isHi ? 'पिछला साझेदार' : 'Scroll partners left'}
            onClick={() => nudge(-1)}
            className="hidden size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border-button-default bg-background-secondary-default text-text-secondary hover:text-text-primary sm:inline-flex"
          >
            <RiArrowLeftSLine className="size-5" aria-hidden="true" />
          </button>

          <div
            ref={scrollerRef}
            className="portal-marquee min-w-0 flex-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            <div className="portal-marquee-track gap-4">
              {partners.map((org, idx) => (
                <LogoCard
                  key={`a-${org.id}`}
                  org={org}
                  idx={idx}
                  typeLabel={typeLabels[org.organizationType] ?? org.organizationType}
                />
              ))}
              {partners.map((org, idx) => (
                <div key={`b-${org.id}`} aria-hidden="true" className="portal-marquee-clone">
                  <LogoCard
                    org={org}
                    idx={idx}
                    typeLabel={typeLabels[org.organizationType] ?? org.organizationType}
                  />
                </div>
              ))}
            </div>
          </div>

          <button
            type="button"
            aria-label={isHi ? 'अगला साझेदार' : 'Scroll partners right'}
            onClick={() => nudge(1)}
            className="hidden size-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border-button-default bg-background-secondary-default text-text-secondary hover:text-text-primary sm:inline-flex"
          >
            <RiArrowRightSLine className="size-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
