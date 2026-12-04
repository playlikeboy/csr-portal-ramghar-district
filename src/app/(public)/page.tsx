import {Grid} from '@astryxdesign/core/Grid';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {Heading} from '@astryxdesign/core/Heading';
import {Button} from '@astryxdesign/core/Button';
import {Card} from '@astryxdesign/core/Card';
import {ClickableCard} from '@astryxdesign/core/ClickableCard';
import {Badge} from '@astryxdesign/core/Badge';
import {Divider} from '@astryxdesign/core/Divider';
import {SECTORS} from '@/server/db/schema';
import {getPublicStats, getPublicProjectRows, getSuccessStories} from '@/server/services/public';
import {SECTOR_META, formatINRCompact, formatNumber} from '@/lib/format';
import {Band, SectionTitle, ProjectCard, Stat} from '@/components/public/blocks';
import {DemoTag} from '@/components/ui/common';

export const dynamic = 'force-dynamic';

const LIFECYCLE = [
  {label: 'Need identified', description: 'A line department documents a verified local need with cost, location and beneficiaries.'},
  {label: 'Department verification', description: 'The department reviewer checks the site, estimate and ownership.'},
  {label: 'Authority decision', description: 'The District CSR Cell recommends; the competent authority records the decision with an order reference.'},
  {label: 'Published', description: 'Only approved projects appear in this public directory, open for partnership.'},
  {label: 'Partnership', description: 'Companies express interest; the district facilitates meetings and due diligence. Agreements are recorded.'},
  {label: 'Implementation', description: 'Milestones, physical progress and expenditure are reported with evidence and reviewed.'},
  {label: 'Impact', description: 'Outcomes are measured against baselines and targets, each with a stated method and source.'},
];

