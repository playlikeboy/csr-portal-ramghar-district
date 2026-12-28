import Link from 'next/link';
import {RiArrowRightLine} from '@remixicon/react';
import {Illustration} from '@/components/illustrations';
import type {Dict} from '@/lib/i18n/dictionaries';

const SCENES = {
  projects: '/illustrations/scenes/projects-sites.svg',
  news: '/illustrations/scenes/reports-files.svg',
  gallery: '/illustrations/scenes/gallery-photos.svg',
  stories: '/illustrations/scenes/stories-people.svg',
  awards: '/illustrations/scenes/about-growth.svg',
} as const;

const LINKS = [
  {key: 'map', href: '/map'},
  {key: 'schemes', href: '/schemes'},
  {key: 'partners', href: '/partners'},
  {key: 'contact', href: '/contact'},
] as const;

type Props = {
  kind: keyof typeof SCENES;
  t: Dict;
  /** The page this is on, so the panel does not link back to it. */
  currentPath?: string;
};

/** Stands in for a whole page or section that has no published records, with useful places to go instead. */
export function NothingYet({kind, t, currentPath}: Props) {
  const c = t.explore.nothingYet;
  const links = LINKS.filter((link) => link.href !== currentPath);
  return (
    <section className="overflow-hidden border border-border-button-default bg-background-primary-default shadow-xs">
      <div className="grid grid-cols-1 md:grid-cols-[1.15fr_1fr]">
        <div className="flex flex-col justify-center gap-3 bg-linear-to-br from-portal-navy to-portal-panel-header px-6 py-8 text-portal-navy-foreground sm:px-10 sm:py-12">
          <h2 className="font-display text-title-1-semibold text-balance">{c[kind].title}</h2>
          <p className="max-w-md text-body-regular text-portal-navy-foreground/90">{c[kind].text}</p>
        </div>
        <Illustration src={SCENES[kind]} width={640} height={400} className="h-48 w-full object-cover object-bottom md:h-full md:max-h-80" />
      </div>
      <nav aria-label={c.linksLabel}>
        <ul className="flex flex-col divide-y divide-separator-border border-t border-separator-border sm:flex-row sm:divide-x sm:divide-y-0">
          {links.map((link) => (
            <li key={link.key} className="min-w-0 flex-1">
              <Link
                href={link.href}
                className="group flex h-full items-center justify-between gap-3 px-5 py-4 text-body-2-semibold text-text-primary transition-colors outline-none hover:bg-portal-surface-tint hover:text-portal-active focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:ring-inset"
              >
                <span className="min-w-0">{c.links[link.key]}</span>
                <RiArrowRightLine
                  className="size-4 shrink-0 text-portal-active transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none"
                  aria-hidden
                />
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </section>
  );
}
