import type {Metadata} from 'next';
import Link from 'next/link';
import {
  RiArrowRightUpLine,
  RiDownloadLine,
  RiFileTextLine,
  RiPresentationLine,
  RiUserSettingsLine,
} from '@remixicon/react';
import {Accordion, AccordionItem} from '@/components/base/accordion/accordion';
import {ButtonLink} from '@/components/base/buttons/button';
import {BrandMark} from '@/components/shell/brand-mark';
import {SurfaceCard, ToneChip} from '@/components/ui/common';
import {SimpleCell, SimpleRow, SimpleTable} from '@/components/ui/simple-table';
import {DemoLoginsTable} from './demo-logins-table';
import {DEMO_SCRIPT, FEATURES, FILES, HOW_TO, SCREENS, WHO} from './pitch-content';

export const metadata: Metadata = {
  title: 'Handover Guide & Portal Logins — Ramgarh CSR Connect',
  description:
    'Updated District Handover Guide covering DC Sir, District CSR Nodal Officer, IT Administrator, and CSR Corporate Partner logins (PVUNL, CCL, Dayal Steels), remittance approval flows, and official data.',
  robots: {index: false, follow: false, nocache: true},
};

const QUICK_LINKS = [
  {href: '#summary', label: 'Overview'},
  {href: '#logins', label: 'Active Logins'},
  {href: '#how-to', label: 'How to Use'},
  {href: '#screens', label: 'Screens & Media'},
  {href: '#script', label: '5-Min Walkthrough'},
] as const;

