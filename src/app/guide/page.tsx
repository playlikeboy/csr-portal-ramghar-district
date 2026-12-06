import type {Metadata} from 'next';
import {AppShell} from '@astryxdesign/core/AppShell';
import {TopNav, TopNavHeading} from '@astryxdesign/core/TopNav';
import {Layout, LayoutContent} from '@astryxdesign/core/Layout';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Grid} from '@astryxdesign/core/Grid';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Card} from '@astryxdesign/core/Card';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {Button} from '@astryxdesign/core/Button';
import {Badge} from '@astryxdesign/core/Badge';
import {Divider} from '@astryxdesign/core/Divider';
import {Section} from '@astryxdesign/core/Section';
import {List, ListItem} from '@astryxdesign/core/List';
import {Stepper, Step} from '@astryxdesign/core/Stepper';
import {MetadataList, MetadataListItem} from '@astryxdesign/core/MetadataList';
import {Collapsible} from '@astryxdesign/core/Collapsible';
import {Kbd} from '@astryxdesign/core/Kbd';
import {Banner} from '@astryxdesign/core/Banner';
import {getActor} from '@/server/authz';
import {homeForRole} from '@/server/rbac';
import {BrandMark} from '@/components/shell/brand-mark';
import {GuideHost} from '@/components/guide/guide-host';
import {OpenGuideButton} from '@/components/guide/open-guide-button';
import {FAQ, GLOSSARY, LIFECYCLE, ROLE_GUIDES, SHORTCUTS} from '@/components/guide/guide-content';
import type {Role} from '@/server/db/schema';
import {buildPageMetadata} from '@/lib/seo';
import {enSeo} from '@/lib/i18n/seo.en';

