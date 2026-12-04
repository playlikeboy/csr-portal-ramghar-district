import 'server-only';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Grid} from '@astryxdesign/core/Grid';
import {Card} from '@astryxdesign/core/Card';
import {Text} from '@astryxdesign/core/Text';
import {Heading} from '@astryxdesign/core/Heading';
import {Badge} from '@astryxdesign/core/Badge';
import {Section} from '@astryxdesign/core/Section';
import {Link} from '@astryxdesign/core/Link';
import {Button} from '@astryxdesign/core/Button';
import {Banner} from '@astryxdesign/core/Banner';
import {ProgressBar} from '@/components/ui/progress';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {List, ListItem} from '@astryxdesign/core/List';
import type {Actor} from '@/server/authz';
import {agencyOverview, discoverProjects, listOwnInterests, listOwnPartnerships, listBookmarked, parseDiscoveryFilters, partnerMonitoring} from '@/server/services/partner';
import {PageHeader, ProjectStatusBadge, DemoTag, KpiTile} from '@/components/ui/common';
import {SECTOR_META, INTEREST_LABEL, MILESTONE_LABEL, formatDate, formatINRCompact, formatNumber} from '@/lib/format';
import {VerificationBanner} from './views';

const OPEN_INTEREST = ['NEW', 'ACKNOWLEDGED', 'MEETING_SCHEDULED', 'DUE_DILIGENCE'];

