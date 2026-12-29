import type {Metadata} from 'next';
import {and, count, desc, eq, ilike, or, type SQL} from 'drizzle-orm';
import {UrlPagination} from '@/components/admin/url-pagination';
import {RiReplyLine} from '@remixicon/react';
import {ButtonLink} from '@/components/base/buttons/button';
import {ContactStatusSelect, DeleteMessageButton} from '@/components/reports/master-data';
import {UrlFilters, type FilterField} from '@/components/reports/url-filters';
import {EmptyStateCard, PageHeader, SurfaceCard, ToneChip} from '@/components/ui/common';
import {formatDateTime} from '@/lib/format';
import {requirePageActor} from '@/server/authz';
import {getDb, schema} from '@/server/db';
import {can} from '@/server/rbac';

export const metadata: Metadata = {title: 'Contact inbox'};
const SUBJECTS: Record<string, string> = {
  GENERAL: 'General',
  PARTNERSHIP: 'Partnership',
  DATA_CORRECTION: 'Data correction',
  ACCESSIBILITY: 'Accessibility',
  GRIEVANCE: 'Grievance',
  SUGGESTION: 'Citizen suggestion',
};
const STATUSES: Record<string, string> = {NEW: 'New', IN_PROGRESS: 'In progress', RESOLVED: 'Resolved', SPAM: 'Spam'};
const PAGE_SIZE = 20;

export default async function InboxPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requirePageActor({workspace: 'admin', permission: 'contact.view', next: '/admin/inbox'});
  const sp = await searchParams;
  const g = (k: string) => {
    const v = sp[k];
    return ((Array.isArray(v) ? v[0] : v) ?? '').trim();
  };
  const status = g('status')
    .split(',')
    .filter((s) => s in STATUSES);
  const subject = g('subject')
    .split(',')
    .filter((s) => s in SUBJECTS);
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
    {
      key: 'status',
      label: 'Status',
      type: 'multi',
      options: Object.entries(STATUSES).map(([value, label]) => ({value, label, count: cnt(byStatus, value)})),
    },
    {
      key: 'subject',
      label: 'Subject',
      type: 'multi',
      options: Object.entries(SUBJECTS).map(([value, label]) => ({value, label, count: cnt(bySubject, value)})),
    },
  ];

  return (
    <div className="mx-auto flex w-full min-w-0 max-w-6xl flex-col gap-5 p-3 sm:p-4 lg:p-0">
      <PageHeader
        title="Contact inbox"
        description="Messages sent through the public contact form. Reply from your official email and record progress here."
        breadcrumbs={[{label: 'Command centre', href: '/admin/dashboard'}, {label: 'Inbox'}]}
      />
      <UrlFilters fields={fields} resultCount={n} resultLabel="messages" />
      {rows.length === 0 ? (
        <EmptyStateCard title="No messages" description="New messages from the public contact form appear here." />
      ) : (
        <div className="flex min-w-0 flex-col gap-3">
          {rows.map((m) => (
            <SurfaceCard key={m.id} className="min-w-0">
              <div className="flex min-w-0 flex-col gap-2.5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="break-words text-body-medium text-text-primary">{m.name}</span>
                      <ToneChip
                        tone={m.subject === 'GRIEVANCE' || m.subject === 'DATA_CORRECTION' ? 'orange' : m.subject === 'PARTNERSHIP' || m.subject === 'SUGGESTION' ? 'blue' : 'neutral'}
                        label={SUBJECTS[m.subject] ?? m.subject}
                      />
                      {m.status === 'NEW' ? <ToneChip tone="cyan" label="New" /> : null}
                    </div>
                    <span className="break-words text-caption-1-regular text-text-secondary">
                      <a href={`mailto:${m.email}`} className="break-all text-text-brand hover:underline">
                        {m.email}
                      </a>
                      {m.organization ? ` · ${m.organization}` : ''} · {formatDateTime(m.createdAt)}
                    </span>
                  </div>
                  <div className="flex w-full min-w-0 flex-wrap items-center gap-1.5 sm:w-auto">
                    <ContactStatusSelect id={m.id} status={m.status} />
                    <ButtonLink href={`mailto:${m.email}?subject=${encodeURIComponent(`Re: ${SUBJECTS[m.subject] ?? 'Your message'} | District CSR Cell, Ramgarh`)}`} size="small" variant="secondary" leadingIcon={RiReplyLine} aria-label={`Reply to ${m.name}`}>
                      Reply
                    </ButtonLink>
                    {can(actor.role, 'contact.delete') ? <DeleteMessageButton id={m.id} name={m.name} /> : null}
                  </div>
                </div>
                <p className="whitespace-pre-line break-words text-body-2-regular text-text-primary">{m.message}</p>
              </div>
            </SurfaceCard>
          ))}
        </div>
      )}
      <div className="min-w-0 overflow-x-auto">
        <UrlPagination page={page} pageSize={PAGE_SIZE} total={n} />
      </div>
    </div>
  );
}
