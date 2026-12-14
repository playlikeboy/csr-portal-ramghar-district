import Link from 'next/link';
import {RiArrowRightLine, RiBuilding2Line, RiShieldCheckLine, RiTeamLine} from '@remixicon/react';
import {ButtonLink} from '@/components/base/buttons/button';
import {Chip} from '@/components/base/badges/chip';
import type {Locale} from '@/lib/i18n/config';
import type {Dict} from '@/lib/i18n/dictionaries';
import type {getVerifiedPartnerOrgs} from '@/server/services/public';

export type VerifiedPartnerOrg = Awaited<ReturnType<typeof getVerifiedPartnerOrgs>>[number];

const COPY = {
  en: {
    eyebrow: 'CSR PARTNERS & AGENCIES',
    title: 'Verified CSR Partners & Implementing Agencies',
    subtitle:
      'Companies, public sector undertakings, and implementing agencies registered on the district portal. Verification confirms identity and registration records only.',
    viewAll: 'View all partners',
    register: 'Register organization',
    demo: 'DEMO',
    projectCount: '{n} projects',
    noProjects: 'Active partner',
    note: 'Displaying verified organizations from the portal registry. Listing does not imply government endorsement or committed funding.',
    empty: 'Verified CSR partners and implementing agencies will appear here once approved by the District CSR Cell.',
  },
  hi: {
    eyebrow: 'CSR साझेदार और एजेंसियाँ',
    title: 'सत्यापित CSR साझेदार और कार्यान्वयन एजेंसियाँ',
    subtitle:
      'ज़िला पोर्टल पर पंजीकृत कंपनियाँ, सार्वजनिक उपक्रम और कार्यान्वयन एजेंसियाँ। सत्यापन केवल पहचान और पंजीकरण दस्तावेज़ों की पुष्टि करता है।',
    viewAll: 'सभी साझेदार देखें',
    register: 'संस्था पंजीकृत करें',
    demo: 'डेमो',
    projectCount: '{n} परियोजनाएँ',
    noProjects: 'सक्रिय साझेदार',
    note: 'पोर्टल रजिस्टर से सत्यापित संस्थाएँ दिखाई जा रही हैं। सूची में होने का अर्थ सरकारी समर्थन या धनराशि का वादा नहीं है।',
    empty: 'ज़िला CSR प्रकोष्ठ द्वारा स्वीकृति के बाद सत्यापित CSR साझेदार और कार्यान्वयन एजेंसियाँ यहाँ दिखेंगी।',
  },
} as const;

const LOGO_TONES = [
  'bg-accent-50 text-accent-700 border-accent-200 dark:bg-accent-950/50 dark:text-accent-300 dark:border-accent-800',
  'bg-status-lime-background/50 text-status-lime-text border-border-button-default',
  'bg-status-orange-background/50 text-status-orange-text border-border-button-default',
  'bg-background-secondary-default text-text-primary border-border-button-default',
] as const;

function getMonogram(name: string): string {
  const words = name
    .replace(/\(.*?\)/g, '')
    .trim()
    .split(/\s+/)
    .filter((w) => !['and', 'of', 'the', 'pvt', 'ltd', 'limited', '&'].includes(w.toLowerCase()));
  const initials = words
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');
  return initials || name.slice(0, 2).toUpperCase() || 'CS';
}

function PartnerLogoEmblem({
  name,
  kind,
  index,
}: {
  name: string;
  kind: string;
  index: number;
}) {
  const monogram = getMonogram(name);
  const tone = LOGO_TONES[index % LOGO_TONES.length];
  const isCorporate = kind === 'CORPORATE';

  return (
    <div
      aria-hidden="true"
      className={`relative flex size-12 shrink-0 items-center justify-center rounded-2xl border font-display text-body-medium font-bold tracking-tight ${tone}`}
    >
      <span>{monogram}</span>
      <span className="absolute -end-1 -bottom-1 flex size-5 items-center justify-center rounded-full border border-border-button-default bg-background-primary-default text-foreground-icon-secondary shadow-2xs">
        {isCorporate ? <RiBuilding2Line className="size-3" /> : <RiTeamLine className="size-3" />}
      </span>
    </div>
  );
}

/**
 * CSR Partner logos & verified partner showcase section for the public landing page.
 */
export function PartnerLogosStrip({
  partners,
  projectCounts,
  t,
  locale,
}: {
  partners: VerifiedPartnerOrg[];
  projectCounts: Record<string, number>;
  t: Dict;
  locale: Locale;
}) {
  const c = COPY[locale];
  const typeLabel = t.orgTypes as Record<string, string>;

  return (
    <section
      aria-labelledby="partner-logos-title"
      className="border-t border-separator-border bg-background-primary-default px-4 py-12 sm:px-6"
    >
      <div className="mx-auto flex w-full max-w-[1240px] flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <header className="flex max-w-2xl flex-col gap-2">
            <p className="text-caption-1-semibold uppercase tracking-widest text-accent-600">{c.eyebrow}</p>
            <h2 id="partner-logos-title" className="text-title-1-semibold text-text-primary">
              {c.title}
            </h2>
            <p className="text-body-regular text-text-secondary">{c.subtitle}</p>
          </header>

          <div className="flex flex-wrap items-center gap-2">
            <ButtonLink href="/partners" variant="secondary" size="small">
              <span className="inline-flex items-center gap-1.5">
                <span>{c.viewAll}</span>
                <RiArrowRightLine className="size-4 shrink-0" aria-hidden="true" />
              </span>
            </ButtonLink>
            <ButtonLink href="/register" variant="primary" size="small">
              {c.register}
            </ButtonLink>
          </div>
        </div>

        {partners.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-border-button-default bg-background-secondary-default p-6 text-body-regular text-text-secondary">
            {c.empty}
          </div>
        ) : (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {partners.map((org, idx) => {
              const count = projectCounts[org.id] ?? 0;
              const label = typeLabel[org.organizationType] ?? org.organizationType;
              return (
                <li key={org.id}>
                  <Link
                    href={count > 0 ? `/projects?org=${encodeURIComponent(org.id)}` : '/partners'}
                    className="group flex h-full items-center gap-4 rounded-3xl border border-border-button-default bg-background-secondary-default p-4 transition-colors hover:border-border-button-hover hover:bg-background-secondary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-border-focus-ring"
                  >
                    <PartnerLogoEmblem name={org.name} kind={org.kind} index={idx} />
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <strong className="truncate text-body-medium font-semibold text-text-primary group-hover:text-accent-600">
                          {org.name}
                        </strong>
                        {org.isDemo ? (
                          <Chip color="orange" variant="caption">
                            {c.demo}
                          </Chip>
                        ) : null}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-caption-1-regular text-text-secondary">
                        <span className="inline-flex items-center gap-1">
                          <RiShieldCheckLine className="size-3.5 shrink-0 text-status-lime-text" aria-hidden="true" />
                          <span>{label}</span>
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {count > 0 ? c.projectCount.replace('{n}', String(count)) : c.noProjects}
                        </span>
                      </div>
                    </div>
                    <RiArrowRightLine className="size-4 shrink-0 text-foreground-icon-tertiary transition-transform group-hover:translate-x-0.5 group-hover:text-accent-600" aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}

        <p className="text-caption-1-regular text-text-tertiary">{c.note}</p>
      </div>
    </section>
  );
}
