import {notFound, redirect} from 'next/navigation';
import {eq} from 'drizzle-orm';
import {requirePageActor} from '@/server/authz';
import {getDb, schema} from '@/server/db';

/** Resolves an organization id to its kind-specific admin page. */
export default async function OrganizationRedirect({params}: {params: Promise<{id: string}>}) {
  await requirePageActor({workspace: 'admin', permission: 'org.view_all'});
  const {id} = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [o] = await getDb().select({kind: schema.organization.kind}).from(schema.organization).where(eq(schema.organization.id, id));
  if (!o) notFound();
  redirect(o.kind === 'CORPORATE' ? `/admin/corporates/${id}` : `/admin/implementing-agencies/${id}`);
}
