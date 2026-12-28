import 'server-only';
import {asc, desc, eq} from 'drizzle-orm';
import {audit} from '../audit';
import type {Actor} from '../authz';
import {UserFacingError} from '../action';
import {getDb, schema} from '../db';
import {CSR_CACHE_TAGS, cachedQuery} from '../cache';
import type {GalleryCategory, NewsCategory, StoryCategory, StoryPhotoEntry} from '../db/schema';
import {can, ForbiddenError} from '../rbac';
import {deleteObject, putObject, validateUpload} from '../storage';
import {coverSrc} from '@/lib/cover-art';

export interface PublicGalleryRecord {
  id: string;
  src: string;
  title: string;
  titleHi: string | null;
  caption: string | null;
  captionHi: string | null;
  category: string;
  blockName: string | null;
  sourceCredit: string | null;
  ctaHref: string | null;
  showInHero: boolean;
  sortOrder: number;
  isDemo: boolean;
}

/** Icons saved as pictures are shown to the public as full scenes. Admin screens keep the saved address. */
const coverOrNull = (src: string | null): string | null => (src ? coverSrc(src) : null);

function resolveImageSrc(row: typeof schema.galleryItem.$inferSelect): string {
  if (row.storageKey) return `/api/gallery/${row.id}`;
  return row.imageUrl || '/illustrations/scenes/cover-gallery.svg';
}

export async function getPublicGallery(opts: {heroOnly?: boolean} = {}): Promise<PublicGalleryRecord[]> {
  try {
    return await cachedQuery(
      ['public-gallery', opts.heroOnly ? 'hero' : 'all'],
      [CSR_CACHE_TAGS.gallery],
      300,
      async () => {
        const rows = await getDb()
          .select()
          .from(schema.galleryItem)
          .where(eq(schema.galleryItem.isPublished, true))
          .orderBy(asc(schema.galleryItem.sortOrder), desc(schema.galleryItem.createdAt));

        return rows
          .filter((r) => !opts.heroOnly || r.showInHero)
          .map((r) => ({
            id: r.id,
            src: coverSrc(resolveImageSrc(r)),
            title: r.title,
            titleHi: r.titleHi,
            caption: r.caption,
            captionHi: r.captionHi,
            category: r.category,
            blockName: r.blockName,
            sourceCredit: r.sourceCredit,
            ctaHref: r.ctaHref,
            showInHero: r.showInHero,
            sortOrder: r.sortOrder,
            isDemo: r.isDemo,
          }));
      },
    );
  } catch {
    return [];
  }
}

export async function getAdminGallery() {
  const rows = await getDb()
    .select()
    .from(schema.galleryItem)
    .orderBy(asc(schema.galleryItem.sortOrder), desc(schema.galleryItem.createdAt));
  return rows.map((r) => ({...r, src: resolveImageSrc(r)}));
}

export async function getPublicAwards() {
  try {
    return await cachedQuery(['public-awards'], [CSR_CACHE_TAGS.awards], 900, () =>
      getDb()
        .select()
        .from(schema.awardEntry)
        .where(eq(schema.awardEntry.isPublished, true))
        .orderBy(desc(schema.awardEntry.awardYear), desc(schema.awardEntry.createdAt)),
    );
  } catch {
    return [];
  }
}

export async function getAdminAwards() {
  return getDb()
    .select()
    .from(schema.awardEntry)
    .orderBy(desc(schema.awardEntry.awardYear), desc(schema.awardEntry.createdAt));
}

export interface PublicNewsRecord {
  id: string;
  title: string;
  titleHi: string | null;
  category: string;
  summary: string;
  summaryHi: string | null;
  body: string | null;
  bodyHi: string | null;
  publishedDate: string;
  referenceCode: string | null;
  linkUrl: string | null;
  photoSrc: string | null;
  attachmentSrc: string | null;
  attachmentFileName: string | null;
  attachmentMimeType: string | null;
  attachmentSizeBytes: number | null;
  isPinned: boolean;
  isDemo: boolean;
}

function resolveNewsPhotoSrc(row: typeof schema.newsItem.$inferSelect): string | null {
  if (row.imageStorageKey) return `/api/news/${row.id}?kind=photo`;
  return row.imageUrl || null;
}

function resolveNewsAttachmentSrc(row: typeof schema.newsItem.$inferSelect): string | null {
  if (row.attachmentStorageKey) return `/api/news/${row.id}?kind=attachment`;
  return row.attachmentUrl || null;
}

const HIDDEN_PUBLIC_FILES = ['PsuNonPSUWiseReport_filled.xlsx', 'District_CSR_Management_Portal_Concept_Note.docx'];