export default function PitchPage() {
  return (
    <div className="min-h-dvh bg-background-full text-text-primary">
      <header className="sticky top-0 z-30 border-b border-separator-border bg-background-primary-default/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-3">
          <Link href="/" className="flex items-center gap-2.5">
            <BrandMark size={28} />
            <span className="text-body-medium text-text-primary">Ramgarh CSR Connect</span>
            <ToneChip tone="info" label="Handover & Walkthrough Guide" />
          </Link>
          <nav aria-label="Guide sections" className="hidden items-center gap-5 lg:flex">
            {QUICK_LINKS.map((q) => (
              <a
                key={q.href}
                href={q.href}
                className="text-body-2-regular text-text-secondary transition-colors hover:text-text-primary"
              >
                {q.label}
              </a>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <ButtonLink href="/login" variant="primary" size="small" trailingIcon={RiArrowRightUpLine}>
              Portal Login
            </ButtonLink>
            <ButtonLink href="/" variant="secondary" size="small" trailingIcon={RiArrowRightUpLine}>
              Public Portal
            </ButtonLink>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-14 px-5 py-10">
        {/* Hero */}
        <section className="grid gap-8 border border-border-button-default bg-background-primary-default p-6 lg:grid-cols-12 lg:items-center lg:p-8">
          <div className="space-y-4 lg:col-span-7">
            <p className="text-caption-1-semibold uppercase tracking-wide text-accent-600">
              Ramgarh District CSR Coordination Portal · Handover Brief
            </p>
            <h1 className="text-title-1-medium text-text-primary">
              Streamlined 4-role CSR governance, partner fund remittance tracking, and official Ramgarh district analytics.
            </h1>
            <p className="text-body-regular text-text-secondary">
              Up-to-date operational kit matching the live codebase: transparent official CSR portfolio (19 Sheet2 works &amp; PSU vs Non-PSU receipts), plus active logins for{' '}
              <strong className="font-medium text-text-primary">DC Sir</strong>,{' '}
              <strong className="font-medium text-text-primary">District CSR Nodal Officer</strong>,{' '}
              <strong className="font-medium text-text-primary">IT Administrator</strong>, and{' '}
              <strong className="font-medium text-text-primary">CSR Corporate Partners (PVUNL, CCL, Dayal Steels)</strong>.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              <ButtonLink href="#logins" variant="primary" trailingIcon={RiUserSettingsLine}>
                View All Active Logins
              </ButtonLink>
              <ButtonLink href="/login" variant="secondary" trailingIcon={RiArrowRightUpLine}>
                Sign In at /login
              </ButtonLink>
              <ButtonLink href="/corporate/funds" variant="secondary" trailingIcon={RiArrowRightUpLine}>
                Partner Funds (/corporate/funds)
              </ButtonLink>
              <ButtonLink
                href={FILES.conceptNote}
                variant="ghost"
                trailingIcon={RiDownloadLine}
                target="_blank"
                rel="noopener noreferrer"
              >
                Concept Note (.docx)
              </ButtonLink>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="border border-border-button-default bg-background-secondary-default">
              <video
                src={FILES.pitchVideo}
                poster="/refdjksvbhdvhvdbbfdvsb/pitch-poster.jpg"
                controls
                preload="metadata"
                playsInline
                className="aspect-video w-full bg-background-tertiary-default object-cover"
              >
                <track kind="captions" src={FILES.pitchCaptions} srcLang="en" label="English captions" default />
              </video>
              <div className="flex items-center justify-between border-t border-separator-border px-3 py-2">
                <span className="text-caption-1-semibold text-text-secondary">
                  Platform Pitch Video Overview
                </span>
                <a
                  href={FILES.deck}
                  download
                  className="inline-flex items-center gap-1 text-caption-1-semibold text-accent-600 hover:underline"
                >
                  <RiPresentationLine className="size-4" aria-hidden />
                  Slide Deck (.pptx)
                </a>
              </div>
            </div>
          </div>
        </section>

        {/* Summary & Architecture */}
        <section id="summary" className="scroll-mt-20 space-y-6">
          <div className="space-y-1.5">
            <h2 className="text-title-2-medium text-text-primary">Current Platform Capabilities &amp; Architecture</h2>
            <p className="text-body-2-regular text-text-secondary">
              CSR companies log remittances with UTR &amp; bank receipts on /corporate/funds while the Nodal Officer approves/credits the District Passbook, DC Sir inspects live Recharts analytics, and IT Admin curates Gallery, Success Stories &amp; News PDFs.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {WHO.map((w) => (
              <SurfaceCard
                key={w.title}
                className="rounded-none border border-border-button-default bg-background-primary-default p-4 shadow-none"
              >
                <h3 className="text-headline-medium text-text-primary">{w.title}</h3>
                <p className="mt-1.5 text-body-2-regular text-text-secondary">{w.line}</p>
              </SurfaceCard>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <Link
                key={f.title}
                href={f.href}
                className="group flex flex-col justify-between border border-border-button-default bg-background-primary-default p-4 transition-colors hover:border-border-button-hover hover:bg-background-secondary-default"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-headline-medium text-text-primary">{f.title}</h3>
                    <RiArrowRightUpLine
                      className="size-4 shrink-0 text-foreground-icon-tertiary transition-colors group-hover:text-text-primary"
                      aria-hidden
                    />
                  </div>
                  <p className="mt-1.5 text-body-2-regular text-text-secondary">{f.line}</p>
                </div>
                <p className="mt-3 font-mono text-caption-2-regular text-accent-600">{f.href}</p>
              </Link>
            ))}
          </div>
        </section>

        {/* Active Logins */}
        <section id="logins" className="scroll-mt-20 space-y-4">
          <div className="space-y-1">
            <h2 className="text-title-2-medium text-text-primary">
              Active Login Roles & Credentials
            </h2>
            <p className="text-body-2-regular text-text-secondary">
              Four active login roles (DC Sir, District CSR Nodal Officer, IT Administrator, and CSR Corporate Partners) alongside the unauthenticated public window at{' '}
              <code className="font-mono text-text-primary">/</code>.
            </p>
          </div>
          <DemoLoginsTable />
        </section>

        {/* How to Use by Role */}
        <section id="how-to" className="scroll-mt-20 space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1">
              <h2 className="text-title-2-medium text-text-primary">How to Use — Step-by-Step by Role</h2>
              <p className="text-body-2-regular text-text-secondary">
                Practical workflow steps for CSR Partners, DC Sir, District CSR Nodal Officer, IT Administrator, and public visitors.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <ButtonLink href="/guide" variant="ghost" size="small" trailingIcon={RiArrowRightUpLine}>
                Full Help & FAQs (/guide)
              </ButtonLink>
              <ButtonLink
                href={FILES.blueprint}
                variant="secondary"
                size="small"
                trailingIcon={RiFileTextLine}
                target="_blank"
                rel="noopener noreferrer"
              >
                Technical Blueprint PDF
              </ButtonLink>
            </div>
          </div>

          <div className="border border-border-button-default bg-background-primary-default px-4">
            <Accordion variant="divided" indicator="chevron" defaultExpandedKeys={['corporate-guide', 'dc-guide', 'nodal-guide']}>
              {HOW_TO.map((guide) => (
                <AccordionItem
                  key={guide.id}
                  id={guide.id}
                  title={guide.role}
                  description={`${guide.login} — ${guide.summary}`}
                >
                  <ol className="list-decimal space-y-2 ps-5 pt-1 text-body-2-regular text-text-secondary">
                    {guide.steps.map((step) => (
                      <li key={step} className="leading-relaxed">
                        {step}
                      </li>
                    ))}
                  </ol>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>

        {/* Screens & Walkthrough Media */}
        <section id="screens" className="scroll-mt-20 space-y-6">
          <div className="space-y-1">
            <h2 className="text-title-2-medium text-text-primary">Reference Screens & Walkthrough Clips</h2>
            <p className="text-body-2-regular text-text-secondary">
              Recorded walkthrough clips and interface previews bundled with the handover package.
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="border border-border-button-default bg-background-primary-default">
              <video
                src={FILES.howToVideo}
                poster="/refdjksvbhdvhvdbbfdvsb/howto-poster.jpg"
                controls
                preload="metadata"
                playsInline
                className="aspect-video w-full bg-background-tertiary-default object-cover"
              />
              <div className="flex items-center justify-between border-t border-separator-border px-4 py-2.5">
                <span className="text-body-2-medium text-text-primary">How-to-Use Walkthrough</span>
                <span className="text-caption-2-regular text-text-tertiary">Portal flow clip</span>
              </div>
            </div>

            <div className="border border-border-button-default bg-background-primary-default">
              <video
                src={FILES.explainerVideo}
                poster="/refdjksvbhdvhvdbbfdvsb/explainer-poster.jpg"
                controls
                preload="metadata"
                playsInline
                className="aspect-video w-full bg-background-tertiary-default object-cover"
              />
              <div className="flex items-center justify-between border-t border-separator-border px-4 py-2.5">
                <span className="text-body-2-medium text-text-primary">District Governance Explainer</span>
                <span className="text-caption-2-regular text-text-tertiary">Overview clip</span>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {SCREENS.map((s) => (
              <figure
                key={s.src}
                className="overflow-hidden border border-border-button-default bg-background-primary-default"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.src} alt={s.caption} className="aspect-video w-full object-cover" />
                <figcaption className="border-t border-separator-border px-3 py-2 text-caption-1-regular text-text-secondary">
                  {s.caption}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* 5-Minute Walkthrough Script */}
        <section id="script" className="scroll-mt-20 space-y-4">
          <div className="space-y-1">
            <h2 className="text-title-2-medium text-text-primary">5-Minute Handover & Review Script</h2>
            <p className="text-body-2-regular text-text-secondary">
              Suggested order when demonstrating the portal to DC Sir, CSR partners, or the district Nodal team.
            </p>
          </div>
          <SimpleTable
            ariaLabel="Five minute portal demonstration sequence"
            headers={['Time', 'Focus Area', 'Talking Points & Live Screens']}
          >
            {DEMO_SCRIPT.map((row) => (
              <SimpleRow key={row.time}>
                <SimpleCell className="whitespace-nowrap font-mono text-caption-1-semibold text-accent-600">
                  {row.time}
                </SimpleCell>
                <SimpleCell className="whitespace-nowrap text-body-2-medium text-text-primary">
                  {row.move}
                </SimpleCell>
                <SimpleCell className="text-body-2-regular text-text-secondary">{row.say}</SimpleCell>
              </SimpleRow>
            ))}
          </SimpleTable>
        </section>
      </main>
    </div>
  );
}
