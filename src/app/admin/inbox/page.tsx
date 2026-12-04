import type {Metadata} from 'next';
import {and, count, desc, eq, ilike, or, type SQL} from 'drizzle-orm';
import {Layout, LayoutContent} from '@astryxdesign/core/Layout';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Card} from '@astryxdesign/core/Card';
import {Text} from '@astryxdesign/core/Text';
import {Badge} from '@astryxdesign/core/Badge';
import {Link} from '@astryxdesign/core/Link';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {requirePageActor} from '@/server/authz';
import {getDb, schema} from '@/server/db';
import {formatDateTime} from '@/lib/format';
import {PageHeader} from '@/components/ui/common';
import {UrlFilters, type FilterField} from '@/components/reports/url-filters';
import {ContactStatusSelect} from '@/components/reports/master-data';
import {UrlPagination} from '@/components/admin/url-pagination';

export const metadata: Metadata = {title: 'Contact inbox'};
const SUBJECTS: Record<string, string> = {GENERAL: 'General', PARTNERSHIP: 'Partnership', DATA_CORRECTION: 'Data correction', ACCESSIBILITY: 'Accessibility'};
const STATUSES: Record<string, string> = {NEW: 'New', IN_PROGRESS: 'In progress', RESOLVED: 'Resolved', SPAM: 'Spam'};
const PAGE_SIZE = 20;

export default async function InboxPage({searchParams}: {searchParams: Promise<Record<string, string | string[] | undefined>>}) {
  await requirePageActor({workspace: 'admin', permission: 'contact.view', next: '/admin/inbox'});
  const sp = await searchParams;
  const g = (k: string) => {
    const v = sp[k];
    return ((Array.isArray(v) ? v[0] : v) ?? '').trim();
  };
  const status = g('status').split(',').filter((s) => s in STATUSES);
  const subject = g('subject').split(',').filter((s) => s in SUBJECTS);
  const q = g('q').slice(0, 100);
  const page = Math.max(1, Number(g('page')) || 1);
  const c = schema.contactMessage;
  const conds: SQL[] = [];
  if (status.length) conds.push(or(...status.map((s) => eq(c.status, s)))!);
  if (subject.length) conds.push(or(...subject.map((s) => eq(c.subject, s)))!);
  if (q) conds.push(or(ilike(c.name, `%${q}%`), ilike(c.email, `%${q}%`), ilike(c.message, `%${q}%`), ilike(c.organization, `%${q}%`))!);
  const where = conds.length ? and(...conds) : undefined;
  const db = getDb();
  const [rows, [{n}], byStatus, bySubject] = await Promise.all([
    db.select().from(c).where(where).orderBy(desc(c.createdAt)).limit(PAGE_SIZE).offset((page - 1) * PAGE_SIZE),
    db.select({n: count()}).from(c).where(where),
    db.select({k: c.status, n: count()}).from(c).groupBy(c.status),
    db.select({k: c.subject, n: count()}).from(c).groupBy(c.subject),
  ]);
  const cnt = (list: Array<{k: string; n: number}>, k: string) => list.find((x) => x.k === k)?.n ?? 0;
  const fields: FilterField[] = [
    {key: 'q', label: 'Search', type: 'text', placeholder: 'Name, email, message'},
    {key: 'status', label: 'Status', type: 'multi', options: Object.entries(STATUSES).map(([value, label]) => ({value, label, count: cnt(byStatus, value)}))},
    {key: 'subject', label: 'Subject', type: 'multi', options: Object.entries(SUBJECTS).map(([value, label]) => ({value, label, count: cnt(bySubject, value)}))},
  ];
  return (
    <Layout
      height="auto"
      contentWidth={1100}
      content={
        <LayoutContent padding={6}>
          <VStack gap={5}>
            <PageHeader title="Contact inbox" description="Messages sent through the public contact form. Reply from your official email and record progress here." breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Inbox'}]} />
            <UrlFilters fields={fields} resultCount={n} resultLabel="messages" />
            {rows.length === 0 ? (
              <Card>
                <EmptyState title="No messages" description="New messages from the public contact form appear here." />
              </Card>
            ) : (
              rows.map((m) => (
                <Card key={m.id}>
                  <VStack gap={2}>
                    <HStack hAlign="between" vAlign="start" gap={3} wrap="wrap">
                      <VStack gap={0}>
                        <HStack gap={2} vAlign="center">
                          <Text weight="semibold">{m.name}</Text>
                          <Badge label={SUBJECTS[m.subject] ?? m.subject} variant={m.subject === 'DATA_CORRECTION' ? 'orange' : m.subject === 'PARTNERSHIP' ? 'blue' : 'neutral'} />
                          {m.status === 'NEW' ? <Badge label="New" variant="teal" /> : null}
                        </HStack>
                        <Text size="sm" type="supporting">
                          <Link href={`mailto:${m.email}`}>{m.email}</Link>
                          {m.organization ? ` · ${m.organization}` : ''} · {formatDateTime(m.createdAt)}
                        </Text>
                      </VStack>
                      <ContactStatusSelect id={m.id} status={m.status} />
                    </HStack>
                    <Text>{m.message}</Text>
                  </VStack>
                </Card>
              ))
            )}
            <UrlPagination page={page} pageSize={PAGE_SIZE} total={n} />
          </VStack>
        </LayoutContent>
      }
    />
  );
}
