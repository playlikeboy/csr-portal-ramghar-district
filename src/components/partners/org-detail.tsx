import 'server-only';
import {notFound} from 'next/navigation';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Grid} from '@astryxdesign/core/Grid';
import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Badge} from '@astryxdesign/core/Badge';
import {Link} from '@astryxdesign/core/Link';
import {MetadataList, MetadataListItem} from '@astryxdesign/core/MetadataList';
import {Table, TableHeader, TableBody, TableRow, TableCell, TableHeaderCell} from '@astryxdesign/core/Table';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Banner} from '@astryxdesign/core/Banner';
import type {Actor} from '@/server/authz';
import {can} from '@/server/rbac';
import {getOrganizationDetail, type OrgKind} from '@/server/services/org-admin';
import {listOrganizationDocuments} from '@/server/services/documents';
import {INTEREST_LABEL, SECTOR_META, VERIFICATION_LABEL, formatDate, formatDateTime, formatINR} from '@/lib/format';
import type {Sector} from '@/server/db/schema';
import {DemoTag, PageHeader} from '@/components/ui/common';
import {DocumentList} from '@/components/documents/document-list';
import {VerifyPanel} from './verify-panel';

const PARTNERSHIP_TONE = {DRAFT: 'neutral', ACTIVE: 'success', COMPLETED: 'info', TERMINATED: 'error'} as const;

