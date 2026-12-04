import {NextResponse} from 'next/server';
import {z} from 'zod';
import {requireActor} from '@/server/authz';
import {uploadDocument} from '@/server/services/documents';
import {toActionError} from '@/server/action';
import {schema} from '@/server/db';

const Meta = z.object({
  projectId: z.string().uuid().optional().nullable(),
  organizationId: z.string().uuid().optional().nullable(),
  documentType: z.enum(schema.docTypeEnum.enumValues),
  classification: z.enum(schema.docClassEnum.enumValues).default('INTERNAL'),
  title: z.string().trim().min(2, 'Add a document title').max(200),
  supersedesId: z.string().uuid().optional().nullable(),
});

/** Multipart upload: fields projectId|organizationId, documentType, classification, title, file. */
export async function POST(req: Request) {
  try {
    const actor = await requireActor('document.upload');
    const form = await req.formData();
    const file = form.get('file');
    if (!(file instanceof File)) return NextResponse.json({ok: false, error: 'Choose a file to upload.'}, {status: 400});
    const meta = Meta.safeParse({
      projectId: form.get('projectId') || null,
      organizationId: form.get('organizationId') || null,
      documentType: form.get('documentType'),
      classification: form.get('classification') || 'INTERNAL',
      title: form.get('title') || file.name,
      supersedesId: form.get('supersedesId') || null,
    });
    if (!meta.success) return NextResponse.json({ok: false, error: meta.error.issues[0]?.message ?? 'Invalid upload'}, {status: 400});
    const row = await uploadDocument(actor, {...meta.data, file});
    return NextResponse.json({ok: true, data: {id: row.id, title: row.title, version: row.version}});
  } catch (err) {
    const status = (err as {status?: number}).status ?? 500;
    return NextResponse.json(toActionError(err), {status: status >= 400 && status < 600 ? status : 500});
  }
}