export default async function HomePage() {
  const [stats, rows, stories] = await Promise.all([getPublicStats(), getPublicProjectRows(), getSuccessStories()]);
  const featured = rows
    .filter((r) => r.status === 'PUBLISHED' || r.status === 'INTEREST_RECEIVED')
    .sort((a, b) => b.estimatedBudget - a.estimatedBudget)
    .slice(0, 3);
  const featuredFill = featured.length < 3 ? [...featured, ...rows.filter((r) => !featured.includes(r)).slice(0, 3 - featured.length)] : featured;
  const sectorCount = new Map(stats.bySector.map((s) => [s.sector, s.projects]));

  return (
    <VStack gap={0}>
      {/* Hero */}
      <Band padding={10}>
        <Grid columns={{minWidth: 340, repeat: 'fit'}} gap={10} align="center">
          <VStack gap={5}>
            <HStack gap={2} wrap="wrap">
              <Badge variant="teal" label="Ramgarh district · Jharkhand" />
              <Badge variant="neutral" label="रामगढ़ CSR कनेक्ट" />
            </HStack>
            <Heading level={1} type="display-1" textWrap="balance">
              Building a Better Ramgarh, Together.
            </Heading>
            <Text type="large" color="secondary" as="p" textWrap="pretty">
              A transparent digital platform connecting development priorities across Ramgarh with responsible corporate participation — from a verified local
              need to measurable impact on the ground.
            </Text>
            <HStack gap={3} wrap="wrap">
              <Button label="Explore projects" variant="primary" size="lg" href="/projects" />
              <Button label="Become a CSR partner" size="lg" href="/register" />
              <Button label="See the district map" variant="ghost" size="lg" href="/map" />
            </HStack>
            <Text type="supporting" size="sm" as="p">
              A proposed district coordination layer, aligned with the Jharkhand CSR Policy and complementary to the National CSR Portal. No endorsement or
              funding commitment is implied.
            </Text>
          </VStack>
          <Card padding={6} elevation="low">
            <VStack gap={4}>
              <HStack hAlign="between" vAlign="center" wrap="wrap" gap={2}>
                <Text weight="semibold">District at a glance</Text>
                {stats.anyDemo ? <DemoTag compact /> : null}
              </HStack>
              <Grid columns={2} gap={4}>
                <Stat label="Projects in public directory" value={formatNumber(stats.publishedProjects)} definition="Approved and published projects, all stages." href="/projects" />
                <Stat label="Open for partnership" value={formatNumber(stats.openForPartnership)} definition="Published projects without a formal partner yet." href="/projects?status=PUBLISHED,INTEREST_RECEIVED" />
                <Stat label="Under implementation" value={formatNumber(stats.underImplementation)} definition="Projects in implementation, including delayed." href="/projects?status=IMPLEMENTATION,DELAYED" />
                <Stat label="Target beneficiaries" value={formatNumber(stats.targetBeneficiaries)} definition="Sum of department estimates; see each project's method." href="/impact" />
              </Grid>
            </VStack>
          </Card>
        </Grid>
      </Band>

      {/* District overview */}
      <Band variant="muted">
        <SectionTitle
          eyebrow="District overview"
          title="Six blocks, one shared project bank"
          description="Select a block to see its published projects. Block names follow the district’s official website; map positions are approximate until verified district GIS data is adopted."
          action={<Button label="Open interactive map" href="/map" />}
        />
        <Grid columns={{minWidth: 150, max: 6, repeat: 'fill'}} gap={3}>
          {stats.byBlock.map((b) => (
            <ClickableCard key={b.id} href={`/projects?block=${encodeURIComponent(b.name)}`} label={`${b.name} block: ${b.projects} projects`} padding={4}>
              <VStack gap={2}>
                <VStack gap={0}>
                  <Text weight="bold" size="lg">
                    {b.name}
                  </Text>
                  <Text type="supporting" size="sm">
                    {b.nameHi}
                  </Text>
                </VStack>
                <Text size="2xl" weight="semibold" hasTabularNumbers>
                  {b.projects}
                </Text>
                <Text type="supporting" size="xsm">
                  projects · {b.open} open · {b.implementing} in progress
                </Text>
              </VStack>
            </ClickableCard>
          ))}
        </Grid>
      </Band>

      {/* Impact overview */}
      <Band>
        <SectionTitle
          eyebrow="Impact overview"
          title="Every figure has a definition"
          description="Financial figures are shown in separate categories and never combined into one total. The portal records reported and verified figures; it does not handle money."
          action={<Button label="Open impact dashboard" href="/impact" />}
        />
        {stats.anyDemo ? (
          <HStack gap={2} vAlign="center" wrap="wrap">
            <DemoTag />
            <Text type="supporting" size="sm">
              Generated for demonstration; not to be quoted as district statistics.
            </Text>
          </HStack>
        ) : null}
        <Grid columns={{minWidth: 150, max: 4, repeat: 'fit'}} gap={4}>
          <Card>
            <Stat label="Participating organizations" value={formatNumber(stats.participatingOrganizations)} definition="Organizations named in an active or completed partnership record." />
          </Card>
          <Card>
            <Stat label="Estimated cost of published projects" value={formatINRCompact(stats.finance.estimated)} definition="Department estimates at proposal stage (not funds available)." />
          </Card>
          <Card>
            <Stat label="CSR commitments documented" value={formatINRCompact(stats.finance.csrCommitment)} definition="Amounts in recorded partnership agreements. Not a transfer of funds." />
          </Card>
          <Card>
            <Stat label="Expenditure verified" value={formatINRCompact(stats.finance.expenditureVerified)} definition="Expenditure checked by the district team against evidence." />
          </Card>
        </Grid>
      </Band>

      {/* Explore projects */}
      <Band variant="muted">
        <SectionTitle eyebrow="Explore projects" title="Verified needs, ready for partnership" description="Each listing has passed department verification and a recorded competent-authority decision." action={<Button label="View all projects" variant="primary" href="/projects" />} />
        <Grid columns={{minWidth: 300, repeat: 'fill'}} gap={4}>
          {featuredFill.map((p) => (
            <ProjectCard key={p.id} p={p} />
          ))}
        </Grid>
      </Band>

      {/* Sectors */}
      <Band>
        <SectionTitle eyebrow="Sectors" title="Where support is needed" description="Nine focus sectors aligned with Schedule VII of the Companies Act, 2013 and district priorities." />
        <Grid columns={{minWidth: 260, max: 3, repeat: 'fill'}} gap={3}>
          {SECTORS.map((s) => (
            <ClickableCard key={s} href={`/projects?sector=${s}`} label={`${SECTOR_META[s].label}: ${sectorCount.get(s) ?? 0} projects`} padding={4} variant="muted">
              <VStack gap={1}>
                <HStack hAlign="between" vAlign="center">
                  <Text weight="semibold">{SECTOR_META[s].label}</Text>
                  <Badge variant={SECTOR_META[s].color} label={String(sectorCount.get(s) ?? 0)} />
                </HStack>
                <Text type="supporting" size="sm">
                  {SECTOR_META[s].hi}
                </Text>
                <Text type="supporting" size="sm" as="p">
                  {SECTOR_META[s].description}
                </Text>
              </VStack>
            </ClickableCard>
          ))}
        </Grid>
      </Band>

      {/* How it works */}
      <Band variant="muted">
        <SectionTitle
          eyebrow="How it works"
          title="From a local need to measurable impact"
          description="A human decision sits at every gate. Approval for listing is not a CSR partnership; a partnership is recorded only when an agreement exists."
          action={<Button label="See the full data flow" href="/concept" />}
        />
        <ol className="lifecycle" aria-label="Project lifecycle">
          {LIFECYCLE.map((s) => (
            <li key={s.label}>
              <div>
                <h3>{s.label}</h3>
                <p>{s.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </Band>

      {/* Success stories */}
      <Band>
        <SectionTitle eyebrow="Success stories" title="Completed work, measured honestly" description="Only completed projects with reviewed results appear here. Results describe outputs and observed outcomes, not proven causal impact." />
        {stories.length === 0 ? (
          <Text type="supporting">No completed projects with reviewed results yet.</Text>
        ) : (
          <Grid columns={{minWidth: 320, repeat: 'fill'}} gap={4}>
            {stories.map((s) => (
              <Card key={s.id} padding={6}>
                <VStack gap={3}>
                  <DemoTag isDemo={s.isDemo} />
                  <Heading level={3}>{s.title}</Heading>
                  <Text type="supporting">
                    {s.village}, {s.blockName} block · {s.departmentName}
                  </Text>
                  <Divider />
                  {s.indicators.map((i) => (
                    <HStack key={i.id} hAlign="between" vAlign="center" gap={3}>
                      <VStack gap={0}>
                        <Text weight="semibold">{i.name}</Text>
                        <Text type="supporting" size="xsm">
                          {i.definition}
                        </Text>
                      </VStack>
                      <Text size="xl" weight="bold" hasTabularNumbers>
                        {formatNumber(i.actual)} {i.unit === 'percent' ? '%' : ''}
                      </Text>
                    </HStack>
                  ))}
                  <Button label="Read the project record" variant="ghost" href={`/projects/${s.slug}`} />
                </VStack>
              </Card>
            ))}
          </Grid>
        )}
      </Band>

      {/* CTA */}
      <Band variant="muted" padding={10}>
        <Card padding={8} variant="teal">
          <Grid columns={{minWidth: 320, repeat: 'fit'}} gap={6} align="center">
            <VStack gap={2}>
              <Heading level={2}>Looking to make a meaningful impact in Ramgarh?</Heading>
              <Text type="large" color="secondary" as="p">
                Register your company or implementing agency, explore verified projects that match your CSR policy, and work with the District CSR Cell from
                first conversation to completion report.
              </Text>
            </VStack>
            <HStack gap={3} wrap="wrap" hAlign="end">
              <Button label="Register your organization" variant="primary" size="lg" href="/register" />
              <Button label="Talk to the CSR Cell" size="lg" href="/contact" />
            </HStack>
          </Grid>
        </Card>
      </Band>
    </VStack>
  );
}
