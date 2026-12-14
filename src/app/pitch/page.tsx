import type {Metadata} from 'next';
import Image from 'next/image';
import Link from 'next/link';
import {Accordion, AccordionItem} from '@/components/base/accordion/accordion';
import {ButtonLink} from '@/components/base/buttons/button';
import {Chip} from '@/components/base/badges/chip';
import {BrandMark} from '@/components/shell/brand-mark';
import {AlertBanner, SurfaceCard} from '@/components/ui/common';
import {DemoLoginsTable} from './demo-logins-table';
import {
  ASKS,
  BUILDER_ROLE,
  COSTS,
  DEMO_PASSWORD,
  DEMO_SCRIPT,
  FEATURES,
  FILES,
  HOW_STEPS,
  HOW_TO,
  LIVE_DEMO_URL,
  MONEY,
  PROBLEMS,
  SOLUTION_STEPS,
  TIMELINE,
  WHO,
  WHY,
  OUTCOME_LEAD,
  OUTCOMES,
  OUTCOME_CLOSE,
} from './pitch-content';

export const metadata: Metadata = {
  title: 'Pitch kit',
  description: 'Concept note, presentation, videos, demo logins and how-to guides for Ramgarh CSR Connect.',
  robots: {index: false, follow: false, nocache: true},
};

const SCREENS = [
  {src: '/pitch/screens/home.png', alt: 'Public home page with district figures', caption: 'Public home page'},
  {src: '/pitch/screens/projects-filters.png', alt: 'Project directory filtered by sector', caption: 'Project bank with filters'},
  {src: '/pitch/screens/map.png', alt: 'District project map', caption: 'District map'},
  {src: '/pitch/screens/admin-dashboard.png', alt: 'Command centre for the CSR nodal officer', caption: 'Command centre (nodal officer)'},
  {src: '/pitch/screens/admin-analytics.png', alt: 'Analytics explorer with drill-down', caption: 'Analytics and drill-down'},
  {src: '/pitch/screens/admin-reports.png', alt: 'Reports page with PDF, Excel and CSV downloads', caption: 'Reports: PDF, Excel, CSV'},
];

function SectionTitle({kicker, title, id}: {kicker: string; title: string; id: string}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-caption-1-semibold uppercase tracking-widest text-accent-600">{kicker}</span>
      <h2 id={id} className="text-title-1-semibold text-text-primary">
        {title}
      </h2>
    </div>
  );
}

