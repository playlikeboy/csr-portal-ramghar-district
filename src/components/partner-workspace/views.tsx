import 'server-only';
/**
 * Server views shared by the corporate and agency workspaces. Every view receives the Actor and reads
 * only through organization-scoped services (src/server/services/partner.ts).
 */
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Grid} from '@astryxdesign/core/Grid';
import {Card} from '@astryxdesign/core/Card';
import {Text} from '@astryxdesign/core/Text';
import {Heading} from '@astryxdesign/core/Heading';
import {Badge} from '@astryxdesign/core/Badge';
import {Banner} from '@astryxdesign/core/Banner';
import {Section} from '@astryxdesign/core/Section';
import {Link} from '@astryxdesign/core/Link';
import {Button} from '@astryxdesign/core/Button';
import {ProgressBar} from '@/components/ui/progress';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {List, ListItem} from '@astryxdesign/core/List';
import {MetadataList, MetadataListItem} from '@astryxdesign/core/MetadataList';
import {Table, TableHeader, TableBody, TableRow, TableCell, TableHeaderCell} from '@astryxdesign/core/Table';
import {Collapsible} from '@astryxdesign/core/Collapsible';
import type {Actor} from '@/server/authz';
import {listOwnInterests, listOwnPartnerships, partnerMonitoring, getOwnOrganization, listOrgMembers, type Organization} from '@/server/services/partner';
import {listOrganizationDocuments} from '@/server/services/documents';
import {getDb, schema} from '@/server/db';
import {eq} from 'drizzle-orm';
import {PageHeader, ProjectStatusBadge, DemoTag, KpiTile} from '@/components/ui/common';
import {DocumentList} from '@/components/documents/document-list';
import {DocumentUploader} from '@/components/documents/document-uploader';
import {FilterBar} from '@/components/partners/filter-bar';
import {SECTOR_META, INTEREST_LABEL, MILESTONE_LABEL, VERIFICATION_LABEL, FINANCIAL_CATEGORIES, formatDate, formatDateTime, formatINR, formatINRCompact, formatNumber} from '@/lib/format';
import {ProfileForm} from './profile-form';
import {MembersPanel, PasswordForm} from './account-settings';
import {WithdrawInterest} from './express-interest';

type SP = Record<string, string | string[] | undefined>;
const one = (sp: SP, k: string) => (Array.isArray(sp[k]) ? (sp[k] as string[])[0] : (sp[k] as string | undefined)) ?? '';
const many = (sp: SP, k: string) => one(sp, k).split(',').filter(Boolean);

/* ───────────────────────── Verification banner ───────────────────────── */

export function VerificationBanner({org, profileHref, documentsHref}: {org: Organization; profileHref: string; documentsHref: string}) {
  const v = VERIFICATION_LABEL[org.verificationStatus];
  if (org.verificationStatus === 'VERIFIED') {
    return (
      <Banner
        status="success"
        title={`${org.displayName ?? org.legalName} is verified`}
        description={`Verified ${formatDate(org.verifiedAt)}${org.verificationSource ? ` · Source checked: ${org.verificationSource}` : ''}. Verification confirms identity and registration only — it is not a certification of performance.`}
      />
    );
  }
  return (
    <Banner
      status={org.verificationStatus === 'REJECTED' || org.verificationStatus === 'EXPIRED' ? 'error' : 'warning'}
      title={`${v.label}: you can browse projects, but expressing interest needs a verified organization`}
      description={`Registration on this portal does not certify an organization. Complete your profile and upload registration documents; the District CSR Cell reviews them.${org.verificationNotes ? ` Note from the district: ${org.verificationNotes}` : ''}`}
      endContent={
        <HStack gap={2}>
          <Button size="sm" label="Complete profile" href={profileHref} />
          <Button size="sm" variant="primary" label="Upload documents" href={documentsHref} />
        </HStack>
      }
    />
  );
}

/* ───────────────────────── Interests ───────────────────────── */

