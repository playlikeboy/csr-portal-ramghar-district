'use client';

import {RiInformationLine} from '@remixicon/react';
import {useT} from '@/lib/i18n/client';
import {Chip} from '@/components/base/badges/chip';

/**
 * Demonstration notice shown above workspace pages while demo data is loaded.
 */
export function DemoStrip() {
  const t = useT();
  return (
    <div
      role="note"
      aria-label={t.demoStrip.ariaLabel}
      className="flex flex-wrap items-center gap-2 rounded-2xl border border-border-button-default bg-background-secondary-default px-3.5 py-2 text-body-2-regular text-text-secondary"
    >
      <RiInformationLine className="size-4 shrink-0 text-status-orange-text" aria-hidden />
      <Chip variant="caption" color="orange">
        {t.demoStrip.title}
      </Chip>
      <span className="hidden sm:inline">{t.demoStrip.full}</span>
      <span className="sm:hidden">{t.demoStrip.short}</span>
    </div>
  );
}
