import type {Metadata} from 'next';
import Image from 'next/image';
import {AppShell} from '@astryxdesign/core/AppShell';
import {TopNav, TopNavHeading} from '@astryxdesign/core/TopNav';
import {Layout, LayoutContent} from '@astryxdesign/core/Layout';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Card} from '@astryxdesign/core/Card';
import {Button} from '@astryxdesign/core/Button';
import {Badge} from '@astryxdesign/core/Badge';
import {Banner} from '@astryxdesign/core/Banner';
import {Divider} from '@astryxdesign/core/Divider';
import {Section} from '@astryxdesign/core/Section';
import {List, ListItem} from '@astryxdesign/core/List';
import {Code} from '@astryxdesign/core/Code';
import {Link} from '@astryxdesign/core/Link';
import {BrandMark} from '@/components/shell/brand-mark';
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

/**
 * Hidden presenter kit for the meeting with the Deputy Commissioner.
 * Not linked from navigation, footer, guide or home page. Public, but not indexed.
 */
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
    <VStack gap={1}>
      <Text type="label" color="accent">
        {kicker}
      </Text>
      <Heading level={2} type="display-3" id={id}>
        {title}
      </Heading>
    </VStack>
  );
}

const videoStyle = {width: '100%', height: 'auto', display: 'block', borderRadius: 'var(--radius-element)', background: 'var(--color-background-inverted)'} as const;