export async function InterestsView({actor, searchParams, projectBase}: {actor: Actor; searchParams: SP; projectBase: string}) {
  const all = await listOwnInterests(actor);
  const statuses = many(searchParams, 'status');
  const q = one(searchParams, 'q').toLowerCase();
  const rows = all.filter((r) => (!statuses.length || statuses.includes(r.interest.status)) && (!q || `${r.projectTitle} ${r.projectRef}`.toLowerCase().includes(q)));
  const counts = new Map<string, number>();
  for (const r of all) counts.set(r.interest.status, (counts.get(r.interest.status) ?? 0) + 1);
  const open = all.filter((r) => !['CONVERTED', 'CLOSED'].includes(r.interest.status)).length;

  return (
    <Section variant="transparent" padding={6}>
      <VStack gap={5}>
        <PageHeader title="Our expressions of interest" description="Every interest your organization has registered, the district officer following up, and what happens next. Interests are non-binding." />
        <Grid columns={{minWidth: 180, repeat: 'fill'}} gap={3}>
          <KpiTile label="Open conversations" value={open} definition="New, acknowledged, meeting or due diligence" />
          <KpiTile label="Converted to partnerships" value={counts.get('CONVERTED') ?? 0} definition="A partnership agreement was recorded" />
          <KpiTile label="Indicative amounts (open)" value={formatINRCompact(all.filter((r) => !['CONVERTED', 'CLOSED'].includes(r.interest.status)).reduce((s, r) => s + Number(r.interest.indicativeAmount ?? 0), 0))} definition="Non-binding, as entered by you" />
        </Grid>
        <FilterBar
          searchLabel="Search interests"
          resultCount={rows.length}
          facets={[{key: 'status', label: 'Status', options: Object.entries(INTEREST_LABEL).map(([value, label]) => ({value, label, count: counts.get(value) ?? 0}))}]}
        />
        {rows.length === 0 ? (
          <EmptyState title="No expressions of interest yet" description="Find a project that fits your CSR priorities and express interest from its page." actions={<Button variant="primary" label="Discover projects" href={projectBase} />} />
        ) : (
          <VStack gap={3}>
            {rows.map((r) => (
              <Card key={r.interest.id}>
                <VStack gap={3}>
                  <HStack hAlign="between" vAlign="start" wrap="wrap" gap={2}>
                    <VStack gap={1}>
                      <Link href={`${projectBase}/${r.projectId}`} isStandalone>
                        <Text weight="semibold" size="lg">
                          {r.projectTitle}
                        </Text>
                      </Link>
                      <Text type="supporting" size="sm">
                        {r.projectRef} · {SECTOR_META[r.sector].label} · submitted {formatDate(r.interest.createdAt)}
                      </Text>
                    </VStack>
                    <HStack gap={1} wrap="wrap" vAlign="center">
                      <Badge variant={r.interest.status === 'CONVERTED' ? 'success' : r.interest.status === 'CLOSED' ? 'neutral' : 'teal'} label={INTEREST_LABEL[r.interest.status]} />
                      <ProjectStatusBadge status={r.projectStatus} />
                      <DemoTag isDemo={r.interest.isDemo} compact />
                      {!['CONVERTED', 'CLOSED'].includes(r.interest.status) ? <WithdrawInterest interestId={r.interest.id} /> : null}
                    </HStack>
                  </HStack>
                  <Grid columns={{minWidth: 200, repeat: 'fill'}} gap={3}>
                    <MetadataList>
                      <MetadataListItem label="Scope">{r.interest.interestScope}</MetadataListItem>
                      {r.interest.proposedSupport ? <MetadataListItem label="Proposed support">{r.interest.proposedSupport}</MetadataListItem> : null}
                    </MetadataList>
                    <MetadataList>
                      <MetadataListItem label="Indicative amount">{r.interest.indicativeAmount ? `${formatINR(r.interest.indicativeAmount)} (non-binding)` : '—'}</MetadataListItem>
                      <MetadataListItem label="Your contact">{r.contactName}</MetadataListItem>
                      <MetadataListItem label="District officer">{r.officerName ?? 'Not yet assigned'}</MetadataListItem>
                      <MetadataListItem label="Next step">{r.interest.nextAction ? `${r.interest.nextAction}${r.interest.nextActionDue ? ` · by ${formatDate(r.interest.nextActionDue)}` : ''}` : '—'}</MetadataListItem>
                    </MetadataList>
                  </Grid>
                  {r.activities.length > 0 ? (
                    <Collapsible trigger={`Follow-up history (${r.activities.length})`}>
                      <List hasDividers density="compact">
                        {r.activities.map((a) => (
                          <ListItem
                            key={a.activity.id}
                            label={a.activity.summary}
                            description={`${formatDate(a.activity.occurredOn)} · ${a.activity.activityType.toLowerCase()}${a.actorName ? ` · ${a.actorName}` : ''}${a.activity.nextAction ? ` · next: ${a.activity.nextAction}` : ''}`}
                          />
                        ))}
                      </List>
                    </Collapsible>
                  ) : null}
                </VStack>
              </Card>
            ))}
          </VStack>
        )}
      </VStack>
    </Section>
  );
}