// The guide is written in English only, so it has no Hindi alternate URL.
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
    <AppShell
      height="auto"
      variant="surface"
      topNav={
        <TopNav
          heading={<TopNavHeading logo={<BrandMark size={28} />} heading="Ramgarh CSR Connect" subheading="Portal guide" headingHref="/" />}
          endContent={
            <HStack gap={2}>
              <Button href="/projects" label="Explore projects" variant="ghost" />
              {actor ? <Button href={homeForRole(actor.role)} label="My workspace" variant="primary" /> : <Button href="/login" label="Sign in" variant="primary" />}
            </HStack>
          }
        />
      }>
      <Layout
        height="auto"
        contentWidth={1080}
        content={
          <LayoutContent padding={6} isScrollable={false}>
            <VStack gap={8}>
              <VStack gap={3}>
                <Badge variant="teal" label="Help centre" />
                <Heading level={1} type="display-2">
                  How to use Ramgarh CSR Connect
                </Heading>
                <Text type="large" color="secondary" as="p">
                  A guide for everyone who uses the portal — residents, companies, implementing agencies, line departments and the district team. Read your role’s steps below, or take the interactive tour.
                </Text>
                <HStack gap={2} wrap="wrap">
                  <OpenGuideButton label={actor ? 'Take the tour for my role' : 'Take the interactive tour'} variant="primary" />
                  <Button href="#lifecycle" label="See the project lifecycle" />
                  <Button href="#faq" label="Frequently asked questions" variant="ghost" />
                </HStack>
              </VStack>

              <Banner
                status="info"
                title="A proposed platform"
                description="Ramgarh CSR Connect is proposed for discussion with the Office of the Deputy Commissioner, Ramgarh. It is not an official Government of Jharkhand system and implies no endorsement, approval or funding commitment."
              />

              <VStack gap={3}>
                <Heading level={2}>Choose your role</Heading>
                <Grid columns={{minWidth: 240, repeat: 'fill'}} gap={3}>
                  {ROLE_ORDER.map((r) => (
                    <ClickableCard key={r} href={`#${anchor(r)}`} label={`Guide for ${ROLE_GUIDES[r].title}`}>
                      <VStack gap={1}>
                        <HStack gap={2} vAlign="center" wrap="wrap">
                          <Text weight="semibold">{ROLE_GUIDES[r].title}</Text>
                          {r === role && actor ? <Badge variant="success" label="Your role" /> : null}
                        </HStack>
                        <Text type="supporting" size="sm">
                          {ROLE_GUIDES[r].summary}
                        </Text>
                      </VStack>
                    </ClickableCard>
                  ))}
                </Grid>
              </VStack>

              <Section variant="muted" padding={6}>
                <VStack gap={4}>
                  <Heading level={2} id="lifecycle">
                    The project lifecycle
                  </Heading>
                  <Text as="p" color="secondary">
                    Every project follows the same accountable path. Each step is recorded with who acted, when, why, and under which reference. An approval for listing is never the same as a CSR partnership.
                  </Text>
                  <Stepper activeStep={LIFECYCLE.length} orientation="vertical" label="Project lifecycle">
                    {LIFECYCLE.map((l, i) => (
                      <Step key={l.stage} step={i} label={`${l.stage} — ${l.who}`} description={l.what} indicator="number" />
                    ))}
                  </Stepper>
                </VStack>
              </Section>

              <VStack gap={6}>
                <Heading level={2}>Step-by-step by role</Heading>
                {ROLE_ORDER.map((r) => {
                  const g = ROLE_GUIDES[r];
                  return (
                    <Card key={r}>
                      <VStack gap={3}>
                        <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
                          <Heading level={3} id={anchor(r)}>
                            {g.title}
                          </Heading>
                          {r === role && actor ? <Badge variant="success" label="Your role" /> : null}
                        </HStack>
                        <Text color="secondary" as="p">
                          {g.summary}
                        </Text>
                        <List listStyle="decimal" hasDividers>
                          {g.steps.slice(1).map((s) => (
                            <ListItem
                              key={s.title}
                              label={<Text weight="semibold">{s.title}</Text>}
                              description={<Text type="supporting">{s.body}</Text>}
                              align="start"
                              endContent={s.href && (r === 'PUBLIC' || r === role) ? <Button href={s.href} label={s.cta ?? 'Open'} size="sm" /> : undefined}
                            />
                          ))}
                        </List>
                      </VStack>
                    </Card>
                  );
                })}
              </VStack>

              <Divider />

              <Grid columns={{minWidth: 320, repeat: 'fit'}} gap={6} align="start">
                <VStack gap={3}>
                  <Heading level={2} id="glossary">
                    Glossary
                  </Heading>
                  <MetadataList label={{position: 'top'}}>
                    {GLOSSARY.map((g) => (
                      <MetadataListItem key={g.term} label={g.term}>
                        <Text as="p">{g.definition}</Text>
                      </MetadataListItem>
                    ))}
                  </MetadataList>
                </VStack>
                <VStack gap={3}>
                  <Heading level={2} id="faq">
                    Frequently asked questions
                  </Heading>
                  <VStack gap={2}>
                    {FAQ.map((f, i) => (
                      <Card key={f.q} padding={3}>
                        <Collapsible trigger={<Text weight="semibold">{f.q}</Text>} defaultIsOpen={i === 0}>
                          <Text as="p" color="secondary">
                            {f.a}
                          </Text>
                        </Collapsible>
                      </Card>
                    ))}
                  </VStack>
                  <Heading level={2} id="shortcuts">
                    Keyboard shortcuts
                  </Heading>
                  <List hasDividers>
                    {SHORTCUTS.map((s) => (
                      <ListItem key={s.keys} label={s.label} endContent={<Kbd keys={s.keys} />} />
                    ))}
                  </List>
                  <Card variant="muted">
                    <VStack gap={2}>
                      <Text weight="semibold">Still need help?</Text>
                      <Text type="supporting" as="p">
                        Write to the district team through the contact page. Tell us your role and the page you were on.
                      </Text>
                      <HStack>
                        <Button href="/contact" label="Contact the district team" />
                      </HStack>
                    </VStack>
                  </Card>
                </VStack>
              </Grid>
            </VStack>
          </LayoutContent>
        }
      />
      <GuideHost role={role} autoOpen={false} />
    </AppShell>
  );
}
