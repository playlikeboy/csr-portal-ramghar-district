import {NextResponse} from 'next/server';
import {revalidatePath, revalidateTag} from 'next/cache';
import {and, eq, isNull} from 'drizzle-orm';
import {audit} from '@/server/audit';
import {requireActor} from '@/server/authz';
import {CSR_CACHE_TAGS} from '@/server/cache';
import {getDb, schema} from '@/server/db';
import {can, ForbiddenError, UnauthenticatedError} from '@/server/rbac';
import {assertNotFrozen} from '@/server/services/freeze';
import {deleteObject, putObject, validateUpload} from '@/server/storage';

const IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const EXT_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};
const MANAGED_COVER_PREFIX = '/api/projects/image/';

function validateCoverUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/') || trimmed.startsWith('https://')) {
    if (trimmed.length > 500) throw new Error('Image URL is too long.');
    return trimmed;
  }
  throw new Error('Image URL must start with / (portal asset) or https://.');
}

function managedKeyFromUrl(url: string | null | undefined): string | null {
  if (!url || !url.startsWith(MANAGED_COVER_PREFIX)) return null;
  const filename = url.slice(MANAGED_COVER_PREFIX.length);
  if (!/^[0-9a-f-]{36}\.(jpg|png|webp)$/i.test(filename)) return null;
  return `project-covers/${filename}`;
}

export async function POST(req: Request) {
  try {
    const actor = await requireActor();
    const ct = req.headers.get('content-type') ?? '';
    let projectId: string | null = null;
    let file: File | null = null;
    let rawUrl: string | null = null;
    let remove = false;

    if (ct.includes('multipart/form-data')) {
      const form = await req.formData();
      const rawPid = form.get('projectId');
      projectId = typeof rawPid === 'string' && rawPid.trim() ? rawPid.trim() : null;
      const rawFile = form.get('file');
      file = rawFile instanceof File && rawFile.size > 0 ? rawFile : null;
      const rawUrlField = form.get('imageUrl');
      rawUrl = typeof rawUrlField === 'string' ? rawUrlField : null;
      remove = form.get('remove') === 'true';
    } else {
      const body = (await req.json().catch(() => ({}))) as {
        projectId?: string | null;
        imageUrl?: string | null;
        remove?: boolean;
      };
      projectId = body.projectId?.trim() || null;
      rawUrl = body.imageUrl ?? null;
      remove = Boolean(body.remove);
    }

    const db = getDb();
    let project: {id: string; slug: string; referenceNumber: string; departmentId: string; coverImageUrl: string | null; status: string} | null = null;

    if (projectId) {
      if (!/^[0-9a-f-]{36}$/i.test(projectId)) {
        return NextResponse.json({ok: false, error: 'Invalid project id.'}, {status: 400});
      }
      const [found] = await db
        .select({
          id: schema.project.id,
          slug: schema.project.slug,
          referenceNumber: schema.project.referenceNumber,
          departmentId: schema.project.departmentId,
          coverImageUrl: schema.project.coverImageUrl,
          status: schema.project.status,
        })
        .from(schema.project)
        .where(and(eq(schema.project.id, projectId), isNull(schema.project.deletedAt)));

      if (!found) {
        return NextResponse.json({ok: false, error: 'Project not found.'}, {status: 404});
      }
      const allowedExisting =
        can(actor.role, 'project.publish') ||
        can(actor.role, 'content.manage') ||
        can(actor.role, 'legacy.manage') ||
        (can(actor.role, 'project.edit_own_department') &&
          actor.departmentId === found.departmentId &&
          (found.status === 'DRAFT' || found.status === 'CHANGES_REQUESTED'));
      if (!allowedExisting) throw new ForbiddenError();
      await assertNotFrozen('project', found.id);
      project = found;
    } else {
      const allowedNew =
        can(actor.role, 'project.create') ||
        can(actor.role, 'legacy.manage') ||
        can(actor.role, 'project.publish') ||
        can(actor.role, 'content.manage');
      if (!allowedNew) throw new ForbiddenError();
    }

    let nextUrl: string | null = null;
    if (remove) {
      nextUrl = null;
    } else if (file) {
      if (!IMAGE_MIMES.has(file.type)) {
        return NextResponse.json({ok: false, error: 'Only JPG, PNG, or WEBP images are allowed.'}, {status: 400});
      }
      const bytes = new Uint8Array(await file.arrayBuffer());
      const problem = validateUpload(file.name, file.type, bytes);
      if (problem) {
        return NextResponse.json({ok: false, error: problem}, {status: 400});
      }
      const ext = EXT_BY_MIME[file.type] ?? 'jpg';
      const fileId = crypto.randomUUID();
      const storageKey = `project-covers/${fileId}.${ext}`;
      await putObject(storageKey, bytes, file.type);
      nextUrl = `${MANAGED_COVER_PREFIX}${fileId}.${ext}`;
    } else if (rawUrl !== null) {
      nextUrl = validateCoverUrl(rawUrl);
    } else {
      return NextResponse.json({ok: false, error: 'Choose an image file or provide an image URL.'}, {status: 400});
    }

    if (project) {
      const oldManagedKey = managedKeyFromUrl(project.coverImageUrl);
      await db
        .update(schema.project)
        .set({coverImageUrl: nextUrl, updatedAt: new Date()})
        .where(eq(schema.project.id, project.id));

      if (oldManagedKey && project.coverImageUrl && nextUrl !== project.coverImageUrl) {
        // Another project may show the same photo, so the file goes only when nobody uses it.
        const [user] = await db.select({id: schema.project.id}).from(schema.project).where(eq(schema.project.coverImageUrl, project.coverImageUrl)).limit(1);
        if (!user) await deleteObject(oldManagedKey).catch(() => undefined);
      }

      await audit(actor, {
        action: 'project.cover_image.update',
        targetType: 'project',
        targetId: project.id,
        summary: `${project.referenceNumber}: ${nextUrl ? 'updated project cover image' : 'removed project cover image'}.`,
        before: {coverImageUrl: project.coverImageUrl},
        after: {coverImageUrl: nextUrl},
      });

      revalidateTag(CSR_CACHE_TAGS.projects, {expire: 0});
      revalidateTag(CSR_CACHE_TAGS.project(project.slug), {expire: 0});
      revalidateTag(CSR_CACHE_TAGS.seo, {expire: 0});
      revalidatePath('/');
      revalidatePath('/projects');
      revalidatePath(`/projects/${project.slug}`);
      revalidatePath(`/admin/projects/${project.id}`);
      revalidatePath(`/department/projects/${project.id}`);
    }

    return NextResponse.json({ok: true, data: {url: nextUrl}});
  } catch (err) {
    const status = err instanceof UnauthenticatedError ? 401 : err instanceof ForbiddenError ? 403 : 400;
    return NextResponse.json(
      {ok: false, error: err instanceof Error ? err.message : 'Unable to save project image.'},
      {status},
    );
  }
}