export async function CorporateDashboard({actor}: {actor: Actor}) {
  const [disc, interests, partnerships, saved, mon] = await Promise.all([
    discoverProjects(actor, {...parseDiscoveryFilters({}), openOnly: true}),
    listOwnInterests(actor),
    listOwnPartnerships(actor),
    listBookmarked(actor),
    partnerMonitoring(actor),
  ]);
  const org = disc.org;
  const open = interests.filter((r) => OPEN_INTEREST.includes(r.interest.status));
  const recommended = disc.rows.filter((r) => !r.ownInterestStatus).slice(0, 3);
  const nextSteps = open.filter((r) => r.interest.nextAction).slice(0, 5);
  const firstName = actor.name.split(' ')[0];

  return (
    <Section variant="transparent" padding={6}>
      <VStack gap={5}>
        <PageHeader
          title={`Welcome, ${firstName}`}
          description={`${org.displayName ?? org.legalName} · CSR partner workspace for Ramgarh district. Find listed projects, follow up interests, and track partnered projects.`}
          actions={<Button variant="primary" label="Discover projects" href="/corporate/projects" />}
        />
        <VerificationBanner org={org} profileHref="/corporate/profile" documentsHref="/corporate/documents" />
        <Grid columns={{minWidth: 150, max: 4, repeat: 'fill'}} gap={3}>
          <KpiTile label="Projects seeking partners" value={disc.total} definition="Listed and open to CSR partnership" />
          <KpiTile label="Saved projects" value={saved.length} definition="Your shortlist" />
          <KpiTile label="Open interests" value={open.length} definition="Conversations under way with the district" />
          <KpiTile label="Active partnerships" value={partnerships.filter((p) => p.partnership.status === 'ACTIVE').length} definition="Recorded from signed agreements" />
        </Grid>
        <Grid columns={{minWidth: 360, repeat: 'fit'}} gap={4} align="start">
          <Card>
            <VStack gap={3}>
              <HStack hAlign="between" vAlign="center">
                <Heading level={2}>Recommended for you</Heading>
                <Link href="/corporate/projects">See all</Link>
              </HStack>
              {recommended.length === 0 ? (
                <Text type="supporting">No new open projects match right now. Widen your sectors or blocks in your profile.</Text>
              ) : (
                <List hasDividers>
                  {recommended.map((r) => (
                    <ListItem
                      key={r.id}
                      label={r.title}
                      href={`/corporate/projects/${r.id}`}
                      description={`${SECTOR_META[r.sector].label} · ${r.blockName} · ${formatINRCompact(r.estimatedBudget)} · ${formatNumber(r.targetBeneficiaries)} beneficiaries${r.match.reasons.length ? ` · ${r.match.reasons[0]}` : ''}`}
                      endContent={<Badge variant={r.match.score >= 70 ? 'success' : 'teal'} label={`${r.match.score}% match`} />}
                    />
                  ))}
                </List>
              )}
            </VStack>
          </Card>
          <Card>
            <VStack gap={3}>
              <HStack hAlign="between" vAlign="center">
                <Heading level={2}>Next steps with the district</Heading>
                <Link href="/corporate/interests">All interests</Link>
              </HStack>
              {open.length === 0 ? (
                <Text type="supporting">No open conversations. Express interest on a project page to start one.</Text>
              ) : (
                <List hasDividers>
                  {(nextSteps.length ? nextSteps : open.slice(0, 5)).map((r) => (
                    <ListItem
                      key={r.interest.id}
                      label={r.projectTitle}
                      href={`/corporate/projects/${r.projectId}`}
                      description={r.interest.nextAction ? `${r.interest.nextAction}${r.interest.nextActionDue ? ` · by ${formatDate(r.interest.nextActionDue)}` : ''}` : `Officer: ${r.officerName ?? 'being assigned'}`}
                      endContent={<Badge variant="teal" label={INTEREST_LABEL[r.interest.status]} />}
                    />
                  ))}
                </List>
              )}
            </VStack>
          </Card>
        </Grid>
        <Card>
          <VStack gap={3}>
            <HStack hAlign="between" vAlign="center">
              <Heading level={2}>Partnered projects</Heading>
              <Link href="/corporate/monitoring">Open monitoring</Link>
            </HStack>
            {mon.projects.length === 0 ? (
              <EmptyState title="No partnered projects yet" description="Projects appear here once a partnership is recorded." />
            ) : (
              <Grid columns={{minWidth: 280, repeat: 'fill'}} gap={3}>
                {mon.projects.map((p) => (
                  <Card key={p.id} variant="muted">
                    <VStack gap={2}>
                      <Link href={`/corporate/projects/${p.id}`} isStandalone>
                        <Text weight="semibold">{p.title}</Text>
                      </Link>
                      <HStack gap={1}>
                        <ProjectStatusBadge status={p.status} />
                        <DemoTag isDemo={p.isDemo} compact />
                      </HStack>
                      <ProgressBar label="Milestone completion" value={p.progress} hasValueLabel variant={p.status === 'DELAYED' ? 'warning' : 'accent'} />
                      <Text type="supporting" size="sm">
                        {p.latestFinancial ? `Reported expenditure ${formatINRCompact(p.financialTotals.expenditureReported)} · verified ${formatINRCompact(p.financialTotals.expenditureVerified)}` : 'No financial report yet'}
                      </Text>
                    </VStack>
                  </Card>
                ))}
              </Grid>
            )}
          </VStack>
        </Card>
      </VStack>
    </Section>
  );
}

