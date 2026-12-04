import {Layout, LayoutContent} from '@astryxdesign/core/Layout';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Card} from '@astryxdesign/core/Card';
import {Button} from '@astryxdesign/core/Button';
import {Link} from '@astryxdesign/core/Link';
import {Text} from '@astryxdesign/core/Text';
import {Badge} from '@astryxdesign/core/Badge';
import {Banner} from '@astryxdesign/core/Banner';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {Table, TableBody, TableCell, TableHeader, TableHeaderCell, TableRow} from '@astryxdesign/core/Table';
import {requirePageActor} from '@/server/authz';
import {deptReviewQueue} from '@/server/services/department';
import {PageHeader, ProjectStatusBadge, DemoTag} from '@/components/ui/common';
import {SECTOR_META, formatDate, formatINRCompact} from '@/lib/format';

export const metadata = {title: 'Review queue'};

const daysSince = (d: Date) => Math.max(0, Math.floor((Date.now() - d.getTime()) / 86400000));

export default async function DepartmentReviewsPage() {
  const actor = await requirePageActor({workspace: 'department', permission: 'project.review_department'});
  const rows = await deptReviewQueue(actor);
  const mine = rows.filter((r) => r.reviewerUserId === actor.id).length;

  return (
    <Layout
      height="auto"
      contentWidth={1200}
      content={
        <LayoutContent padding={6}>
          <VStack gap={5}>
            <PageHeader
              title="Review queue"
              description="Proposals from your department waiting for verification. Assigned-to-you items come first, then the longest waiting."
              breadcrumbs={[{label: 'Department', href: '/department/dashboard'}, {label: 'Reviews'}]}
            />
            <Banner
              status="info"
              title="How department review works"
              description="1. Start review on a submitted proposal. 2. Check site, need, cost and O&M, then record your verification to recommend it to the District CSR Cell — or return it with clear reasons. Only the competent authority can approve a project for listing."
            />
            <HStack gap={2}>
              <Badge variant="info" label={`${rows.length} waiting`} />
              <Badge variant={mine ? 'warning' : 'neutral'} label={`${mine} assigned to you`} />
            </HStack>
            <Card padding={0}>
              {rows.length === 0 ? (
                <EmptyState title="Nothing to review" description="New submissions from your department will appear here, and you will be notified." />
              ) : (
                <Table hasHover>
                  <TableHeader>
                    <TableRow>
                      <TableHeaderCell>Proposal</TableHeaderCell>
                      <TableHeaderCell>Sector</TableHeaderCell>
                      <TableHeaderCell>Block</TableHeaderCell>
                      <TableHeaderCell>Est. cost</TableHeaderCell>
                      <TableHeaderCell>Status</TableHeaderCell>
                      <TableHeaderCell>Waiting</TableHeaderCell>
                      <TableHeaderCell>Action</TableHeaderCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((r) => (
                      <TableRow key={r.id}>
                        <TableCell>
                          <VStack gap={0.5}>
                            <Link href={`/department/projects/${r.id}?view=review`}>{r.title}</Link>
                            <HStack gap={1} wrap="wrap" vAlign="center">
                              <Text type="supporting" size="sm">
                                {r.referenceNumber}
                              </Text>
                              {r.reviewerUserId === actor.id ? <Badge variant="warning" label="Assigned to you" /> : null}
                              <DemoTag isDemo={r.isDemo} compact />
                            </HStack>
                          </VStack>
                        </TableCell>
                        <TableCell>{SECTOR_META[r.sector].label}</TableCell>
                        <TableCell>{r.blockName}</TableCell>
                        <TableCell>{formatINRCompact(r.estimatedBudget)}</TableCell>
                        <TableCell>
                          <ProjectStatusBadge status={r.status} />
                        </TableCell>
                        <TableCell>
                          <Text hasTabularNumbers>{`${daysSince(r.updatedAt)} days`}</Text>
                          <Text type="supporting" size="sm" display="block">
                            since {formatDate(r.updatedAt)}
                          </Text>
                        </TableCell>
                        <TableCell>
                          <Button size="sm" variant={r.status === 'SUBMITTED' ? 'primary' : 'secondary'} href={`/department/projects/${r.id}?view=review`} label={r.status === 'SUBMITTED' ? 'Start review' : 'Continue'} />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </Card>
          </VStack>
        </LayoutContent>
      }
    />
  );
}
