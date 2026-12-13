import type {Metadata} from 'next';
import Link from 'next/link';
import {Accordion, AccordionItem} from '@/components/base/accordion/accordion';
import {Chip} from '@/components/base/badges/chip';
import {ButtonLink} from '@/components/base/buttons/button';
import {Kbd} from '@/components/base/kbd/kbd';
import {getActor} from '@/server/authz';
import {homeForRole} from '@/server/rbac';
import {BrandMark} from '@/components/shell/brand-mark';
import {GuideHost} from '@/components/guide/guide-host';
import {OpenGuideButton} from '@/components/guide/open-guide-button';
import {SurfaceCard} from '@/components/ui/common';
import {FAQ, GLOSSARY, LIFECYCLE, ROLE_GUIDES, SHORTCUTS} from '@/components/guide/guide-content';
import type {Role} from '@/server/db/schema';
import {buildPageMetadata} from '@/lib/seo';
import {enSeo} from '@/lib/i18n/seo.en';

export function generateMetadata(): Metadata {
  const seo = buildPageMetadata({path: '/guide', title: enSeo.guide.title, description: enSeo.guide.description, locale: 'en'});
  return {...seo, alternates: {canonical: '/guide'}, openGraph: {...seo.openGraph, alternateLocale: undefined}};
}

const ROLE_ORDER: Role[] = [
  'PUBLIC',
  'CORPORATE_USER',
  'IMPLEMENTING_AGENCY_USER',
  'DEPARTMENT_SUBMITTER',
  'DEPARTMENT_REVIEWER',
  'DISTRICT_CSR_NODAL_OFFICER',
  'COMPETENT_AUTHORITY',
  'SYSTEM_ADMIN',
  'AUDITOR_READ_ONLY',
];

const anchor = (r: Role) => `role-${r.toLowerCase().replace(/_/g, '-')}`;