function isHiddenPublicFile(url: string | null | undefined): boolean {
  return Boolean(url && HIDDEN_PUBLIC_FILES.some((name) => url.includes(name)));
}

function mapPublicNewsRow(row: typeof schema.newsItem.$inferSelect): PublicNewsRecord {
  const attachmentSrc = resolveNewsAttachmentSrc(row);
  const hideAttachment = isHiddenPublicFile(attachmentSrc) || isHiddenPublicFile(row.attachmentFileName);
  return {
    id: row.id,
    title: row.title,
    titleHi: row.titleHi,
    category: row.category,
    summary: row.summary,
    summaryHi: row.summaryHi,
    body: row.body,
    bodyHi: row.bodyHi,
    publishedDate: row.publishedDate,
    referenceCode: row.referenceCode,
    linkUrl: isHiddenPublicFile(row.linkUrl) ? null : row.linkUrl,
    photoSrc: coverOrNull(resolveNewsPhotoSrc(row)),
    attachmentSrc: hideAttachment ? null : attachmentSrc,
    attachmentFileName: hideAttachment ? null : row.attachmentFileName,
    attachmentMimeType: hideAttachment ? null : row.attachmentMimeType,
    attachmentSizeBytes: hideAttachment ? null : row.attachmentSizeBytes,
    isPinned: row.isPinned,
    isDemo: row.isDemo,
  };
}

export async function getPublicNews(): Promise<PublicNewsRecord[]> {
  try {
    return await cachedQuery(['public-news'], [CSR_CACHE_TAGS.news], 300, async () => {
      const rows = await getDb()
        .select()
        .from(schema.newsItem)
        .where(eq(schema.newsItem.isPublished, true))
        .orderBy(desc(schema.newsItem.isPinned), desc(schema.newsItem.publishedDate), desc(schema.newsItem.createdAt));
      return rows.map(mapPublicNewsRow);
    });
  } catch {
    return [];
  }
}

export async function getPublicNewsById(id: string): Promise<PublicNewsRecord | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  try {
    return await cachedQuery(['public-news-item', id], [CSR_CACHE_TAGS.news], 300, async () => {
      const [row] = await getDb().select().from(schema.newsItem).where(eq(schema.newsItem.id, id));
      if (!row || !row.isPublished) return null;
      return mapPublicNewsRow(row);
    });
  } catch {
    return null;
  }
}

export async function getAdminNews() {
  const rows = await getDb()
    .select()
    .from(schema.newsItem)
    .orderBy(desc(schema.newsItem.isPinned), desc(schema.newsItem.publishedDate), desc(schema.newsItem.createdAt));
  return rows.map((row) => ({
    ...row,
    photoSrc: resolveNewsPhotoSrc(row),
    attachmentSrc: resolveNewsAttachmentSrc(row),
  }));
}

const IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function validateExternalOrLocalImageUrl(raw: string): string {
  const url = raw.trim();
  if (url.startsWith('/') || url.startsWith('https://')) return url;
  throw new UserFacingError('Image URL must start with / (static asset) or https://.');
}

