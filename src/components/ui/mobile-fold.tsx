'use client';

import type {ReactNode} from 'react';
import {useSearchParams} from 'next/navigation';
import {Accordion, AccordionItem} from '@/components/base/accordion/accordion';

const VIEW_KEYS = new Set(['page', 'view', 'tab', 'dim', 'path', 'sort', 'measure', 'chart']);

/**
 * Collapses long filter bars on narrow mobile viewports while staying open when filters are active,
 * and stays expanded on md+ screens.
 */
export function MobileFold({label = 'Search and filters', children}: {label?: string; children: ReactNode}) {
  const sp = useSearchParams();
  const active = [...sp.keys()].filter((k) => !VIEW_KEYS.has(k)).length;
  const heading = active > 0 ? `${label} · ${active} applied` : label;

  return (
    <>
      <div className="md:hidden">
        <Accordion variant="separated" defaultExpandedKeys={active > 0 ? ['filters'] : []}>
          <AccordionItem id="filters" title={heading}>
            {children}
          </AccordionItem>
        </Accordion>
      </div>
      <div className="hidden md:block">{children}</div>
    </>
  );
}