export async function OrgDetail({actor, id, kind}: {actor: Actor; id: string; kind: OrgKind}) {
  const detail = await getOrganizationDetail(id);
  if (!detail || detail.org.kind !== kind) notFound();
  const {org, members, interests, partnerships, verifierName, history} = detail;
  const documents = await listOrganizationDocuments(actor, id);
  const base = kind === 'CORPORATE' ? '/admin/corporates' : '/admin/implementing-agencies';
  const v = VERIFICATION_LABEL[org.verificationStatus];

  return (
    <VStack gap={5} padding={6}>
      <PageHeader
        title={org.legalName}
        description={org.displayName && org.displayName !== org.legalName ? `Public name: ${org.displayName}` : undefined}
        breadcrumbs={[
          {label: 'Command centre', href: '/admin/dashboard'},
          {label: kind === 'CORPORATE' ? 'Corporates' : 'Implementing agencies', href: base},
          {label: org.legalName},
        ]}
        eyebrow={
          <HStack gap={1} wrap="wrap">
            <Badge variant={v.tone} label={v.label} />
            {org.isDemo ? <DemoTag /> : null}
          </HStack>
        }
      />
      {org.verificationStatus !== 'VERIFIED' ? (
        <Banner
          status="warning"
          title="Not verified"
          description="Registration on the portal does not certify this organization. Do not formalize a partnership until due diligence is recorded."
        />
      ) : null}
      <Grid columns={{minWidth: 360, repeat: 'fit'}} gap={4} align="start">
        <VStack gap={4}>
          <Card>
            <VStack gap={3}>
              <Heading level={2}>Profile</Heading>
              <MetadataList columns={2}>
                <MetadataListItem label="Organization type">{org.organizationType.replace(/_/g, ' ').toLowerCase()}</MetadataListItem>
                <MetadataListItem label="CIN">{org.cin ?? '—'}</MetadataListItem>
                <MetadataListItem label="CSR-1 registration (CRN)">{org.crn ?? '—'}</MetadataListItem>
                <MetadataListItem label="Other registration">{org.registrationReference ?? '—'}</MetadataListItem>
                <MetadataListItem label="Website">{org.website ? <Link href={org.website} isExternalLink>{org.website}</Link> : '—'}</MetadataListItem>
                <MetadataListItem label="Year established">{org.yearEstablished ?? '—'}</MetadataListItem>
                <MetadataListItem label="CSR contact">{org.csrContactName ? `${org.csrContactName}${org.csrContactEmail ? ` · ${org.csrContactEmail}` : ''}` : '—'}</MetadataListItem>
                <MetadataListItem label="Registered on portal">{formatDate(org.createdAt)}</MetadataListItem>
              </MetadataList>
              <VStack gap={1}>
                <Text weight="medium">Sectors of interest</Text>
                <HStack gap={1} wrap="wrap">
                  {org.sectorsOfInterest.length ? org.sectorsOfInterest.map((s) => <Badge key={s} variant={SECTOR_META[s as Sector]?.color ?? 'neutral'} label={SECTOR_META[s as Sector]?.label ?? s} />) : <Text type="supporting">Not specified</Text>}
                </HStack>
              </VStack>
              <VStack gap={1}>
                <Text weight="medium">Block preferences</Text>
                <Text type="supporting">{org.blockPreferences.length ? org.blockPreferences.join(', ') : 'Any block'}</Text>
              </VStack>
              {org.annualCsrProgramme ? (
                <VStack gap={1}>
                  <Text weight="medium">Annual CSR programme (voluntarily supplied)</Text>
                  <Text as="p">{org.annualCsrProgramme}</Text>
                </VStack>
              ) : null}
              {org.experienceSummary ? (
                <VStack gap={1}>
                  <Text weight="medium">Experience</Text>
                  <Text as="p">{org.experienceSummary}</Text>
                </VStack>
              ) : null}
            </VStack>
          </Card>

          <Card>
            <VStack gap={3}>
              <Heading level={2}>Expressions of interest</Heading>
              <Text type="supporting" size="sm">
                An expression of interest is not a CSR commitment.
              </Text>
              {interests.length === 0 ? (
                <EmptyState isCompact title="No expressions of interest yet" />
              ) : (
                <Table density="compact" hasHover>
                  <TableHeader>
                    <TableRow>
                      <TableHeaderCell>Project</TableHeaderCell>
                      <TableHeaderCell>Status</TableHeaderCell>
                      <TableHeaderCell>Indicative</TableHeaderCell>
                      <TableHeaderCell>Received</TableHeaderCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {interests.map((i) => (
                      <TableRow key={i.id}>
                        <TableCell>
                          <Link href={`/admin/partner-interests/${i.id}`}>{i.projectRef}</Link>
                          <Text type="supporting" size="sm" display="block">
                            {i.projectTitle}
                          </Text>
                        </TableCell>
                        <TableCell>{INTEREST_LABEL[i.status]}</TableCell>
                        <TableCell>{formatINR(i.indicativeAmount)}</TableCell>
                        <TableCell>{formatDate(i.createdAt)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </VStack>
          </Card>

          <Card>
            <VStack gap={3}>
              <Heading level={2}>Partnerships</Heading>
              {partnerships.length === 0 ? (
                <EmptyState isCompact title="No partnership records" />
              ) : (
                <Table density="compact" hasHover>
                  <TableHeader>
                    <TableRow>
                      <TableHeaderCell>Agreement</TableHeaderCell>
                      <TableHeaderCell>Project</TableHeaderCell>
                      <TableHeaderCell>Role</TableHeaderCell>
                      <TableHeaderCell>Status</TableHeaderCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {partnerships.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell>
                          <Link href={`/admin/partnerships/${p.id}`}>{p.agreementReference}</Link>
                          <Text type="supporting" size="sm" display="block">
                            From {formatDate(p.effectiveDate)}
                          </Text>
                        </TableCell>
                        <TableCell>
                          <Link href={`/admin/projects/${p.projectId}`}>{p.projectRef}</Link>
                        </TableCell>
                        <TableCell>{p.partyRole === 'CSR_FUNDER' ? 'CSR funder' : 'Implementing agency'}</TableCell>
                        <TableCell>
                          <Badge variant={PARTNERSHIP_TONE[p.status]} label={p.status.toLowerCase()} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </VStack>
          </Card>

          <Card>
            <VStack gap={3}>
              <Heading level={2}>Documents</Heading>
              <DocumentList documents={documents} emptyText="No registration or verification documents uploaded" />
            </VStack>
          </Card>
        </VStack>

        <VStack gap={4}>
          <Card>
            <VStack gap={2}>
              <Heading level={3}>Verification record</Heading>
              <MetadataList>
                <MetadataListItem label="Status">
                  <Badge variant={v.tone} label={v.label} />
                </MetadataListItem>
                <MetadataListItem label="Source checked">{org.verificationSource ?? '—'}</MetadataListItem>
                <MetadataListItem label="Notes">{org.verificationNotes ?? '—'}</MetadataListItem>
                <MetadataListItem label="Verified on">{formatDate(org.verifiedAt)}</MetadataListItem>
                <MetadataListItem label="Verified by">{verifierName ?? '—'}</MetadataListItem>
              </MetadataList>
            </VStack>
          </Card>
          {can(actor.role, 'org.verify') ? (
            <VerifyPanel organizationId={org.id} current={org.verificationStatus} currentSource={org.verificationSource} currentNotes={org.verificationNotes} kind={kind} />
          ) : null}
          <Card>
            <VStack gap={2}>
              <Heading level={3}>Members</Heading>
              {members.length === 0 ? (
                <Text type="supporting">No user accounts linked.</Text>
              ) : (
                members.map((m) => (
                  <VStack key={m.id} gap={0}>
                    <HStack gap={1} vAlign="center" wrap="wrap">
                      <Text weight="medium">{m.name}</Text>
                      {m.isAuthorizedContact ? <Badge variant="teal" label="Authorized contact" /> : null}
                      {!m.isActive ? <Badge variant="neutral" label="Inactive" /> : null}
                    </HStack>
                    <Text type="supporting" size="sm">
                      {m.designation ?? m.memberRole} · {m.email}
                    </Text>
                  </VStack>
                ))
              )}
            </VStack>
          </Card>
          <Card>
            <VStack gap={2}>
              <Heading level={3}>Change history</Heading>
              {history.length === 0 ? (
                <Text type="supporting">No recorded changes.</Text>
              ) : (
                history.map((h) => (
                  <VStack key={h.id} gap={0}>
                    <Text size="sm">{h.summary ?? h.action}</Text>
                    <Text type="supporting" size="sm">
                      {formatDateTime(h.createdAt)} · {h.actorName ?? 'System'}
                    </Text>
                  </VStack>
                ))
              )}
            </VStack>
          </Card>
        </VStack>
      </Grid>
    </VStack>
  );
}