/* ───────────────────────── Partnerships ───────────────────────── */

export async function PartnershipsView({actor, projectBase}: {actor: Actor; projectBase: string}) {
  const rows = await listOwnPartnerships(actor);
  return (
    <Section variant="transparent" padding={6}>
      <VStack gap={5}>
        <PageHeader title="Partnerships" description="Formal partnership records your organization is a party to. These are recorded by the District CSR Cell from signed agreements." />
        {rows.length === 0 ? (
          <EmptyState title="No partnerships recorded yet" description="When an expression of interest becomes a signed agreement, the district records it here with every party’s responsibilities." />
        ) : (
          <VStack gap={3}>
            {rows.map((r) => (
              <Card key={r.partnership.id}>
                <VStack gap={3}>
                  <HStack hAlign="between" vAlign="start" wrap="wrap" gap={2}>
                    <VStack gap={1}>
                      <Link href={`${projectBase}/${r.projectId}`} isStandalone>
                        <Text weight="semibold" size="lg">
                          {r.projectTitle}
                        </Text>
                      </Link>
                      <Text type="supporting" size="sm">
                        {r.projectRef} · {SECTOR_META[r.sector].label} · {r.blockName} block
                      </Text>
                    </VStack>
                    <HStack gap={1} wrap="wrap">
                      <Badge variant={r.partnership.status === 'ACTIVE' ? 'success' : 'neutral'} label={r.partnership.status === 'ACTIVE' ? 'Active' : r.partnership.status.charAt(0) + r.partnership.status.slice(1).toLowerCase()} />
                      <ProjectStatusBadge status={r.projectStatus} />
                      <DemoTag isDemo={r.partnership.isDemo} compact />
                    </HStack>
                  </HStack>
                  <MetadataList columns="multi">
                    <MetadataListItem label="Agreement reference">{r.partnership.agreementReference}</MetadataListItem>
                    <MetadataListItem label="Effective">{`${formatDate(r.partnership.effectiveDate)} – ${formatDate(r.partnership.endDate)}`}</MetadataListItem>
                    <MetadataListItem label="Your role">{r.myRole === 'CSR_FUNDER' ? 'CSR funder' : 'Implementing agency'}</MetadataListItem>
                    <MetadataListItem label="Reporting">{r.partnership.reportingSchedule.toLowerCase()}</MetadataListItem>
                  </MetadataList>
                  <MetadataList>
                    <MetadataListItem label="Parties">{r.parties.map((p) => `${p.name} (${p.role === 'CSR_FUNDER' ? 'CSR funder' : 'implementing agency'})`).join(', ')}</MetadataListItem>
                    <MetadataListItem label="Responsibilities">{r.partnership.responsibilities ?? '—'}</MetadataListItem>
                  </MetadataList>
                </VStack>
              </Card>
            ))}
          </VStack>
        )}
      </VStack>
    </Section>
  );
}

