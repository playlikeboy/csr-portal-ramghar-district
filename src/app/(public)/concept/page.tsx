import type {Metadata} from 'next';
import {Grid} from '@astryxdesign/core/Grid';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Badge} from '@astryxdesign/core/Badge';
import {Button} from '@astryxdesign/core/Button';
import {Banner} from '@astryxdesign/core/Banner';
import {Divider} from '@astryxdesign/core/Divider';
import {Table, TableHeader, TableBody, TableRow, TableCell, TableHeaderCell} from '@astryxdesign/core/Table';
import {Band, SectionTitle} from '@/components/public/blocks';
import {PageHeader} from '@/components/ui/common';
import {getPublicStats} from '@/server/services/public';
import {formatNumber} from '@/lib/format';

export const metadata: Metadata = {title: 'Concept note — how data flows'};
export const dynamic = 'force-dynamic';

const FEED = [
  {who: 'Department submitter', what: 'Project proposal', how: 'Guided 6-step form with autosaved drafts, sector templates and inline checks. Cost, location, beneficiaries and method in one place.', effort: 'About 15 minutes'},
  {who: 'Department reviewer', what: 'Verification', how: 'Checklist review with site, estimate and ownership confirmations. Returns for clarification with a comment instead of a new file.', effort: 'One screen'},
  {who: 'Competent authority', what: 'Decision', how: 'Approve, reject or return with an order reference. The decision and its reason are stored in the history.', effort: 'One click + reference'},
  {who: 'Company', what: 'Expression of interest', how: 'Filtered discovery, side-by-side comparison, one form to express interest with intended scope.', effort: 'Under 5 minutes'},
  {who: 'Implementing agency', what: 'Progress & expenditure', how: 'Milestone updates with photos and bills, separate financial categories, indicator observations with period and source.', effort: 'Monthly, ~10 minutes'},
];

const RETRIEVE = [
  {who: 'Citizen', q: 'What is planned in my block?', how: 'Home → block card → filtered project list, or the map. Two clicks.', link: '/projects?block=Ramgarh'},
  {who: 'Company CSR head', q: 'Which ready education projects under ₹50 lakh?', how: 'Directory filters: sector + readiness + max cost. Shareable URL, CSV download.', link: '/projects?sector=EDUCATION&budgetMax=5000000'},
  {who: 'Deputy Commissioner', q: 'Where are we behind schedule?', how: 'Dashboard → delayed projects by block and department, with reasons and overdue milestones.', link: '/impact?status=DELAYED'},
  {who: 'Auditor', q: 'Who approved this and when?', how: 'Project history and audit log: every transition with actor, role, time and reference.', link: '/projects'},
  {who: 'State review', q: 'Sector-wise summary for this year', how: 'Reports page: PDF for reading, Excel/CSV for analysis — generated live.', link: '/reports'},
];

const TARGETS = [
  {metric: 'Time from department proposal to public listing', target: 'Under 30 days', note: 'Target for adoption, to be measured after go-live'},
  {metric: 'Published projects with complete cost, location and beneficiary method', target: '100%', note: 'Enforced by required fields'},
  {metric: 'Active projects with a progress report in the last 45 days', target: '90%', note: 'Target; tracked on the admin dashboard'},
  {metric: 'Reported expenditure verified within 30 days', target: '80%', note: 'Target; tracked on the impact dashboard'},
];

