'use client';

import {useT} from '@/lib/i18n/client';

/**
 * Demonstration notice shown above every page while demo data is loaded.
 * Kept to one line so it informs without pushing the page down; the short
 * form on phones still states both facts (illustrative data, not official).
 */
export function DemoStrip() {
  const t = useT();
  return (
    <div className="demo-strip" role="note" aria-label={t.demoStrip.ariaLabel}>
      <strong>{t.demoStrip.title}</strong>
      <span className="demo-strip-full">{t.demoStrip.full}</span>
      <span className="demo-strip-short">{t.demoStrip.short}</span>
    </div>
  );
}