export default function PitchPage() {
  return (
    <div className="min-h-dvh bg-background-full text-text-primary">
      <header className="sticky top-0 z-40 border-b border-separator-border bg-background-full/90 backdrop-blur-md">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <BrandMark size={28} />
            <div>
              <div className="text-body-medium font-semibold text-text-primary">Ramgarh CSR Connect</div>
              <div className="text-caption-1-regular text-text-tertiary">Pitch kit</div>
            </div>
          </Link>
          <div className="flex items-center gap-2">
            <ButtonLink href={FILES.conceptNote} target="_blank" variant="ghost" size="small">
              Concept note (PDF)
            </ButtonLink>
            <ButtonLink href="/login" variant="primary" size="small">
              Sign in
            </ButtonLink>
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap gap-2">
            <Chip variant="caption" color="cyan">
              Concept note for the Deputy Commissioner, Ramgarh
            </Chip>
            <Chip variant="caption" color="orange">
              Illustrative demo
            </Chip>
          </div>
          <h1 className="text-4xl font-semibold tracking-tight text-text-primary">Ramgarh CSR Connect</h1>
          <p className="max-w-3xl text-body-regular leading-relaxed text-text-secondary">
            One place to plan, fund, track and show every CSR project in Ramgarh district. Departments list their needs, companies fund them, NGOs
            report the work, and everyone — including the public — can see the money and the results.
          </p>
          <p className="text-body-regular text-text-primary">
            Prepared by <strong>Shaswat Raj</strong>, developer of Ramgarh CSR Connect.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <ButtonLink href="/login?demo=dc" variant="primary">
              Quick Sign In as DC Sir
            </ButtonLink>
            <ButtonLink href={FILES.conceptNote} target="_blank" variant="secondary">
              Download concept note (PDF)
            </ButtonLink>
            <ButtonLink href={FILES.deck} variant="secondary">
              Download presentation (PPTX)
            </ButtonLink>
            <ButtonLink href={FILES.blueprint} variant="secondary">
              Download blueprint (PDF)
            </ButtonLink>
            <ButtonLink href="#videos" variant="ghost">
              Watch the videos
            </ButtonLink>
            <ButtonLink href="#logins" variant="ghost">
              Demo logins
            </ButtonLink>
          </div>
          <p className="text-body-2-regular text-text-tertiary">
            Live demo:{' '}
            <a href={LIVE_DEMO_URL} target="_blank" rel="noopener noreferrer" className="text-accent-600 underline">
              {LIVE_DEMO_URL.replace('https://', '')}
            </a>
          </p>
        </div>

        <AlertBanner
          tone="warning"
          title="Illustrative demo — not an official district system"
          description="All projects, companies, amounts and people in the demo are made-up sample data. Nothing here means the district or any government body has approved, endorsed or used the portal. The cost is a proposal for discussion."
        />

        <section className="flex flex-col gap-4">
          <SectionTitle kicker="Watch" title="Three short videos" id="videos" />
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            <SurfaceCard>
              <div className="flex flex-col gap-3">
                <video poster="/pitch/pitch-poster.jpg" controls preload="metadata" playsInline className="w-full rounded-2xl bg-neutral-950" aria-label="Pitch film, about 1 minute 50 seconds">
                  <source src={FILES.pitchVideo} type="video/mp4" />
                  <track kind="captions" src={FILES.pitchCaptions} srcLang="en" label="English" default />
                </video>
                <div>
                  <div className="text-body-medium font-semibold">Pitch film · about 1 min 50 s</div>
                  <p className="text-body-2-regular text-text-secondary">The problem, the platform, who does what, and what the district gets. English captions included.</p>
                </div>
              </div>
            </SurfaceCard>
            <SurfaceCard>
              <div className="flex flex-col gap-3">
                <video poster="/pitch/howto-poster.jpg" controls preload="metadata" playsInline className="w-full rounded-2xl bg-neutral-950" aria-label="How to use the portal, about 3 and a half minutes">
                  <source src={FILES.howToVideo} type="video/mp4" />
                </video>
                <div>
                  <div className="text-body-medium font-semibold">How to use the portal · about 3½ min</div>
                  <p className="text-body-2-regular text-text-secondary">A 14-step walkthrough recorded on the live demo site.</p>
                </div>
              </div>
            </SurfaceCard>
            <SurfaceCard>
              <div className="flex flex-col gap-3">
                <video poster="/pitch/explainer-poster.jpg" controls preload="metadata" playsInline className="w-full rounded-2xl bg-neutral-950" aria-label="Explainer video, about 4 minutes">
                  <source src={FILES.explainerVideo} type="video/mp4" />
                </video>
                <div>
                  <div className="text-body-medium font-semibold">Explainer · about 4 min</div>
                  <p className="text-body-2-regular text-text-secondary">The full story in pictures: the problem, the platform, money tracking, cost and the ask.</p>
                </div>
              </div>
            </SurfaceCard>
          </div>
          <p className="text-caption-1-regular text-text-tertiary">The pitch film and walkthrough use AI-generated voiceovers. All videos use sample data.</p>
        </section>

        <section className="flex flex-col gap-3">
          <SectionTitle kicker="Concept note · 1" title="What is CSR?" id="csr" />
          <p className="text-body-regular leading-relaxed text-text-secondary">
            CSR means <strong className="text-text-primary">Corporate Social Responsibility</strong>. Under Section 135 of the Companies Act, 2013,
            larger companies must spend at least 2% of their average net profit (of the last three years) on social work. The kinds of work allowed are
            listed in Schedule VII of the Act — for example education, health, drinking water, sanitation, livelihoods, environment and rural
            development. Company CSR data is published on the MCA National CSR Portal.
          </p>
        </section>

        <section className="flex flex-col gap-4">
          <SectionTitle kicker="Concept note · 2" title="The problem" id="problem" />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PROBLEMS.map((p) => (
              <SurfaceCard key={p.title}>
                <div className="flex flex-col gap-1.5">
                  <div className="text-headline-medium text-text-primary">{p.title}</div>
                  <p className="text-body-2-regular text-text-secondary">{p.body}</p>
                </div>
              </SurfaceCard>
            ))}
          </div>
        </section>

        <SurfaceCard tone="muted" padding="lg">
          <div className="flex flex-col gap-4">
            <SectionTitle kicker="Concept note · 3" title="The solution: one portal for the whole district" id="solution" />
            <p className="text-body-regular text-text-secondary">
              Ramgarh CSR Connect is a website (web portal) for the district. It brings departments, companies, NGOs and the district office onto one
              system. A working version is live today on demo data.
            </p>
            <ol className="divide-y divide-separator-border">
              {SOLUTION_STEPS.map((step, idx) => (
                <li key={step} className="flex gap-3 py-2.5 text-body-regular text-text-primary">
                  <span className="font-mono text-caption-1-semibold text-accent-600">0{idx + 1}</span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
          </div>
        </SurfaceCard>

        <section className="flex flex-col gap-4">
          <SectionTitle kicker="Concept note · 4" title="What the portal does" id="features" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <SurfaceCard key={f.title}>
                <div className="flex flex-col gap-1">
                  <div className="text-body-medium font-semibold text-text-primary">{f.title}</div>
                  <p className="text-body-2-regular text-text-secondary">{f.body}</p>
                </div>
              </SurfaceCard>
            ))}
          </div>
        </section>

        <SurfaceCard tone="muted" padding="lg">
          <div className="flex flex-col gap-4">
            <SectionTitle kicker="Concept note · 5" title="It monitors CSR spending and makes CSR data transparent" id="transparency" />
            <p className="text-body-regular text-text-secondary">
              For every project the portal keeps four money figures separate, so nothing is mixed up or counted twice:
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {MONEY.map((m) => (
                <SurfaceCard key={m.label}>
                  <div className="flex flex-col gap-1">
                    <div className="text-title-3-semibold text-accent-600">{m.label}</div>
                    <p className="text-body-2-regular text-text-secondary">{m.body}</p>
                  </div>
                </SurfaceCard>
              ))}
            </div>
            <ul className="list-disc space-y-1.5 ps-5 text-body-2-regular text-text-secondary">
              <li>Public transparency: anyone can see published projects, where they are, their stage, and the money committed, released, spent and verified — and download the data.</li>
              <li>Early warning: late milestones and delayed projects are flagged on the district dashboard.</li>
              <li>No money handling: no funds pass through the portal. It only records and shows what was agreed and reported.</li>
            </ul>
          </div>
        </SurfaceCard>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <SurfaceCard>
            <div className="flex flex-col gap-3">
              <SectionTitle kicker="Concept note · 6" title="Easy to host" id="hosting" />
              <ul className="list-disc space-y-1.5 ps-5 text-body-2-regular text-text-secondary">
                <li>On the district’s own server — NIC, the state data centre, or any Linux server with Docker and PostgreSQL. Data stays with the district.</li>
                <li>Or on cloud — for a fast start, with daily backups.</li>
                <li>The district owns all data and code in both cases.</li>
              </ul>
            </div>
          </SurfaceCard>
          <SurfaceCard>
            <div className="flex flex-col gap-3">
              <SectionTitle kicker="Concept note · 7" title="Why do this" id="why" />
              <ul className="list-disc space-y-1.5 ps-5 text-body-2-regular text-text-secondary">
                {WHY.map((w) => (
                  <li key={w.title}>
                    <strong className="text-text-primary">{w.title}</strong> — {w.body}
                  </li>
                ))}
              </ul>
            </div>
          </SurfaceCard>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <SurfaceCard>
            <div className="flex flex-col gap-3">
              <SectionTitle kicker="Concept note · 8" title="How we will do it" id="how" />
              <ol className="divide-y divide-separator-border">
                {HOW_STEPS.map((s, idx) => (
                  <li key={s} className="flex gap-2.5 py-2 text-body-2-regular text-text-secondary">
                    <span className="font-mono font-semibold text-text-tertiary">{idx + 1}.</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ol>
            </div>
          </SurfaceCard>
          <SurfaceCard>
            <div className="flex flex-col gap-3">
              <SectionTitle kicker="Concept note · 9" title="Who does what" id="who" />
              <ul className="divide-y divide-separator-border">
                {WHO.map((w) => (
                  <li key={w.who} className="py-2">
                    <div className="text-body-medium font-semibold text-text-primary">{w.who}</div>
                    <div className="text-body-2-regular text-text-secondary">{w.role}</div>
                  </li>
                ))}
              </ul>
            </div>
          </SurfaceCard>
        </div>

        <SurfaceCard tone="muted" padding="lg">
          <div className="flex flex-col gap-4">
            <SectionTitle kicker="Concept note · 10" title="Freelancer's role" id="builder" />
            <p className="text-body-regular text-text-secondary">
              The freelancer, Shaswat Raj, built Ramgarh CSR Connect and will be the one point of contact from start to handover.
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {BUILDER_ROLE.map((b) => (
                <SurfaceCard key={b.title}>
                  <div className="text-body-medium font-semibold text-text-primary">{b.title}</div>
                  <p className="mt-1 text-body-2-regular text-text-secondary">{b.body}</p>
                </SurfaceCard>
              ))}
            </div>
          </div>
        </SurfaceCard>

        <section className="flex flex-col gap-4">
          <SectionTitle kicker="Concept note · 11" title="Timeline — go-live in 6 to 8 weeks" id="timeline" />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {TIMELINE.map((t) => (
              <SurfaceCard key={t.weeks}>
                <div className="text-headline-medium text-accent-600">{t.weeks}</div>
                <p className="mt-1 text-body-2-regular text-text-secondary">{t.work}</p>
              </SurfaceCard>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-3">
          <SectionTitle kicker="Concept note · 12" title="Cost" id="cost" />
          <div>
            <Chip variant="caption" color="yellow">
              Proposal for discussion
            </Chip>
          </div>
          <SurfaceCard>
            <ul className="divide-y divide-separator-border">
              {COSTS.map((c) => (
                <li key={c.item} className="flex flex-col gap-1 py-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-headline-medium text-text-primary">{c.item}</span>
                    <span className="font-mono text-headline-medium font-semibold text-accent-600">{c.amount}</span>
                  </div>
                  <p className="text-body-2-regular text-text-secondary">{c.detail}</p>
                </li>
              ))}
            </ul>
          </SurfaceCard>
        </section>

        <SurfaceCard tone="muted" padding="lg">
          <div className="flex flex-col gap-4">
            <SectionTitle kicker="Concept note · 13" title="Outcome — what Ramgarh gains" id="outcome" />
            <p className="text-body-regular text-text-primary">{OUTCOME_LEAD}</p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {OUTCOMES.map((o) => (
                <SurfaceCard key={o.title}>
                  <div className="text-body-medium font-semibold text-text-primary">{o.title}</div>
                  <p className="mt-1 text-body-2-regular text-text-secondary">{o.body}</p>
                </SurfaceCard>
              ))}
            </div>
            <p className="text-body-2-regular text-text-secondary">{OUTCOME_CLOSE}</p>
          </div>
        </SurfaceCard>

        <SurfaceCard tone="muted" padding="lg">
          <div className="flex flex-col gap-3">
            <SectionTitle kicker="Concept note · 14" title="What we ask today" id="ask" />
            <ol className="list-decimal space-y-2 ps-5 text-body-regular text-text-primary">
              {ASKS.map((a) => (
                <li key={a}>{a}</li>
              ))}
            </ol>
          </div>
        </SurfaceCard>

        <section className="flex flex-col gap-4">
          <SectionTitle kicker="See it" title="Screens from the working portal" id="screens" />
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {SCREENS.map((s) => (
              <SurfaceCard key={s.src} padding="sm">
                <div className="flex flex-col gap-2">
                  <Image src={s.src} alt={s.alt} width={1440} height={900} className="h-auto w-full rounded-2xl border border-separator-border" />
                  <span className="px-1 text-caption-1-medium text-text-secondary">{s.caption}</span>
                </div>
              </SurfaceCard>
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-4 border-t border-separator-border pt-8">
          <SectionTitle kicker="Try it" title="Demo logins" id="logins" />
          <SurfaceCard tone="muted" padding="md">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-body-medium font-semibold text-text-primary">DC Sir Executive Login (1-Click Pre-Fill)</span>
                  <Chip variant="caption" color="purple">
                    /dc Workspace
                  </Chip>
                </div>
                <p className="text-body-2-regular text-text-secondary">
                  Account: <code className="font-mono text-text-primary">authority@demo.ramgarh-csr.in</code> · Password:{' '}
                  <code className="rounded bg-background-primary-default px-1.5 py-0.5 font-mono text-text-primary">{DEMO_PASSWORD}</code>
                </p>
              </div>
              <ButtonLink href="/login?demo=dc" variant="primary" size="small">
                Open DC Sir Sign In
              </ButtonLink>
            </div>
          </SurfaceCard>
          <p className="text-body-regular text-text-secondary">
            Click any role below to open{' '}
            <Link href="/login" className="font-medium text-accent-600 hover:underline">
              Sign in
            </Link>{' '}
            with its credentials pre-filled automatically.
          </p>
          <DemoLoginsTable />
          <p className="text-caption-1-regular text-text-tertiary">
            These accounts exist only in the demo database. They will never be created on a real district server.
          </p>
        </section>

        <section className="flex flex-col gap-4">
          <SectionTitle kicker="Learn it" title="How to use the portal, role by role" id="how-to" />
          <Accordion variant="separated" defaultExpandedKeys={[HOW_TO.find((x) => x.id === 'authority')?.id ?? '']}>
            {HOW_TO.map((r) => (
              <AccordionItem key={r.id} id={r.id} title={`${r.title} (${r.login})`}>
                <ol className="list-decimal space-y-1 ps-5 text-body-2-regular text-text-secondary">
                  {r.steps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
              </AccordionItem>
            ))}
          </Accordion>
        </section>

        <SurfaceCard tone="muted" padding="lg">
          <div className="flex flex-col gap-4">
            <SectionTitle kicker="Present it" title="5-minute demo script" id="demo-script" />
            <p className="text-body-regular text-text-secondary">
              Follow these steps live in front of the Deputy Commissioner. Keep the laptop signed out at the start.
            </p>
            <ul className="divide-y divide-separator-border">
              {DEMO_SCRIPT.map((b) => (
                <li key={b.time} className="flex flex-col gap-1 py-3 sm:flex-row sm:items-start sm:gap-4">
                  <div className="shrink-0">
                    <Chip variant="caption" color="cyan">
                      {b.time}
                    </Chip>
                  </div>
                  <div>
                    <div className="text-body-medium font-semibold text-text-primary">{b.title}</div>
                    <div className="text-body-2-regular text-text-secondary">Do: {b.do}</div>
                    <div className="text-body-2-regular text-text-secondary">Say: “{b.say}”</div>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </SurfaceCard>

        <p className="text-caption-1-regular text-text-tertiary">
          Illustrative demo — not an official district system. Demo data is not real. No endorsement by the district or any government body is
          claimed. Prepared by Shaswat Raj.
        </p>
      </main>
    </div>
  );
}
