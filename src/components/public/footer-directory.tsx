'use client';

import Link from 'next/link';
import {RiExternalLinkLine} from '@remixicon/react';
import {Accordion, AccordionItem} from '@/components/base/accordion/accordion';
import {Tab, TabList, TabPanel, Tabs} from '@/components/base/tabs/tabs';

export interface FooterGroup {
  id: string;
  title: string;
  links: Array<{label: string; href: string; external?: boolean}>;
}

function FooterLinkList({links}: {links: FooterGroup['links']}) {
  return (
    <ul className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-2">
      {links.map((l) => (
        <li key={l.href}>
          {l.external ? (
            <a
              href={l.href}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-body-2-regular text-text-secondary transition-colors hover:text-text-primary"
            >
              <span>{l.label}</span>
              <RiExternalLinkLine className="size-3.5 text-foreground-icon-tertiary" aria-hidden />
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
      <div className="hidden sm:block">
        <Tabs defaultSelectedKey={groups[0]?.id}>
          <TabList aria-label="Footer directory">
            {groups.map((g) => (
              <Tab key={g.id} id={g.id}>
                {g.title}
              </Tab>
            ))}
          </TabList>
          {groups.map((g) => (
            <TabPanel key={g.id} id={g.id}>
              <div className="pt-2">
                <FooterLinkList links={g.links} />
              </div>
            </TabPanel>
          ))}
        </Tabs>
      </div>

      <div className="sm:hidden">
        <Accordion variant="divided" defaultExpandedKeys={[groups[0]?.id ?? '']}>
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
