'use client';

import {ButtonLink} from '@/components/base/buttons/button';
import {Chip} from '@/components/base/badges/chip';
import {Accordion, AccordionItem} from '@/components/base/accordion/accordion';
import {Tab, TabList, TabPanel, Tabs} from '@/components/base/tabs/tabs';
import {SurfaceCard} from '@/components/ui/common';

export interface RoleGuideTabItem {
  roleKey: string;
  shortLabel: string;
  title: string;
  summary: string;
  isCurrent: boolean;
  steps: Array<{title: string; body: string; href?: string; cta?: string}>;
}

export function RoleGuideTabs({
  roles,
  defaultRoleKey,
}: {
  roles: RoleGuideTabItem[];
  defaultRoleKey: string;
}) {
  return (
    <Tabs defaultSelectedKey={defaultRoleKey}>
      <div className="overflow-x-auto pb-1">
        <TabList aria-label="Choose role guide">
          {roles.map((r) => (
            <Tab key={r.roleKey} id={r.roleKey}>
              {r.shortLabel}
            </Tab>
          ))}
        </TabList>
      </div>
      {roles.map((g) => (
        <TabPanel key={g.roleKey} id={g.roleKey}>
          <SurfaceCard>
            <div className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-title-3-semibold text-text-primary">{g.title}</h3>
                {g.isCurrent ? (
                  <Chip variant="caption" color="lime">
                    Your role
                  </Chip>
                ) : null}
              </div>
              <p className="text-body-2-regular text-text-secondary">{g.summary}</p>
              <ol className="divide-y divide-separator-border">
                {g.steps.map((s, idx) => (
                  <li key={s.title} className="flex flex-wrap items-start justify-between gap-3 py-3">
                    <div className="flex min-w-0 flex-1 gap-3">
                      <span className="font-mono text-caption-1-semibold text-accent-600">{String(idx + 1).padStart(2, '0')}</span>
                      <div>
                        <div className="text-body-medium text-text-primary">{s.title}</div>
                        <p className="text-body-2-regular text-text-secondary">{s.body}</p>
                      </div>
                    </div>
                    {s.href ? (
                      <ButtonLink href={s.href} variant="secondary" size="small">
                        {s.cta ?? 'Open'}
                      </ButtonLink>
                    ) : null}
                  </li>
                ))}
              </ol>
            </div>
          </SurfaceCard>
        </TabPanel>
      ))}
    </Tabs>
  );
}

export function GlossaryAccordion({items}: {items: ReadonlyArray<{readonly term: string; readonly definition: string}>}) {
  return (
    <Accordion variant="separated" defaultExpandedKeys={[items[0]?.term ?? '']}>
      {items.map((g) => (
        <AccordionItem key={g.term} id={g.term} title={g.term}>
          <p className="text-body-2-regular text-text-secondary">{g.definition}</p>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
