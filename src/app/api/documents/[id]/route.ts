import {NextResponse} from 'next/server';
import {eq} from 'drizzle-orm';
import {getActor} from '@/server/authz';
import {getDb, schema} from '@/server/db';
import {canAccessDocument} from '@/server/services/documents';
import {getObject} from '@/server/storage';
import {audit} from '@/server/audit';

/** Authorized download. Objects are private in R2; this is the only way to read them. */
export async function GET(_req: Request, {params}: {params: Promise<{id: string}>}) {
  const {id} = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) return new NextResponse('Not found', {status: 404});
  const [doc] = await getDb().select().from(schema.document).where(eq(schema.document.id, id));
  const actor = await getActor();
  if (!doc || !(await canAccessDocument(actor, doc))) return new NextResponse('Not found', {status: 404});
  const obj = await getObject(doc.storageKey);
  if (!obj) return new NextResponse('The file is not available in storage.', {status: 404});
  if (doc.classification !== 'PUBLIC' && actor) {
    await audit(actor, {action: 'document.download', targetType: 'document', targetId: doc.id, summary: doc.title});
  }
  return new NextResponse(obj.body, {
    headers: {
      'Content-Type': doc.mimeType,
      'Content-Disposition': `attachment; filename="${doc.fileName.replace(/"/g, '')}"`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