export async function AgencyDashboard({actor}: {actor: Actor}) {
  const ov = await agencyOverview(actor);
  const org = ov.org;
  const today = new Date().toISOString().slice(0, 10);
  const firstName = actor.name.split(' ')[0];
  return (
    <Section variant="transparent" padding={6}>
      <VStack gap={5}>
        <PageHeader
          title={`Welcome, ${firstName}`}
          description={`${org.displayName ?? org.legalName} · Implementing agency workspace. Report progress, impact and expenditure on your assigned projects.`}
          actions={
            <HStack gap={2}>
              <Button label="Report impact" href="/agency/impact" />
              <Button variant="primary" label="Submit progress" href="/agency/progress" />
            </HStack>
          }
        />
        <VerificationBanner org={org} profileHref="/agency/profile" documentsHref="/agency/documents" />
        {ov.returned.length > 0 || ov.returnedFinancials.length > 0 ? (
          <Banner
            status="warning"
            title={`${ov.returned.length + ov.returnedFinancials.length} report(s) returned for correction`}
            description="The district or department returned these with comments. Submit a corrected version."
            endContent={<Button size="sm" label="Fix now" href={ov.returned.length ? '/agency/progress' : '/agency/financials'} />}
          />
        ) : null}
        <Grid columns={{minWidth: 150, max: 4, repeat: 'fill'}} gap={3}>
          <KpiTile label="Assigned projects" value={ov.projects.length} definition="Projects where you are a recorded party" />
          <KpiTile label="Milestones due (21 days)" value={ov.milestonesDue.length - ov.overdue.length} definition="Not yet completed" />
          <KpiTile label="Overdue milestones" value={ov.overdue.length} definition="Past due date, not completed" />
          <KpiTile label="Returned reports" value={ov.returned.length + ov.returnedFinancials.length} definition="Need correction" />
        </Grid>
        <Grid columns={{minWidth: 360, repeat: 'fit'}} gap={4} align="start">
          <Card>
            <VStack gap={3}>
              <Heading level={2}>Milestones needing attention</Heading>
              {ov.milestonesDue.length === 0 ? (
                <Text type="supporting">Nothing due in the next three weeks.</Text>
              ) : (
                <List hasDividers>
                  {ov.milestonesDue.slice(0, 8).map((m) => (
                    <ListItem
                      key={m.id}
                      label={m.title}
                      href={`/agency/projects/${m.projectId}`}
                      description={`${m.projectTitle} · due ${formatDate(m.dueDate)} · ${m.progressPercent}%`}
                      endContent={<Badge variant={m.dueDate < today ? 'error' : MILESTONE_LABEL[m.status].tone} label={m.dueDate < today ? 'Overdue' : MILESTONE_LABEL[m.status].label} />}
                    />
                  ))}
                </List>
              )}
            </VStack>
          </Card>
          <Card>
            <VStack gap={3}>
              <Heading level={2}>Returned for correction</Heading>
              {ov.returned.length + ov.returnedFinancials.length === 0 ? (
                <Text type="supporting">No returned reports. Well done.</Text>
              ) : (
                <List hasDividers>
                  {ov.returned.map((u) => (
                    <ListItem
                      key={u.id}
                      label={`Progress: ${u.projectTitle}`}
                      href={`/agency/progress?replace=${u.id}`}
                      description={u.reviewComment ?? 'See reviewer comment'}
                      endContent={<Badge variant="warning" label={u.status === 'FLAGGED' ? 'Flagged' : 'Returned'} />}
                    />
                  ))}
                  {ov.returnedFinancials.map((f) => (
                    <ListItem key={f.id} label={`Financial: ${f.projectTitle}`} href="/agency/financials" description={f.reviewComment ?? 'See reviewer comment'} endContent={<Badge variant="warning" label="Returned" />} />
                  ))}
                </List>
              )}
            </VStack>
          </Card>
        </Grid>
        <Card>
          <VStack gap={3}>
            <Heading level={2}>Your projects</Heading>
            {ov.projects.length === 0 ? (
              <EmptyState
                title="No assigned projects yet"
                description="Browse listed projects and offer to implement. The district records partnerships from signed agreements."
                actions={<Button variant="primary" label="Discover projects" href="/agency/discover" />}
              />
            ) : (
              <Grid columns={{minWidth: 280, repeat: 'fill'}} gap={3}>
                {ov.projects.map((p) => (
                  <Card key={p.id} variant="muted">
                    <VStack gap={2}>
                      <Link href={`/agency/projects/${p.id}`} isStandalone>
                        <Text weight="semibold">{p.title}</Text>
                      </Link>
                      <HStack gap={1}>
                        <ProjectStatusBadge status={p.status} />
                        <DemoTag isDemo={p.isDemo} compact />
                      </HStack>
                      <ProgressBar label="Milestone completion" value={p.progress} hasValueLabel variant={p.status === 'DELAYED' ? 'warning' : 'accent'} />
                      <Text type="supporting" size="sm">
                        Last update {p.updates[0] ? formatDate(p.updates[0].periodEnd) : 'not yet submitted'}
                      </Text>
                    </VStack>
                  </Card>
                ))}
              </Grid>
            )}
          </VStack>
        </Card>
      </VStack>
    </Section>
  );
}