async function storeGalleryImageFile(id: string, file: File): Promise<{storageKey: string; mimeType: string}> {
  if (!IMAGE_MIMES.has(file.type)) {
    throw new UserFacingError('Only JPG, PNG or WEBP images are allowed for the gallery.');
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const problem = validateUpload(file.name, file.type, bytes);
  if (problem) throw new UserFacingError(problem);
  const safeName = file.name.replace(/[^\w.\-]+/g, '_').slice(-120);
  const storageKey = `gallery/${id}/${Date.now()}_${safeName}`;
  await putObject(storageKey, bytes, file.type);
  return {storageKey, mimeType: file.type};
}

export async function createGalleryPhoto(
  actor: Actor,
  input: {
    title: string;
    titleHi?: string | null;
    caption?: string | null;
    captionHi?: string | null;
    category: GalleryCategory;
    blockName?: string | null;
    sourceCredit?: string | null;
    ctaHref?: string | null;
    showInHero: boolean;
    sortOrder: number;
    isPublished: boolean;
    imageUrl?: string | null;
    file?: File | null;
  },
) {
  if (!can(actor.role, 'content.manage')) throw new ForbiddenError();

  const id = crypto.randomUUID();
  let storageKey: string | null = null;
  let mimeType: string | null = null;
  let resolvedUrl: string | null = input.imageUrl?.trim() || null;

  if (input.file && input.file.size > 0) {
    const uploaded = await storeGalleryImageFile(id, input.file);
    storageKey = uploaded.storageKey;
    mimeType = uploaded.mimeType;
    resolvedUrl = null;
  } else if (!resolvedUrl) {
    throw new UserFacingError('Upload an image file or provide an image path.');
  } else {
    resolvedUrl = validateExternalOrLocalImageUrl(resolvedUrl);
  }

  const [row] = await getDb()
    .insert(schema.galleryItem)
    .values({
      id,
      title: input.title.trim(),
      titleHi: input.titleHi?.trim() || null,
      caption: input.caption?.trim() || null,
      captionHi: input.captionHi?.trim() || null,
      category: input.category,
      blockName: input.blockName?.trim() || null,
      imageUrl: resolvedUrl,
      storageKey,
      mimeType,
      sourceCredit: input.sourceCredit?.trim() || null,
      ctaHref: input.ctaHref?.trim() || null,
      showInHero: input.showInHero,
      sortOrder: input.sortOrder,
      isPublished: input.isPublished,
      isDemo: false,
      createdBy: actor.id,
    })
    .returning();

  await audit(actor, {
    action: 'gallery.create',
    targetType: 'gallery_item',
    targetId: row.id,
    summary: `Added gallery photo "${row.title}" (${row.category}).`,
  });
  return row;
}

export async function updateGalleryPhoto(
  actor: Actor,
  input: {
    id: string;
    title: string;
    titleHi?: string | null;
    caption?: string | null;
    captionHi?: string | null;
    category: GalleryCategory;
    blockName?: string | null;
    sourceCredit?: string | null;
    ctaHref?: string | null;
    showInHero: boolean;
    sortOrder: number;
    isPublished: boolean;
    imageUrl?: string | null;
    file?: File | null;
  },
) {
  if (!can(actor.role, 'content.manage')) throw new ForbiddenError();
  const db = getDb();
  const [before] = await db.select().from(schema.galleryItem).where(eq(schema.galleryItem.id, input.id));
  if (!before) throw new UserFacingError('Gallery item not found.');

  let nextStorageKey = before.storageKey;
  let nextMimeType = before.mimeType;
  let nextImageUrl = before.imageUrl;

  if (input.file && input.file.size > 0) {
    const uploaded = await storeGalleryImageFile(input.id, input.file);
    if (before.storageKey) await deleteObject(before.storageKey).catch(() => undefined);
    nextStorageKey = uploaded.storageKey;
    nextMimeType = uploaded.mimeType;
    nextImageUrl = null;
  } else if (input.imageUrl && input.imageUrl.trim() && !input.imageUrl.trim().startsWith('/api/gallery/')) {
    const validatedUrl = validateExternalOrLocalImageUrl(input.imageUrl);
    if (validatedUrl !== before.imageUrl) {
      if (before.storageKey) await deleteObject(before.storageKey).catch(() => undefined);
      nextStorageKey = null;
      nextMimeType = null;
      nextImageUrl = validatedUrl;
    }
  }

  await db
    .update(schema.galleryItem)
    .set({
      title: input.title.trim(),
      titleHi: input.titleHi?.trim() || null,
      caption: input.caption?.trim() || null,
      captionHi: input.captionHi?.trim() || null,
      category: input.category,
      blockName: input.blockName?.trim() || null,
      imageUrl: nextImageUrl,
      storageKey: nextStorageKey,
      mimeType: nextMimeType,
      sourceCredit: input.sourceCredit?.trim() || null,
      ctaHref: input.ctaHref?.trim() || null,
      showInHero: input.showInHero,
      sortOrder: input.sortOrder,
      isPublished: input.isPublished,
      updatedAt: new Date(),
    })
    .where(eq(schema.galleryItem.id, input.id));

  await audit(actor, {
    action: 'gallery.update',
    targetType: 'gallery_item',
    targetId: input.id,
    summary: `Updated gallery photo "${input.title}" (hero=${input.showInHero}, published=${input.isPublished}).`,
  });
}

export async function reorderGalleryPhotos(
  actor: Actor,
  updates: Array<{id: string; sortOrder: number}>,
) {
  if (!can(actor.role, 'content.manage')) throw new ForbiddenError();
  const db = getDb();
  const now = new Date();
  for (const item of updates) {
    await db
      .update(schema.galleryItem)
      .set({sortOrder: item.sortOrder, updatedAt: now})
      .where(eq(schema.galleryItem.id, item.id));
  }
  await audit(actor, {
    action: 'gallery.reorder',
    targetType: 'gallery_item',
    targetId: updates[0]?.id ?? 'batch',
    summary: `Updated display order for ${updates.length} gallery slide(s).`,
  });
}

export async function deleteGalleryPhoto(actor: Actor, id: string) {
  if (!can(actor.role, 'content.manage')) throw new ForbiddenError();
  const db = getDb();
  const [before] = await db.select().from(schema.galleryItem).where(eq(schema.galleryItem.id, id));
  if (!before) throw new UserFacingError('Gallery item not found.');
  await db.delete(schema.galleryItem).where(eq(schema.galleryItem.id, id));
  if (before.storageKey) {
    await deleteObject(before.storageKey).catch(() => undefined);
  }
  await audit(actor, {
    action: 'gallery.delete',
    targetType: 'gallery_item',
    targetId: id,
    summary: `Removed gallery photo "${before.title}".`,
  });
}

export async function saveAwardEntry(
  actor: Actor,
  input: {
    id?: string | null;
    title: string;
    titleHi?: string | null;
    awardYear: string;
    category: string;
    recipientName: string;
    projectTitle?: string | null;
    blockName?: string | null;
    summary: string;
    summaryHi?: string | null;
    citationRef?: string | null;
    isPublished: boolean;
  },
) {
  if (!can(actor.role, 'content.manage')) throw new ForbiddenError();
  const db = getDb();
  const values = {
    title: input.title.trim(),
    titleHi: input.titleHi?.trim() || null,
    awardYear: input.awardYear.trim(),
    category: input.category.trim(),
    recipientName: input.recipientName.trim(),
    projectTitle: input.projectTitle?.trim() || null,
    blockName: input.blockName?.trim() || null,
    summary: input.summary.trim(),
    summaryHi: input.summaryHi?.trim() || null,
    citationRef: input.citationRef?.trim() || null,
    isPublished: input.isPublished,
  };

  if (input.id) {
    const [before] = await db.select().from(schema.awardEntry).where(eq(schema.awardEntry.id, input.id));
    if (!before) throw new UserFacingError('Award record not found.');
    await db
      .update(schema.awardEntry)
      .set({...values, updatedAt: new Date()})
      .where(eq(schema.awardEntry.id, input.id));
    await audit(actor, {action: 'award.update', targetType: 'award_entry', targetId: input.id, summary: values.title});
    return input.id;
  }

  const [row] = await db
    .insert(schema.awardEntry)
    .values({...values, isDemo: false, createdBy: actor.id})
    .returning({id: schema.awardEntry.id});
  await audit(actor, {action: 'award.create', targetType: 'award_entry', targetId: row.id, summary: values.title});
  return row.id;
}

export async function deleteAwardEntry(actor: Actor, id: string) {
  if (!can(actor.role, 'content.manage')) throw new ForbiddenError();
  const db = getDb();
  const [before] = await db.select().from(schema.awardEntry).where(eq(schema.awardEntry.id, id));
  if (!before) throw new UserFacingError('Award record not found.');
  await db.delete(schema.awardEntry).where(eq(schema.awardEntry.id, id));
  await audit(actor, {action: 'award.delete', targetType: 'award_entry', targetId: id, summary: before.title});
}

const ATTACHMENT_MIMES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/csv',
]);

