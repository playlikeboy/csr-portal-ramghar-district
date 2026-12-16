'use client';

import Link from 'next/link';
import {RiExternalLinkLine} from '@remixicon/react';

export interface FooterGroup {
  id: string;
  title: string;
  links: Array<{label: string; href: string; external?: boolean}>;
}

export function FooterDirectory({groups}: {groups: FooterGroup[]}) {
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
      {groups.map((g) => (
        <nav key={g.id} aria-label={g.title} className="flex flex-col gap-2.5">
          <h3 className="text-caption-1-semibold uppercase tracking-wide text-portal-navy-foreground">{g.title}</h3>
          <ul className="flex flex-col gap-1.5">
            {g.links.map((l) => (
              <li key={l.href}>
                {l.external ? (
                  <a
                    href={l.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-body-2-regular text-portal-navy-foreground/80 transition-colors hover:text-portal-navy-foreground hover:underline"
                  >
                    <span>{l.label}</span>
                    <RiExternalLinkLine className="size-3.5 shrink-0 opacity-75" aria-hidden="true" />
                  </a>
                ) : (
                  <Link
                    href={l.href}
                    className="text-body-2-regular text-portal-navy-foreground/80 transition-colors hover:text-portal-navy-foreground hover:underline"
                  >
                    {l.label}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </nav>
      ))}
    </div>
  );
}
