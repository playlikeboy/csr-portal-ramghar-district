'use client';

import Link from 'next/link';
import {RiExternalLinkLine} from '@remixicon/react';
import {Accordion, AccordionItem} from '@/components/base/accordion/accordion';

export interface FooterGroup {
  id: string;
  title: string;
  links: Array<{label: string; href: string; external?: boolean}>;
}

function FooterLinkList({links}: {links: FooterGroup['links']}) {
  return (
    <ul className="flex flex-col gap-2">
      {links.map((l) => (
        <li key={l.href}>
          {l.external ? (
            <a
              href={l.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-body-2-regular text-text-secondary transition-colors hover:text-text-primary hover:underline"
            >
              <span>{l.label}</span>
              <RiExternalLinkLine className="size-3.5 shrink-0 text-foreground-icon-tertiary" aria-hidden />
            </a>
          ) : (
            <Link href={l.href} className="text-body-2-regular text-text-secondary transition-colors hover:text-text-primary hover:underline">
              {l.label}
            </Link>
          )}
        </li>
      ))}
    </ul>
  );
}

export function FooterDirectory({groups}: {groups: FooterGroup[]}) {
  return (
    <>
      <div className="hidden gap-6 sm:grid sm:grid-cols-3">
        {groups.map((g) => (
          <nav key={g.id} aria-label={g.title} className="flex flex-col gap-2.5">
            <h3 className="text-caption-1-semibold uppercase tracking-wide text-text-primary">{g.title}</h3>
            <FooterLinkList links={g.links} />
          </nav>
        ))}
      </div>

      <div className="sm:hidden">
        <Accordion variant="divided" defaultExpandedKeys={groups.map((g) => g.id)}>
          {groups.map((g) => (
            <AccordionItem key={g.id} id={g.id} title={g.title}>
              <FooterLinkList links={g.links} />
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </>
  );
}