export default function PitchPage() {
  return (
    <AppShell
      height="auto"
      variant="surface"
      topNav={
        <TopNav
          heading={<TopNavHeading logo={<BrandMark size={28} />} heading="Ramgarh CSR Connect" subheading="Pitch kit" headingHref="/" />}
          endContent={
            <HStack gap={2}>
              <Button href={FILES.conceptNote} label="Concept note (PDF)" variant="ghost" target="_blank" />
              <Button href="/login" label="Sign in" variant="primary" />
            </HStack>
          }
        />
      }>
      <Layout
        height="auto"
        contentWidth={1120}
        content={
          <LayoutContent padding={6} isScrollable={false}>
            <VStack gap={10}>
              {/* ── Hero ── */}
              <VStack gap={4}>
                <HStack gap={2} wrap="wrap">
                  <Badge variant="teal" label="Concept note for the Deputy Commissioner, Ramgarh" />
                  <Badge variant="orange" label="Illustrative demo" />
                </HStack>
                <Heading level={1} type="display-1">
                  Ramgarh CSR Connect
                </Heading>
                <Text type="large" color="secondary" as="p">
                  One place to plan, fund, track and show every CSR project in Ramgarh district. Departments list their needs, companies fund them, NGOs report the work, and everyone — including the public — can see the money and the results.
                </Text>
                <Text as="p">
                  Prepared by <Text type="inherit" weight="semibold">Shaswat Raj</Text>, developer of Ramgarh CSR Connect.
                </Text>
                <HStack gap={2} wrap="wrap">
                  <Button href={FILES.conceptNote} label="Download concept note (PDF)" variant="primary" size="lg" target="_blank" />
                  <Button href={FILES.deck} label="Download presentation (PPTX)" size="lg" />
                  <Button href={FILES.blueprint} label="Download blueprint (PDF)" size="lg" />
                  <Button href="#videos" label="Watch the videos" variant="ghost" size="lg" />
                  <Button href="#logins" label="Demo logins" variant="ghost" size="lg" />
                </HStack>
                <Text type="supporting" as="p">
                  Live demo: <Link href={LIVE_DEMO_URL} isExternalLink>{LIVE_DEMO_URL.replace('https://', '')}</Link>
                </Text>
              </VStack>

              <Banner
                status="warning"
                title="Illustrative demo — not an official district system"
                description="All projects, companies, amounts and people in the demo are made-up sample data. Nothing here means the district or any government body has approved, endorsed or used the portal. The cost is a proposal for discussion."
              />

              {/* ── Videos ── */}
              <VStack gap={4}>
                <SectionTitle kicker="Watch" title="Three short videos" id="videos" />
                <Grid columns={{minWidth: 320, repeat: 'fit'}} gap={6} align="start">
                  <Card>
                    <VStack gap={3}>
                      <video poster="/pitch/pitch-poster.jpg" controls preload="metadata" playsInline style={videoStyle} aria-label="Pitch film, about 1 minute 50 seconds">
                        <source src={FILES.pitchVideo} type="video/mp4" />
                        <track kind="captions" src={FILES.pitchCaptions} srcLang="en" label="English" default />
                      </video>
                      <VStack gap={1}>
                        <Text weight="semibold">Pitch film · about 1 min 50 s</Text>
                        <Text type="supporting">The problem, the platform, who does what, and what the district gets. English captions included.</Text>
                      </VStack>
                    </VStack>
                  </Card>
                  <Card>
                    <VStack gap={3}>
                      <video poster="/pitch/howto-poster.jpg" controls preload="metadata" playsInline style={videoStyle} aria-label="How to use the portal, about 3 and a half minutes">
                        <source src={FILES.howToVideo} type="video/mp4" />
                      </video>
                      <VStack gap={1}>
                        <Text weight="semibold">How to use the portal · about 3½ min</Text>
                        <Text type="supporting">A 14-step walkthrough recorded on the live demo site.</Text>
                      </VStack>
                    </VStack>
                  </Card>
                  <Card>
                    <VStack gap={3}>
                      <video poster="/pitch/explainer-poster.jpg" controls preload="metadata" playsInline style={videoStyle} aria-label="Explainer video, about 4 minutes">
                        <source src={FILES.explainerVideo} type="video/mp4" />
                      </video>
                      <VStack gap={1}>
                        <Text weight="semibold">Explainer · about 4 min</Text>
                        <Text type="supporting">The full story in pictures: the problem, the platform, money tracking, cost and the ask.</Text>
                      </VStack>
                    </VStack>
                  </Card>
                </Grid>
                <Text type="supporting" as="p">
                  The pitch film and walkthrough use AI-generated voiceovers. All videos use sample data.
                </Text>
              </VStack>

              <Divider />

              {/* ── Concept note ── */}
              <VStack gap={4}>
                <SectionTitle kicker="Concept note · 1" title="What is CSR?" id="csr" />
                <Text as="p" type="large">
                  CSR means <Text type="inherit" weight="semibold">Corporate Social Responsibility</Text>. Under Section 135 of the Companies Act, 2013, larger companies must spend at least 2% of their average net profit (of the last three years) on social work. The kinds of work allowed are listed in Schedule VII of the Act — for example education, health, drinking water, sanitation, livelihoods, environment and rural development. Company CSR data is published on the MCA National CSR Portal.
                </Text>
              </VStack>

              <VStack gap={4}>
                <SectionTitle kicker="Concept note · 2" title="The problem" id="problem" />
                <Grid columns={{minWidth: 240, repeat: 'fit'}} gap={4}>
                  {PROBLEMS.map((p) => (
                    <Card key={p.title}>
                      <VStack gap={1}>
                        <Text weight="semibold" size="lg">
                          {p.title}
                        </Text>
                        <Text color="secondary">{p.body}</Text>
                      </VStack>
                    </Card>
                  ))}
                </Grid>
              </VStack>

              <Section variant="muted" padding={6}>
                <VStack gap={4}>
                  <SectionTitle kicker="Concept note · 3" title="The solution: one portal for the whole district" id="solution" />
                  <Text as="p" color="secondary">
                    Ramgarh CSR Connect is a website (web portal) for the district. It brings departments, companies, NGOs and the district office onto one system. A working version is live today on demo data.
                  </Text>
                  <List listStyle="decimal" hasDividers>
                    {SOLUTION_STEPS.map((step) => (
                      <ListItem key={step} label={<Text size="lg">{step}</Text>} />
                    ))}
                  </List>
                </VStack>
              </Section>

              <VStack gap={4}>
                <SectionTitle kicker="Concept note · 4" title="What the portal does" id="features" />
                <Grid columns={{minWidth: 300, repeat: 'fit'}} gap={4}>
                  {FEATURES.map((f) => (
                    <Card key={f.title}>
                      <VStack gap={1}>
                        <Text weight="semibold">{f.title}</Text>
                        <Text type="supporting">{f.body}</Text>
                      </VStack>
                    </Card>
                  ))}
                </Grid>
              </VStack>

              <Section variant="muted" padding={6}>
                <VStack gap={4}>
                  <SectionTitle kicker="Concept note · 5" title="It monitors CSR spending and makes CSR data transparent" id="transparency" />
                  <Text as="p">For every project the portal keeps four money figures separate, so nothing is mixed up or counted twice:</Text>
                  <Grid columns={{minWidth: 200, repeat: 'fit'}} gap={3}>
                    {MONEY.map((m) => (
                      <Card key={m.label}>
                        <VStack gap={1}>
                          <Text weight="bold" size="xl" color="accent">
                            {m.label}
                          </Text>
                          <Text type="supporting">{m.body}</Text>
                        </VStack>
                      </Card>
                    ))}
                  </Grid>
                  <List listStyle="disc">
                    <ListItem label={<Text>Public transparency: anyone can see published projects, where they are, their stage, and the money committed, released, spent and verified — and download the data.</Text>} />
                    <ListItem label={<Text>Early warning: late milestones and delayed projects are flagged on the district dashboard.</Text>} />
                    <ListItem label={<Text>No money handling: no funds pass through the portal. It only records and shows what was agreed and reported.</Text>} />
                  </List>
                </VStack>
              </Section>

              <Grid columns={{minWidth: 320, repeat: 'fit'}} gap={6} align="start">
                <VStack gap={3}>
                  <SectionTitle kicker="Concept note · 6" title="Easy to host" id="hosting" />
                  <List listStyle="disc">
                    <ListItem label={<Text>On the district’s own server — NIC, the state data centre, or any Linux server with Docker and PostgreSQL. Data stays with the district.</Text>} />
                    <ListItem label={<Text>Or on cloud — for a fast start, with daily backups.</Text>} />
                    <ListItem label={<Text>The district owns all data and code in both cases.</Text>} />
                  </List>
                </VStack>
                <VStack gap={3}>
                  <SectionTitle kicker="Concept note · 7" title="Why do this" id="why" />
                  <List listStyle="disc">
                    {WHY.map((w) => (
                      <ListItem key={w.title} label={<Text><Text type="inherit" weight="semibold">{w.title}</Text> — {w.body}</Text>} />
                    ))}
                  </List>
                </VStack>
              </Grid>

              <Grid columns={{minWidth: 320, repeat: 'fit'}} gap={6} align="start">
                <VStack gap={3}>
                  <SectionTitle kicker="Concept note · 8" title="How we will do it" id="how" />
                  <List listStyle="decimal" hasDividers>
                    {HOW_STEPS.map((s) => (
                      <ListItem key={s} label={<Text>{s}</Text>} />
                    ))}
                  </List>
                </VStack>
                <VStack gap={3}>
                  <SectionTitle kicker="Concept note · 9" title="Who does what" id="who" />
                  <List hasDividers>
                    {WHO.map((w) => (
                      <ListItem key={w.who} label={<Text weight="semibold">{w.who}</Text>} description={<Text type="supporting">{w.role}</Text>} align="start" />
                    ))}
                  </List>
                </VStack>
              </Grid>

              <Section variant="muted" padding={6}>
                <VStack gap={4}>
                  <SectionTitle kicker="Concept note · 10" title="Freelancer's role" id="builder" />
                  <Text as="p" color="secondary">
                    The freelancer, Shaswat Raj, built Ramgarh CSR Connect and will be the one point of contact from start to handover.
                  </Text>
                  <Grid columns={{minWidth: 220, repeat: 'fit'}} gap={3}>
                    {BUILDER_ROLE.map((b) => (
                      <Card key={b.title}>
                        <VStack gap={1}>
                          <Text weight="semibold">{b.title}</Text>
                          <Text type="supporting">{b.body}</Text>
                        </VStack>
                      </Card>
                    ))}
                  </Grid>
                </VStack>
              </Section>

              <VStack gap={4}>
                <SectionTitle kicker="Concept note · 11" title="Timeline — go-live in 6 to 8 weeks" id="timeline" />
                <Grid columns={{minWidth: 220, repeat: 'fit'}} gap={3}>
                  {TIMELINE.map((t) => (
                    <Card key={t.weeks}>
                      <VStack gap={1}>
                        <Text weight="bold" color="accent" size="lg">
                          {t.weeks}
                        </Text>
                        <Text>{t.work}</Text>
                      </VStack>
                    </Card>
                  ))}
                </Grid>
              </VStack>

              <VStack gap={4}>
                <HStack gap={2} vAlign="center" wrap="wrap">
                  <SectionTitle kicker="Concept note · 12" title="Cost" id="cost" />
                </HStack>
                <Badge variant="yellow" label="Proposal for discussion" />
                <Card>
                  <List hasDividers>
                    {COSTS.map((c) => (
                      <ListItem
                        key={c.item}
                        align="start"
                        label={
                          <HStack gap={3} hAlign="between" wrap="wrap">
                            <Text weight="semibold" size="lg">
                              {c.item}
                            </Text>
                            <Text weight="bold" size="lg" color="accent">
                              {c.amount}
                            </Text>
                          </HStack>
                        }
                        description={<Text type="supporting">{c.detail}</Text>}
                      />
                    ))}
                  </List>
                </Card>
              </VStack>

              <Section variant="muted" padding={6}>
                <VStack gap={4}>
                  <SectionTitle kicker="Concept note · 13" title="Outcome — what Ramgarh gains" id="outcome" />
                  <Text as="p" size="lg">{OUTCOME_LEAD}</Text>
                  <Grid columns={{minWidth: 240, repeat: 'fit'}} gap={3}>
                    {OUTCOMES.map((o) => (
                      <Card key={o.title}>
                        <VStack gap={1}>
                          <Text weight="semibold">{o.title}</Text>
                          <Text type="supporting">{o.body}</Text>
                        </VStack>
                      </Card>
                    ))}
                  </Grid>
                  <Text as="p" color="secondary">{OUTCOME_CLOSE}</Text>
                </VStack>
              </Section>

              <Section variant="muted" padding={6}>
                <VStack gap={3}>
                  <SectionTitle kicker="Concept note · 14" title="What we ask today" id="ask" />
                  <List listStyle="decimal">
                    {ASKS.map((a) => (
                      <ListItem key={a} label={<Text size="lg">{a}</Text>} />
                    ))}
                  </List>
                </VStack>
              </Section>

              {/* ── Screens ── */}
              <VStack gap={4}>
                <SectionTitle kicker="See it" title="Screens from the working portal" id="screens" />
                <Grid columns={{minWidth: 320, repeat: 'fit'}} gap={4}>
                  {SCREENS.map((s) => (
                    <Card key={s.src} padding={2}>
                      <VStack gap={2}>
                        <Image src={s.src} alt={s.alt} width={1440} height={900} style={{width: '100%', height: 'auto', borderRadius: 'var(--radius-inner)'}} />
                        <Text type="supporting">{s.caption}</Text>
                      </VStack>
                    </Card>
                  ))}
                </Grid>
                <Text type="supporting" as="p">
                  Screens use sample data.
                </Text>
              </VStack>

              <Divider />

              {/* ── Logins ── */}
              <VStack gap={4}>
                <SectionTitle kicker="Try it" title="Demo logins" id="logins" />
                <Text as="p">
                  Password for every demo account: <Code>{DEMO_PASSWORD}</Code>. Open <Link href="/login">Sign in</Link>, type the email and the password. Each role lands in its own workspace.
                </Text>
                <DemoLoginsTable />
                <Text type="supporting" as="p">
                  These accounts exist only in the demo database. They will never be created on a real district server.
                </Text>
              </VStack>

              {/* ── How to use ── */}
              <VStack gap={4}>
                <SectionTitle kicker="Learn it" title="How to use the portal, role by role" id="how-to" />
                <Text as="p" color="secondary">
                  Short steps for each role. The same help is inside the portal: press <Code>?</Code> or open Guide &amp; help.
                </Text>
                <Grid columns={{minWidth: 320, repeat: 'fit'}} gap={4} align="start">
                  {HOW_TO.map((r) => (
                    <Card key={r.id}>
                      <VStack gap={2}>
                        <Heading level={3} id={`how-to-${r.id}`}>
                          {r.title}
                        </Heading>
                        <Text type="supporting">{r.login === 'No login' ? 'No login needed' : <>Try it as <Code>{r.login}</Code></>}</Text>
                        <List listStyle="decimal">
                          {r.steps.map((s) => (
                            <ListItem key={s} label={<Text>{s}</Text>} />
                          ))}
                        </List>
                      </VStack>
                    </Card>
                  ))}
                </Grid>
              </VStack>

              {/* ── Demo script ── */}
              <Section variant="muted" padding={6}>
                <VStack gap={4}>
                  <SectionTitle kicker="Present it" title="5-minute demo script" id="demo-script" />
                  <Text as="p" color="secondary">
                    Follow these steps live in front of the Deputy Commissioner. Keep the laptop signed out at the start.
                  </Text>
                  <List hasDividers>
                    {DEMO_SCRIPT.map((b) => (
                      <ListItem
                        key={b.time}
                        align="start"
                        startContent={<Badge variant="teal" label={b.time} />}
                        label={<Text weight="semibold">{b.title}</Text>}
                        description={
                          <VStack gap={1}>
                            <Text type="supporting">Do: {b.do}</Text>
                            <Text type="supporting">Say: “{b.say}”</Text>
                          </VStack>
                        }
                      />
                    ))}
                  </List>
                </VStack>
              </Section>

              <Text type="supporting" as="p">
                Illustrative demo — not an official district system. Demo data is not real. No endorsement by the district or any government body is claimed. Prepared by Shaswat Raj.
              </Text>
            </VStack>
          </LayoutContent>
        }
      />
    </AppShell>
  );
}