export default async function ConceptPage() {
  const stats = await getPublicStats();
  return (
    <VStack gap={0}>
      <Band padding={6}>
        <PageHeader
          title="Concept note: feeding and retrieving data"
          description="How Ramgarh CSR Connect turns scattered files into one living record — easy to enter for those who know the ground, easy to find for those who need answers."
          breadcrumbs={[{label: 'Home', href: '/'}, {label: 'Concept note'}]}
          actions={<Button label="Try it: explore projects" variant="primary" href="/projects" />}
        />
        <Grid columns={{minWidth: 260, repeat: 'fit'}} gap={4}>
          <Card padding={5}>
            <VStack gap={1}>
              <Badge variant="orange" label="The problem today" />
              <Text as="p" color="secondary">
                Needs sit in department files; companies ask for project lists by letter; progress is reported in spreadsheets of differing formats; the same
                figure means different things in different reports.
              </Text>
            </VStack>
          </Card>
          <Card padding={5}>
            <VStack gap={1}>
              <Badge variant="teal" label="The approach" />
              <Text as="p" color="secondary">
                One record per project, entered once at its source, reviewed in place and reused everywhere — directory, map, dashboards and reports.
              </Text>
            </VStack>
          </Card>
          <Card padding={5}>
            <VStack gap={1}>
              <Badge variant="green" label="The result" />
              <Text as="p" color="secondary">
                Every question below is answered by filtering the same data — no new data request, no re-typing, no conflicting totals.
              </Text>
            </VStack>
          </Card>
        </Grid>
      </Band>

      <Band variant="muted">
        <SectionTitle eyebrow="Feeding data" title="Entered once, by the people who know" description="Each role sees only the form it needs, with guidance at every step and nothing re-typed." />
        <VStack gap={3}>
          {FEED.map((f, i) => (
            <Card key={f.who} padding={5}>
              <Grid columns={{minWidth: 200, repeat: 'fit'}} gap={4} align="center">
                <HStack gap={3} vAlign="center">
                  <Badge variant="teal" label={String(i + 1)} />
                  <VStack gap={0}>
                    <Text weight="semibold">{f.who}</Text>
                    <Text type="supporting" size="sm">
                      {f.what}
                    </Text>
                  </VStack>
                </HStack>
                <Text as="p" color="secondary">
                  {f.how}
                </Text>
                <Badge variant="neutral" label={f.effort} />
              </Grid>
            </Card>
          ))}
        </VStack>
        <Text type="supporting" size="sm">
          Effort estimates are design targets for the guided forms, not measured averages.
        </Text>
      </Band>

      <Band>
        <SectionTitle eyebrow="Retrieving data" title="Any question, a few clicks away" description="Filters live in the URL, so every answer can be bookmarked, shared or downloaded." />
        <Grid columns={{minWidth: 300, repeat: 'fill'}} gap={4}>
          {RETRIEVE.map((r) => (
            <Card key={r.q} padding={5}>
              <VStack gap={2}>
                <Text type="supporting" size="sm">
                  {r.who} asks
                </Text>
                <Heading level={3}>“{r.q}”</Heading>
                <Text as="p" color="secondary">
                  {r.how}
                </Text>
                <Button label="Try it" variant="ghost" href={r.link} />
              </VStack>
            </Card>
          ))}
        </Grid>
      </Band>

      <Band variant="muted">
        <SectionTitle eyebrow="One record, many views" title="The data flow" />
        <Grid columns={{minWidth: 200, repeat: 'fit'}} gap={3} align="stretch">
          {[
            {t: 'Source', d: 'Departments, agencies and companies enter data in their workspace.'},
            {t: 'Review', d: 'District team verifies; every change is versioned and audited.'},
            {t: 'Single record', d: 'One project record with status history, milestones, finance and indicators.'},
            {t: 'Views', d: 'Directory, map, dashboards, PDF/Excel/CSV reports, notifications.'},
          ].map((s, i, arr) => (
            <Card key={s.t} padding={5} variant={i === 2 ? 'teal' : undefined}>
              <VStack gap={1}>
                <Text weight="bold">
                  {i + 1}. {s.t}
                  {i < arr.length - 1 ? '  →' : ''}
                </Text>
                <Text type="supporting" as="p">
                  {s.d}
                </Text>
              </VStack>
            </Card>
          ))}
        </Grid>
        <Divider />
        <Text type="supporting" as="p">
          Right now the public directory holds {formatNumber(stats.publishedProjects)} projects across {stats.byBlock.length} blocks
          {stats.anyDemo ? ' (illustrative demo data)' : ''}.
        </Text>
      </Band>

      <Band>
        <SectionTitle eyebrow="Proposed targets" title="How success would be measured" description="These are targets proposed for adoption. They are not results." />
        <Banner status="info" title="Targets, not achievements" description="Each target will be measured from portal data after go-live and reported on the dashboards." />
        <Card padding={0}>
          <Table density="balanced">
            <TableHeader>
              <TableRow>
                <TableHeaderCell>Measure</TableHeaderCell>
                <TableHeaderCell>Target</TableHeaderCell>
                <TableHeaderCell>Note</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {TARGETS.map((t) => (
                <TableRow key={t.metric}>
                  <TableCell>{t.metric}</TableCell>
                  <TableCell>
                    <Badge variant="neutral" label={`Target: ${t.target}`} />
                  </TableCell>
                  <TableCell>
                    <Text type="supporting" size="sm">
                      {t.note}
                    </Text>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      </Band>
    </VStack>
  );
}