/* ───────────────────────── Monitoring ───────────────────────── */

export async function MonitoringView({actor, projectBase, title, description}: {actor: Actor; projectBase: string; title: string; description: string}) {
  const {projects} = await partnerMonitoring(actor);
  return (
    <Section variant="transparent" padding={6}>
      <VStack gap={5}>
        <PageHeader title={title} description={description} />
        {projects.length === 0 ? (
          <EmptyState title="Nothing to monitor yet" description="Projects appear here once your organization is a party to a recorded partnership." />
        ) : (
          projects.map((p) => (
            <Card key={p.id}>
              <VStack gap={4}>
                <HStack hAlign="between" vAlign="start" wrap="wrap" gap={2}>
                  <VStack gap={1}>
                    <Link href={`${projectBase}/${p.id}`} isStandalone>
                      <Text weight="semibold" size="lg">
                        {p.title}
                      </Text>
                    </Link>
                    <Text type="supporting" size="sm">
                      {p.referenceNumber} · {SECTOR_META[p.sector].label} · {p.blockName} block · {formatDate(p.startDate)} – {formatDate(p.expectedCompletionDate)}
                    </Text>
                  </VStack>
                  <HStack gap={1}>
                    <ProjectStatusBadge status={p.status} />
                    <DemoTag isDemo={p.isDemo} compact />
                  </HStack>
                </HStack>
                <ProgressBar label="Average milestone completion" value={p.progress} hasValueLabel variant={p.status === 'DELAYED' ? 'warning' : 'accent'} />
                <Grid columns={{minWidth: 320, repeat: 'fit'}} gap={4} align="start">
                  <VStack gap={2}>
                    <Heading level={3}>Milestones</Heading>
                    <Table density="compact">
                      <TableHeader>
                        <TableRow>
                          <TableHeaderCell>Milestone</TableHeaderCell>
                          <TableHeaderCell>Due</TableHeaderCell>
                          <TableHeaderCell>Progress</TableHeaderCell>
                          <TableHeaderCell>Status</TableHeaderCell>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {p.milestones.map((m) => (
                          <TableRow key={m.id}>
                            <TableCell>{m.title}</TableCell>
                            <TableCell>{formatDate(m.dueDate)}</TableCell>
                            <TableCell>{m.progressPercent}%</TableCell>
                            <TableCell>
                              <Badge variant={MILESTONE_LABEL[m.status].tone} label={MILESTONE_LABEL[m.status].label} />
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </VStack>
                  <VStack gap={2}>
                    <Heading level={3}>Financial position (latest report)</Heading>
                    {p.latestFinancial ? (
                      <MetadataList>
                        <MetadataListItem label="Estimated project cost">{formatINR(p.estimatedBudget)}</MetadataListItem>
                        <MetadataListItem label="Approved project cost">{formatINR(p.approvedBudget)}</MetadataListItem>
                        {FINANCIAL_CATEGORIES.filter((c) => c.key in p.financialTotals).map((c) => (
                          <MetadataListItem key={c.key} label={c.label}>
                            {formatINR(p.latestFinancial![c.key as 'csrCommitment'])}
                          </MetadataListItem>
                        ))}
                        <MetadataListItem label="Report period">{`${formatDate(p.latestFinancial.periodStart)} – ${formatDate(p.latestFinancial.periodEnd)} · ${p.latestFinancial.status.toLowerCase()}`}</MetadataListItem>
                      </MetadataList>
                    ) : (
                      <Text type="supporting">No financial report yet.</Text>
                    )}
                    <Text type="supporting" size="sm">
                      Categories are reported separately and never added together. Verified expenditure is recorded by the district after checking evidence.
                    </Text>
                  </VStack>
                </Grid>
                {p.indicators.length > 0 ? (
                  <VStack gap={2}>
                    <Heading level={3}>Impact indicators</Heading>
                    <Grid columns={{minWidth: 260, repeat: 'fill'}} gap={3}>
                      {p.indicators.map((i) => {
                        const latest = i.observations[0];
                        const target = Number(i.target ?? 0);
                        const actual = Number(latest?.actualValue ?? 0);
                        return (
                          <Card key={i.id} variant="muted">
                            <VStack gap={1}>
                              <Text weight="semibold">{i.name}</Text>
                              <Text type="supporting" size="sm">
                                {i.definition}
                              </Text>
                              <Text size="2xl" weight="semibold" hasTabularNumbers>
                                {latest ? formatNumber(actual) : '—'} <Text type="supporting">/ {formatNumber(target)} {i.unit}</Text>
                              </Text>
                              {target > 0 ? <ProgressBar label={`${i.name} against target`} isLabelHidden value={Math.min(actual, target)} max={target} variant="success" /> : null}
                              <Text type="supporting" size="sm">
                                {latest ? `${formatDate(latest.periodStart)} – ${formatDate(latest.periodEnd)} · ${latest.reviewStatus === 'ACCEPTED' ? 'reviewed' : 'awaiting review'}` : 'No observation reported yet'}
                              </Text>
                            </VStack>
                          </Card>
                        );
                      })}
                    </Grid>
                  </VStack>
                ) : null}
                {p.updates.length > 0 ? (
                  <Collapsible trigger={`Progress reports (${p.updates.length})`}>
                    <List hasDividers>
                      {p.updates.map((u) => (
                        <ListItem
                          key={u.id}
                          label={u.narrative}
                          description={`${formatDate(u.periodStart)} – ${formatDate(u.periodEnd)}${u.physicalProgressValue ? ` · ${formatNumber(u.physicalProgressValue)} ${u.physicalProgressUnit ?? ''}` : ''}${u.reviewComment ? ` · Reviewer: ${u.reviewComment}` : ''}`}
                          endContent={<Badge variant={u.status === 'ACCEPTED' ? 'success' : u.status === 'SUBMITTED' ? 'info' : 'warning'} label={u.status.charAt(0) + u.status.slice(1).toLowerCase()} />}
                        />
                      ))}
                    </List>
                  </Collapsible>
                ) : null}
              </VStack>
            </Card>
          ))
        )}
      </VStack>
    </Section>
  );
}

/* ───────────────────────── Documents ───────────────────────── */

export async function OrgDocumentsView({actor}: {actor: Actor}) {
  const org = await getOwnOrganization(actor);
  const docs = await listOrganizationDocuments(actor, org.id);
  const isCorporate = org.kind === 'CORPORATE';
  return (
    <Section variant="transparent" padding={6}>
      <VStack gap={5}>
        <PageHeader
          title="Organization documents"
          description={
            isCorporate
              ? 'Upload your certificate of incorporation, CSR policy, board resolution and CSR committee details. The District CSR Cell uses these for verification.'
              : 'Upload your registration certificate, CSR-1 acknowledgement, 12A/80G certificates and audited financial statements for due diligence.'
          }
        />
        <Grid columns={{minWidth: 340, repeat: 'fit'}} gap={4} align="start">
          <Card>
            <VStack gap={3}>
              <Heading level={2}>Uploaded documents</Heading>
              <DocumentList
                documents={docs.map((d) => ({id: d.id, title: d.title, documentType: d.documentType, classification: d.classification, fileName: d.fileName, sizeBytes: d.sizeBytes, version: d.version, createdAt: d.createdAt, isDemo: d.isDemo}))}
                emptyText="No documents uploaded yet."
              />
            </VStack>
          </Card>
          <Card>
            <VStack gap={3}>
              <Heading level={2}>Upload a document</Heading>
              <Text type="supporting">PDF, images or Office files up to 15 MB. Organization documents are visible only to your organization and the district team.</Text>
              <DocumentUploader
                organizationId={org.id}
                allowedTypes={['REGISTRATION_CERTIFICATE', 'FINANCIAL_STATEMENT', 'MOU', 'IMPACT_REPORT', 'OTHER']}
                defaultType="REGISTRATION_CERTIFICATE"
                allowPublic={false}
                supersedes={docs.map((d) => ({id: d.id, title: `${d.title} (v${d.version})`}))}
              />
            </VStack>
          </Card>
        </Grid>
      </VStack>
    </Section>
  );
}

/* ───────────────────────── Profile ───────────────────────── */

export async function OrgProfileView({actor}: {actor: Actor}) {
  const org = await getOwnOrganization(actor);
  const blocks = await getDb().select({name: schema.administrativeUnit.name}).from(schema.administrativeUnit).where(eq(schema.administrativeUnit.unitType, 'BLOCK'));
  const v = VERIFICATION_LABEL[org.verificationStatus];
  const isCorporate = org.kind === 'CORPORATE';
  return (
    <Section variant="transparent" padding={6}>
      <VStack gap={5}>
        <PageHeader
          title={isCorporate ? 'Company profile' : 'Organization profile'}
          description="Keep your details current. Verification fields are managed by the District CSR Cell."
          eyebrow={
            <HStack gap={1}>
              <Badge variant={v.tone} label={v.label} />
              <DemoTag isDemo={org.isDemo} compact />
            </HStack>
          }
        />
        <Card variant="muted">
          <MetadataList columns="multi">
            <MetadataListItem label="Verification status">{v.label}</MetadataListItem>
            <MetadataListItem label="Verified on">{formatDate(org.verifiedAt)}</MetadataListItem>
            <MetadataListItem label="Source checked">{org.verificationSource ?? '—'}</MetadataListItem>
            <MetadataListItem label="District note">{org.verificationNotes ?? '—'}</MetadataListItem>
          </MetadataList>
        </Card>
        <ProfileForm
          kind={org.kind}
          isVerified={org.verificationStatus === 'VERIFIED'}
          sectorOptions={Object.entries(SECTOR_META).map(([value, m]) => ({value, label: m.label}))}
          blockOptions={blocks.map((b) => b.name)}
          initial={{
            legalName: org.legalName,
            displayName: org.displayName ?? '',
            cin: org.cin ?? '',
            crn: org.crn ?? '',
            registrationReference: org.registrationReference ?? '',
            pan: org.pan ?? '',
            registeredAddress: org.registeredAddress ?? '',
            website: org.website ?? '',
            csrContactName: org.csrContactName ?? '',
            csrContactEmail: org.csrContactEmail ?? '',
            csrContactPhone: org.csrContactPhone ?? '',
            sectorsOfInterest: org.sectorsOfInterest,
            blockPreferences: org.blockPreferences,
            annualCsrProgramme: org.annualCsrProgramme ?? '',
            experienceSummary: org.experienceSummary ?? '',
            pastProjects: org.pastProjects ?? '',
            yearEstablished: org.yearEstablished,
          }}
        />
      </VStack>
    </Section>
  );
}

/* ───────────────────────── Settings ───────────────────────── */

export async function OrgSettingsView({actor, title}: {actor: Actor; title: string}) {
  const members = await listOrgMembers(actor);
  const me = members.find((m) => m.userId === actor.id);
  return (
    <Section variant="transparent" padding={6}>
      <VStack gap={5}>
        <PageHeader title={title} description="Your organization’s members, authorized contacts and your own password." />
        <MembersPanel
          canManage={me?.memberRole === 'ADMIN'}
          members={members.map((m) => ({
            id: m.id,
            name: m.name,
            email: m.email,
            designation: m.designation,
            memberRole: m.memberRole,
            isAuthorizedContact: m.isAuthorizedContact,
            isActive: m.isActive,
            lastLogin: m.lastLoginAt ? formatDateTime(m.lastLoginAt) : 'never',
          }))}
        />
        <PasswordForm />
      </VStack>
    </Section>
  );
}
