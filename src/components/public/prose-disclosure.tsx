'use client';

import type {ReactNode} from 'react';
import {Accordion, AccordionItem} from '@/components/base/accordion/accordion';

export interface ProseDisclosureItem {
  id: string;
  heading: string;
  preview?: string;
  paragraphs?: ReactNode[];
  bullets?: Array<{label: string; description?: string}>;
}

export function ProseDisclosure({items}: {items: ProseDisclosureItem[]}) {
  if (items.length === 0) return null;
  const firstId = items[0]!.id;

  return (
    <div className="flex flex-col gap-5">
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {items.slice(0, 3).map((item, idx) => (
          <div
            key={item.id}
            className="flex flex-col gap-1 rounded-2xl border border-border-button-default bg-background-secondary-default px-4 py-3"
          >
            <span className="font-mono text-caption-1-semibold text-accent-600">{String(idx + 1).padStart(2, '0')}</span>
            <span className="text-body-2-semibold text-text-primary">{item.heading}</span>
            {item.preview ? <span className="line-clamp-2 text-caption-1-regular text-text-secondary">{item.preview}</span> : null}
          </div>
        ))}
      </div>

      <Accordion variant="separated" defaultExpandedKeys={[firstId]}>
        {items.map((item) => (
          <AccordionItem key={item.id} id={item.id} title={item.heading}>
            <div className="flex max-w-3xl flex-col gap-3">
              {item.paragraphs?.map((p, i) => (
                <p key={i} className="text-body-regular leading-relaxed text-text-secondary">
                  {p}
                </p>
              ))}
              {item.bullets && item.bullets.length > 0 ? (
                <ul className="flex flex-col gap-2 border-s-2 border-separator-border ps-4">
                  {item.bullets.map((b) => (
                    <li key={b.label} className="flex flex-col gap-0.5">
                      <span className="text-body-medium text-text-primary">{b.label}</span>
                      {b.description ? <span className="text-body-2-regular text-text-secondary">{b.description}</span> : null}
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}