export default async function GuidePage() {
  const actor = await getActor();
  const role: Role = actor?.role ?? 'PUBLIC';

  return (
    <div className="min-h-dvh bg-background-full text-text-primary">
      <header className="sticky top-0 z-40 border-b border-separator-border bg-background-full/90 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <BrandMark size={28} />
            <div>
              <div className="text-body-medium font-semibold text-text-primary">Ramgarh CSR Connect</div>
              <div className="text-caption-1-regular text-text-tertiary">Portal guide</div>
            </div>
          </Link>
          <div className="flex items-center gap-2">
            <ButtonLink href="/projects" variant="ghost" size="small">
              Explore projects
            </ButtonLink>
            <ButtonLink href={actor ? homeForRole(actor.role) : '/login'} variant="primary" size="small">
              {actor ? 'My workspace' : 'Sign in'}
            </ButtonLink>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-8 sm:px-6">
        <div className="flex flex-col items-start gap-3">
          <Chip color="cyan" variant="caption">
            Help centre
          </Chip>
          <h1 className="text-title-1-semibold text-text-primary sm:text-3xl">How to use Ramgarh CSR Connect</h1>
          <p className="max-w-3xl text-body-regular text-text-secondary">
            A guide for everyone who uses the portal — residents, companies, implementing agencies, line departments and the district team. Read your
            role’s steps below, or take the interactive tour.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <OpenGuideButton label={actor ? 'Take the tour for my role' : 'Take the interactive tour'} variant="primary" />
            <ButtonLink href="#lifecycle" variant="secondary" size="small">
              See the project lifecycle
            </ButtonLink>
            <ButtonLink href="#faq" variant="ghost" size="small">
              Frequently asked questions
            </ButtonLink>
          </div>
        </div>

        <section className="flex flex-col gap-3">
          <h2 className="text-title-2-semibold text-text-primary">Choose your role</h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {ROLE_ORDER.map((r) => (
              <a
                key={r}
                href={`#${anchor(r)}`}
                className="flex flex-col gap-1 rounded-3xl border border-border-button-default bg-background-primary-default p-4 transition-colors hover:border-border-button-hover hover:bg-background-secondary-default"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-body-medium font-semibold text-text-primary">{ROLE_GUIDES[r].title}</span>
                  {r === role && actor ? (
                    <Chip variant="caption" color="lime">
                      Your role
                    </Chip>
                  ) : null}
                </div>
                <p className="text-body-2-regular text-text-secondary">{ROLE_GUIDES[r].summary}</p>
              </a>
            ))}
          </div>
        </section>

        <SurfaceCard tone="muted" padding="lg">
          <div className="flex flex-col gap-4">
            <h2 id="lifecycle" className="text-title-2-semibold text-text-primary">
              The project lifecycle
            </h2>
            <p className="text-body-regular text-text-secondary">
              Every project follows the same accountable path. Each step is recorded with who acted, when, why, and under which reference. An
              approval for listing is never the same as a CSR partnership.
            </p>
            <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {LIFECYCLE.map((l, i) => (
                <li key={l.stage} className="rounded-2xl border border-border-button-default bg-background-primary-default p-3.5">
                  <div className="font-mono text-caption-1-semibold text-accent-600">0{i + 1}</div>
                  <div className="text-body-medium font-semibold text-text-primary">
                    {l.stage} — {l.who}
                  </div>
                  <p className="mt-1 text-caption-1-regular text-text-secondary">{l.what}</p>
                </li>
              ))}
            </ol>
          </div>
        </SurfaceCard>

        <section className="flex flex-col gap-5">
          <h2 className="text-title-2-semibold text-text-primary">Step-by-step by role</h2>
          {ROLE_ORDER.map((r) => {
            const g = ROLE_GUIDES[r];
            return (
              <SurfaceCard key={r}>
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 id={anchor(r)} className="text-title-3-semibold text-text-primary">
                      {g.title}
                    </h3>
                    {r === role && actor ? (
                      <Chip variant="caption" color="lime">
                        Your role
                      </Chip>
                    ) : null}
                  </div>
                  <p className="text-body-2-regular text-text-secondary">{g.summary}</p>
                  <ol className="divide-y divide-separator-border">
                    {g.steps.slice(1).map((s, idx) => (
                      <li key={s.title} className="flex flex-wrap items-start justify-between gap-3 py-3">
                        <div className="flex min-w-0 flex-1 gap-3">
                          <span className="font-mono text-caption-1-semibold text-text-tertiary">{idx + 1}.</span>
                          <div>
                            <div className="text-body-medium text-text-primary">{s.title}</div>
                            <p className="text-body-2-regular text-text-secondary">{s.body}</p>
                          </div>
                        </div>
                        {s.href && (r === 'PUBLIC' || r === role) ? (
                          <ButtonLink href={s.href} variant="secondary" size="small">
                            {s.cta ?? 'Open'}
                          </ButtonLink>
                        ) : null}
                      </li>
                    ))}
                  </ol>
                </div>
              </SurfaceCard>
            );
          })}
        </section>

        <div className="grid grid-cols-1 items-start gap-8 border-t border-separator-border pt-8 lg:grid-cols-12">
          <div className="flex flex-col gap-3 lg:col-span-6">
            <h2 id="glossary" className="text-title-2-semibold text-text-primary">
              Glossary
            </h2>
            <dl className="divide-y divide-separator-border rounded-3xl border border-border-button-default bg-background-primary-default p-4">
              {GLOSSARY.map((g) => (
                <div key={g.term} className="py-3 first:pt-1 last:pb-1">
                  <dt className="text-body-medium font-semibold text-text-primary">{g.term}</dt>
                  <dd className="mt-0.5 text-body-2-regular text-text-secondary">{g.definition}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="flex flex-col gap-5 lg:col-span-6">
            <div className="flex flex-col gap-3">
              <h2 id="faq" className="text-title-2-semibold text-text-primary">
                Frequently asked questions
              </h2>
              <Accordion variant="separated" defaultExpandedKeys={[FAQ[0]?.q ?? '']}>
                {FAQ.map((f) => (
                  <AccordionItem key={f.q} id={f.q} title={f.q}>
                    <p className="text-body-2-regular text-text-secondary">{f.a}</p>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>

            <div className="flex flex-col gap-2">
              <h2 id="shortcuts" className="text-title-3-semibold text-text-primary">
                Keyboard shortcuts
              </h2>
              <SurfaceCard padding="sm">
                <ul className="divide-y divide-separator-border">
                  {SHORTCUTS.map((s) => (
                    <li key={s.keys} className="flex items-center justify-between gap-2 px-2 py-2 text-body-2-regular">
                      <span className="text-text-secondary">{s.label}</span>
                      <Kbd>{s.keys}</Kbd>
                    </li>
                  ))}
                </ul>
              </SurfaceCard>
            </div>

            <SurfaceCard tone="muted">
              <div className="flex flex-col gap-2">
                <div className="text-body-medium font-semibold text-text-primary">Still need help?</div>
                <p className="text-body-2-regular text-text-secondary">
                  Write to the district team through the contact page. Tell us your role and the page you were on.
                </p>
                <div>
                  <ButtonLink href="/contact" variant="secondary" size="small">
                    Contact the district team
                  </ButtonLink>
                </div>
              </div>
            </SurfaceCard>
          </div>
        </div>
      </main>
      <GuideHost role={role} autoOpen={false} />
    </div>
  );
}
