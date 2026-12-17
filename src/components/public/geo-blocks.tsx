import {RiExternalLinkLine} from '@remixicon/react';
import {PortalPanel} from '@/components/ui/common';
import type {Dict} from '@/lib/i18n/dictionaries';

/** Short, quotable "What is Ramgarh CSR Connect?" answer, rendered on the server (home and About). */
export function DefinitionBlock({t, footnote}: {t: Dict; footnote?: string}) {
  return (
    <div className="flex max-w-3xl flex-col gap-2">
      <h2 className="text-title-3-semibold text-text-primary">{t.seo.definitionTitle}</h2>
      <p className="text-body-regular leading-relaxed text-text-primary">{t.seo.definition}</p>
      {footnote ? <p className="text-caption-1-regular text-text-tertiary">{footnote}</p> : null}
    </div>
  );
}

/** Question-style answers with official sources. */
export function CsrAnswers({t}: {t: Dict}) {
  const s = t.seo;
  return (
    <PortalPanel title={s.qa[0]?.q ?? s.definitionTitle} padding="lg">
      <div className="flex max-w-3xl flex-col gap-6">
        {s.qa.map((item) => (
          <div key={item.q} className="flex flex-col gap-2">
            <h2 className="text-title-3-semibold text-text-primary">{item.q}</h2>
            {item.a.map((para) => (
              <p key={para} className="text-body-regular leading-relaxed text-text-secondary">
                {para}
              </p>
            ))}
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-2 border-t border-separator-border pt-4 text-body-2-regular text-text-tertiary">
          <span>{s.sourcesLabel}</span>
          <a
            href="https://www.mca.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-portal-active hover:underline"
          >
            <span>{s.sourceAct}</span>
            <RiExternalLinkLine className="size-3.5" aria-hidden />
          </a>
          <span>·</span>
          <a
            href="https://www.csr.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-portal-active hover:underline"
          >
            <span>{s.sourcePortal}</span>
            <RiExternalLinkLine className="size-3.5" aria-hidden />
          </a>
        </div>
      </div>
    </PortalPanel>
  );
}