async function storeNewsPhotoFile(id: string, file: File): Promise<{storageKey: string; mimeType: string}> {
  if (!IMAGE_MIMES.has(file.type)) {
    throw new UserFacingError('Only JPG, PNG or WEBP images are allowed for the news photo.');
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const problem = validateUpload(file.name, file.type, bytes);
  if (problem) throw new UserFacingError(problem);
  const safeName = file.name.replace(/[^\w.\-]+/g, '_').slice(-120);
  const storageKey = `news/${id}/photo_${Date.now()}_${safeName}`;
  await putObject(storageKey, bytes, file.type);
  return {storageKey, mimeType: file.type};
}

async function storeNewsAttachmentFile(
  id: string,
  file: File,
): Promise<{storageKey: string; fileName: string; mimeType: string; sizeBytes: number}> {
  if (!ATTACHMENT_MIMES.has(file.type)) {
    throw new UserFacingError('Allowed attachment types: PDF, DOCX, XLSX, CSV, JPG, PNG, WEBP.');
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const problem = validateUpload(file.name, file.type, bytes);
  if (problem) throw new UserFacingError(problem);
  const safeName = file.name.replace(/[^\w.\-]+/g, '_').slice(-120);
  const storageKey = `news/${id}/att_${Date.now()}_${safeName}`;
  await putObject(storageKey, bytes, file.type);
  return {
    storageKey,
    fileName: file.name.slice(0, 180),
    mimeType: file.type,
    sizeBytes: bytes.byteLength,
  };
}

function validateSafeUrl(raw: string, label: string): string {
  const url = raw.trim();
  if (url.startsWith('/') || url.startsWith('https://')) return url;
  throw new UserFacingError(`${label} must start with / or https://`);
}

export async function saveNewsItem(
  actor: Actor,
  input: {
    id?: string | null;
    title: string;
    titleHi?: string | null;
    category: NewsCategory;
    summary: string;
    summaryHi?: string | null;
    body?: string | null;
    bodyHi?: string | null;
    publishedDate: string;
    referenceCode?: string | null;
    linkUrl?: string | null;
    imageUrl?: string | null;
    attachmentUrl?: string | null;
    removePhoto?: boolean;
    removeAttachment?: boolean;
    photoFile?: File | null;
    attachmentFile?: File | null;
    isPinned: boolean;
    isPublished: boolean;
  },
) {
  if (!can(actor.role, 'content.manage')) throw new ForbiddenError();
  const db = getDb();
  const link = input.linkUrl?.trim() ? validateSafeUrl(input.linkUrl, 'Link URL') : null;
  const id = input.id || crypto.randomUUID();
  const before = input.id
    ? (await db.select().from(schema.newsItem).where(eq(schema.newsItem.id, input.id)))[0]
    : undefined;
  if (input.id && !before) throw new UserFacingError('News item not found.');

  let imageUrl: string | null = before?.imageUrl ?? null;
  let imageStorageKey: string | null = before?.imageStorageKey ?? null;
  let imageMimeType: string | null = before?.imageMimeType ?? null;

  if (input.photoFile && input.photoFile.size > 0) {
    const uploaded = await storeNewsPhotoFile(id, input.photoFile);
    if (before?.imageStorageKey) await deleteObject(before.imageStorageKey).catch(() => undefined);
    imageStorageKey = uploaded.storageKey;
    imageMimeType = uploaded.mimeType;
    imageUrl = null;
  } else if (input.removePhoto) {
    if (before?.imageStorageKey) await deleteObject(before.imageStorageKey).catch(() => undefined);
    imageStorageKey = null;
    imageMimeType = null;
    imageUrl = null;
  } else if (input.imageUrl !== undefined) {
    const nextUrl = input.imageUrl?.trim() || null;
    if (nextUrl && !nextUrl.startsWith('/api/news/')) {
      const validated = validateSafeUrl(nextUrl, 'Photo URL');
      if (validated !== before?.imageUrl) {
        if (before?.imageStorageKey) await deleteObject(before.imageStorageKey).catch(() => undefined);
        imageStorageKey = null;
        imageMimeType = null;
        imageUrl = validated;
      }
    } else if (!nextUrl && !before?.imageStorageKey) {
      imageUrl = null;
    }
  }

  let attachmentUrl: string | null = before?.attachmentUrl ?? null;
  let attachmentStorageKey: string | null = before?.attachmentStorageKey ?? null;
  let attachmentFileName: string | null = before?.attachmentFileName ?? null;
  let attachmentMimeType: string | null = before?.attachmentMimeType ?? null;
  let attachmentSizeBytes: number | null = before?.attachmentSizeBytes ?? null;

  if (input.attachmentFile && input.attachmentFile.size > 0) {
    const uploaded = await storeNewsAttachmentFile(id, input.attachmentFile);
    if (before?.attachmentStorageKey) await deleteObject(before.attachmentStorageKey).catch(() => undefined);
    attachmentStorageKey = uploaded.storageKey;
    attachmentFileName = uploaded.fileName;
    attachmentMimeType = uploaded.mimeType;
    attachmentSizeBytes = uploaded.sizeBytes;
    attachmentUrl = null;
  } else if (input.removeAttachment) {
    if (before?.attachmentStorageKey) await deleteObject(before.attachmentStorageKey).catch(() => undefined);
    attachmentStorageKey = null;
    attachmentFileName = null;
    attachmentMimeType = null;
    attachmentSizeBytes = null;
    attachmentUrl = null;
  } else if (input.attachmentUrl !== undefined) {
    const nextAtt = input.attachmentUrl?.trim() || null;
    if (nextAtt && !nextAtt.startsWith('/api/news/')) {
      const validated = validateSafeUrl(nextAtt, 'Attachment URL');
      if (validated !== before?.attachmentUrl) {
        if (before?.attachmentStorageKey) await deleteObject(before.attachmentStorageKey).catch(() => undefined);
        attachmentStorageKey = null;
        attachmentMimeType = null;
        attachmentSizeBytes = null;
        attachmentUrl = validated;
        const guessedName = validated.split('/').pop()?.split('?')[0];
        attachmentFileName = guessedName && guessedName.length > 0 ? guessedName.slice(0, 180) : 'Attachment';
      }
    } else if (!nextAtt && !before?.attachmentStorageKey) {
      attachmentUrl = null;
      attachmentFileName = null;
    }
  }

  const values = {
    title: input.title.trim(),
    titleHi: input.titleHi?.trim() || null,
    category: input.category,
    summary: input.summary.trim(),
    summaryHi: input.summaryHi?.trim() || null,
    body: input.body?.trim() || null,
    bodyHi: input.bodyHi?.trim() || null,
    publishedDate: input.publishedDate,
    referenceCode: input.referenceCode?.trim() || null,
    linkUrl: link,
    imageUrl,
    imageStorageKey,
    imageMimeType,
    attachmentUrl,
    attachmentStorageKey,
    attachmentFileName,
    attachmentMimeType,
    attachmentSizeBytes,
    isPinned: input.isPinned,
    isPublished: input.isPublished,
  };

  if (input.id) {
    await db
      .update(schema.newsItem)
      .set({...values, updatedAt: new Date()})
      .where(eq(schema.newsItem.id, input.id));
    await audit(actor, {action: 'news.update', targetType: 'news_item', targetId: input.id, summary: values.title});
    return input.id;
  }

  const [row] = await db
    .insert(schema.newsItem)
    .values({id, ...values, isDemo: false, createdBy: actor.id})
    .returning({id: schema.newsItem.id});
  await audit(actor, {action: 'news.create', targetType: 'news_item', targetId: row.id, summary: values.title});
  return row.id;
}

export async function deleteNewsItem(actor: Actor, id: string) {
  if (!can(actor.role, 'content.manage')) throw new ForbiddenError();
  const db = getDb();
  const [before] = await db.select().from(schema.newsItem).where(eq(schema.newsItem.id, id));
  if (!before) throw new UserFacingError('News item not found.');
  await db.delete(schema.newsItem).where(eq(schema.newsItem.id, id));
  if (before.imageStorageKey) await deleteObject(before.imageStorageKey).catch(() => undefined);
  if (before.attachmentStorageKey) await deleteObject(before.attachmentStorageKey).catch(() => undefined);
  await audit(actor, {action: 'news.delete', targetType: 'news_item', targetId: id, summary: before.title});
}

/* ───────────────────────── Success Stories (IT Admin Editable + Multi-Photo) ───────────────────────── */

export interface PublicStoryPhoto {
  id: string;
  src: string;
  caption: string | null;
}

export interface PublicSuccessStoryRecord {
  id: string;
  title: string;
  titleHi: string | null;
  category: string;
  summary: string;
  summaryHi: string | null;
  storyBody: string | null;
  storyBodyHi: string | null;
  blockName: string | null;
  partnerName: string | null;
  impactMetric: string | null;
  impactMetricHi: string | null;
  outcomeYear: string | null;
  projectSlug: string | null;
  coverSrc: string | null;
  photos: PublicStoryPhoto[];
  showOnHome: boolean;
  isFeatured: boolean;
  sortOrder: number;
  isDemo: boolean;
}

function resolveStoryCoverSrc(row: typeof schema.successStory.$inferSelect): string | null {
  if (row.imageStorageKey) return `/api/success-stories/${row.id}?kind=cover`;
  return row.imageUrl || null;
}

function resolveStoryPhotos(row: typeof schema.successStory.$inferSelect): PublicStoryPhoto[] {
  const list = Array.isArray(row.photos) ? row.photos : [];
  return list
    .map((p) => {
      const src = p.storageKey ? `/api/success-stories/${row.id}?kind=photo&photoId=${encodeURIComponent(p.id)}` : p.url || '';
      return {id: p.id, src, caption: p.caption ?? null};
    })
    .filter((p) => Boolean(p.src));
}

function mapPublicStoryRow(row: typeof schema.successStory.$inferSelect): PublicSuccessStoryRecord {
  return {
    id: row.id,
    title: row.title,
    titleHi: row.titleHi,
    category: row.category,
    summary: row.summary,
    summaryHi: row.summaryHi,
    storyBody: row.storyBody,
    storyBodyHi: row.storyBodyHi,
    blockName: row.blockName,
    partnerName: row.partnerName,
    impactMetric: row.impactMetric,
    impactMetricHi: row.impactMetricHi,
    outcomeYear: row.outcomeYear,
    projectSlug: row.projectSlug,
    coverSrc: coverOrNull(resolveStoryCoverSrc(row)),
    photos: resolveStoryPhotos(row).map((photo) => ({...photo, src: coverSrc(photo.src)})),
    showOnHome: row.showOnHome,
    isFeatured: row.isFeatured,
    sortOrder: row.sortOrder,
    isDemo: row.isDemo,
  };
}

export const HOME_SUCCESS_STORIES_SETTING_KEY = 'show_home_success_stories';

export async function getHomeSuccessStoriesEnabled(): Promise<boolean> {
  try {
    return await cachedQuery(['home-success-stories-enabled'], [CSR_CACHE_TAGS.stories], 300, async () => {
      const [row] = await getDb()
        .select({value: schema.systemSetting.value})
        .from(schema.systemSetting)
        .where(eq(schema.systemSetting.key, HOME_SUCCESS_STORIES_SETTING_KEY));
      if (!row) return true;
      return row.value !== false && row.value !== 'false';
    });
  } catch {
    return true;
  }
}

export async function setHomeSuccessStoriesEnabled(actor: Actor, enabled: boolean) {
  if (!can(actor.role, 'content.manage')) throw new ForbiddenError();
  await getDb()
    .insert(schema.systemSetting)
    .values({
      key: HOME_SUCCESS_STORIES_SETTING_KEY,
      value: enabled,
      description: 'Show or hide the Success Stories section on the public landing page.',
      updatedBy: actor.id,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: schema.systemSetting.key,
      set: {value: enabled, updatedBy: actor.id, updatedAt: new Date()},
    });
  await audit(actor, {
    action: 'story.home_toggle',
    targetType: 'system_setting',
    targetId: HOME_SUCCESS_STORIES_SETTING_KEY,
    summary: `Landing page Success Stories section set to ${enabled ? 'visible' : 'hidden'}.`,
  });
}

export async function getPublicSuccessStories(opts: {homeOnly?: boolean} = {}): Promise<PublicSuccessStoryRecord[]> {
  try {
    return await cachedQuery(
      ['public-success-stories', opts.homeOnly ? 'home' : 'all'],
      [CSR_CACHE_TAGS.stories],
      300,
      async () => {
        const rows = await getDb()
          .select()
          .from(schema.successStory)
          .where(eq(schema.successStory.isPublished, true))
          .orderBy(desc(schema.successStory.isFeatured), asc(schema.successStory.sortOrder), desc(schema.successStory.createdAt));
        return rows.filter((r) => !opts.homeOnly || r.showOnHome).map(mapPublicStoryRow);
      },
    );
  } catch {
    return [];
  }
}

export async function getAdminSuccessStories() {
  const rows = await getDb()
    .select()
    .from(schema.successStory)
    .orderBy(desc(schema.successStory.isFeatured), asc(schema.successStory.sortOrder), desc(schema.successStory.createdAt));
  return rows.map((row) => ({
    ...row,
    coverSrc: resolveStoryCoverSrc(row),
    resolvedPhotos: resolveStoryPhotos(row),
  }));
}

async function storeStoryImageFile(
  id: string,
  tag: string,
  file: File,
): Promise<{storageKey: string; mimeType: string}> {
  if (!IMAGE_MIMES.has(file.type)) {
    throw new UserFacingError('Only JPG, PNG or WEBP images are allowed for success story photos.');
  }
  const bytes = new Uint8Array(await file.arrayBuffer());
  const problem = validateUpload(file.name, file.type, bytes);
  if (problem) throw new UserFacingError(problem);
  const safeName = file.name.replace(/[^\w.\-]+/g, '_').slice(-120);
  const storageKey = `stories/${id}/${tag}_${Date.now()}_${safeName}`;
  await putObject(storageKey, bytes, file.type);
  return {storageKey, mimeType: file.type};
}

export async function saveSuccessStory(
  actor: Actor,
  input: {
    id?: string | null;
    title: string;
    titleHi?: string | null;
    category: StoryCategory;
    summary: string;
    summaryHi?: string | null;
    storyBody?: string | null;
    storyBodyHi?: string | null;
    blockName?: string | null;
    partnerName?: string | null;
    impactMetric?: string | null;
    impactMetricHi?: string | null;
    outcomeYear?: string | null;
    projectSlug?: string | null;
    imageUrl?: string | null;
    removeCover?: boolean;
    coverFile?: File | null;
    extraPhotoFiles?: File[];
    extraPhotoUrls?: string[];
    removePhotoIds?: string[];
    showOnHome: boolean;
    isFeatured: boolean;
    sortOrder: number;
    isPublished: boolean;
  },
) {
  if (!can(actor.role, 'content.manage')) throw new ForbiddenError();
  const db = getDb();
  const id = input.id || crypto.randomUUID();
  const before = input.id
    ? (await db.select().from(schema.successStory).where(eq(schema.successStory.id, input.id)))[0]
    : undefined;
  if (input.id && !before) throw new UserFacingError('Success story not found.');

  let imageUrl: string | null = before?.imageUrl ?? null;
  let imageStorageKey: string | null = before?.imageStorageKey ?? null;
  let imageMimeType: string | null = before?.imageMimeType ?? null;

  if (input.coverFile && input.coverFile.size > 0) {
    const uploaded = await storeStoryImageFile(id, 'cover', input.coverFile);
    if (before?.imageStorageKey) await deleteObject(before.imageStorageKey).catch(() => undefined);
    imageStorageKey = uploaded.storageKey;
    imageMimeType = uploaded.mimeType;
    imageUrl = null;
  } else if (input.removeCover) {
    if (before?.imageStorageKey) await deleteObject(before.imageStorageKey).catch(() => undefined);
    imageStorageKey = null;
    imageMimeType = null;
    imageUrl = null;
  } else if (input.imageUrl !== undefined) {
    const nextUrl = input.imageUrl?.trim() || null;
    if (nextUrl && !nextUrl.startsWith('/api/success-stories/')) {
      const validated = validateSafeUrl(nextUrl, 'Cover photo URL');
      if (validated !== before?.imageUrl) {
        if (before?.imageStorageKey) await deleteObject(before.imageStorageKey).catch(() => undefined);
        imageStorageKey = null;
        imageMimeType = null;
        imageUrl = validated;
      }
    } else if (!nextUrl && !before?.imageStorageKey) {
      imageUrl = null;
    }
  }

  const removeSet = new Set(input.removePhotoIds ?? []);
  const keptPhotos: StoryPhotoEntry[] = [];
  for (const existing of Array.isArray(before?.photos) ? before.photos : []) {
    if (removeSet.has(existing.id)) {
      if (existing.storageKey) await deleteObject(existing.storageKey).catch(() => undefined);
      continue;
    }
    keptPhotos.push(existing);
  }

  for (const f of input.extraPhotoFiles ?? []) {
    if (!f || f.size === 0) continue;
    const pid = crypto.randomUUID();
    const uploaded = await storeStoryImageFile(id, `p_${pid.slice(0, 8)}`, f);
    keptPhotos.push({id: pid, storageKey: uploaded.storageKey, mimeType: uploaded.mimeType, caption: null});
  }

  for (const rawUrl of input.extraPhotoUrls ?? []) {
    const trimmed = rawUrl.trim();
    if (!trimmed) continue;
    const validated = validateSafeUrl(trimmed, 'Photo URL');
    if (!keptPhotos.some((p) => p.url === validated)) {
      keptPhotos.push({id: crypto.randomUUID(), url: validated, caption: null});
    }
  }

  const values = {
    title: input.title.trim(),
    titleHi: input.titleHi?.trim() || null,
    category: input.category,
    summary: input.summary.trim(),
    summaryHi: input.summaryHi?.trim() || null,
    storyBody: input.storyBody?.trim() || null,
    storyBodyHi: input.storyBodyHi?.trim() || null,
    blockName: input.blockName?.trim() || null,
    partnerName: input.partnerName?.trim() || null,
    impactMetric: input.impactMetric?.trim() || null,
    impactMetricHi: input.impactMetricHi?.trim() || null,
    outcomeYear: input.outcomeYear?.trim() || null,
    projectSlug: input.projectSlug?.trim() || null,
    imageUrl,
    imageStorageKey,
    imageMimeType,
    photos: keptPhotos,
    showOnHome: input.showOnHome,
    isFeatured: input.isFeatured,
    sortOrder: input.sortOrder,
    isPublished: input.isPublished,
  };

  if (input.id) {
    await db
      .update(schema.successStory)
      .set({...values, updatedAt: new Date()})
      .where(eq(schema.successStory.id, input.id));
    await audit(actor, {action: 'story.update', targetType: 'success_story', targetId: input.id, summary: values.title});
    return input.id;
  }

  const [row] = await db
    .insert(schema.successStory)
    .values({id, ...values, isDemo: false, createdBy: actor.id})
    .returning({id: schema.successStory.id});
  await audit(actor, {action: 'story.create', targetType: 'success_story', targetId: row.id, summary: values.title});
  return row.id;
}

export async function deleteSuccessStory(actor: Actor, id: string) {
  if (!can(actor.role, 'content.manage')) throw new ForbiddenError();
  const db = getDb();
  const [before] = await db.select().from(schema.successStory).where(eq(schema.successStory.id, id));
  if (!before) throw new UserFacingError('Success story not found.');
  await db.delete(schema.successStory).where(eq(schema.successStory.id, id));
  if (before.imageStorageKey) await deleteObject(before.imageStorageKey).catch(() => undefined);
  for (const p of Array.isArray(before.photos) ? before.photos : []) {
    if (p.storageKey) await deleteObject(p.storageKey).catch(() => undefined);
  }
  await audit(actor, {action: 'story.delete', targetType: 'success_story', targetId: id, summary: before.title});
}
