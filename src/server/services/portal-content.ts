import 'server-only';
import {asc, desc, eq} from 'drizzle-orm';
import {audit} from '../audit';
import type {Actor} from '../authz';
import {UserFacingError} from '../action';
import {getDb, schema} from '../db';
import {CSR_CACHE_TAGS, cachedQuery} from '../cache';
import type {GalleryCategory, NewsCategory} from '../db/schema';
import {can, ForbiddenError} from '../rbac';
import {deleteObject, putObject, validateUpload} from '../storage';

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

function resolveImageSrc(row: typeof schema.galleryItem.$inferSelect): string {
  if (row.storageKey) return `/api/gallery/${row.id}`;
  return row.imageUrl || '/gallery/patratu-valley.webp';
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
            src: resolveImageSrc(r),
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

export async function getPublicNews() {
  try {
    return await cachedQuery(['public-news'], [CSR_CACHE_TAGS.news], 300, () =>
      getDb()
        .select()
        .from(schema.newsItem)
        .where(eq(schema.newsItem.isPublished, true))
        .orderBy(desc(schema.newsItem.isPinned), desc(schema.newsItem.publishedDate), desc(schema.newsItem.createdAt)),
    );
  } catch {
    return [];
  }
}

export async function getAdminNews() {
  return getDb()
    .select()
    .from(schema.newsItem)
    .orderBy(desc(schema.newsItem.isPinned), desc(schema.newsItem.publishedDate), desc(schema.newsItem.createdAt));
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

export async function saveNewsItem(
  actor: Actor,
  input: {
    id?: string | null;
    title: string;
    titleHi?: string | null;
    category: NewsCategory;
    summary: string;
    summaryHi?: string | null;
    publishedDate: string;
    referenceCode?: string | null;
    linkUrl?: string | null;
    isPinned: boolean;
    isPublished: boolean;
  },
) {
  if (!can(actor.role, 'content.manage')) throw new ForbiddenError();
  const db = getDb();
  const link = input.linkUrl?.trim() || null;
  if (link && !link.startsWith('/') && !link.startsWith('https://')) {
    throw new UserFacingError('Link URL must start with / or https://');
  }
  const values = {
    title: input.title.trim(),
    titleHi: input.titleHi?.trim() || null,
    category: input.category,
    summary: input.summary.trim(),
    summaryHi: input.summaryHi?.trim() || null,
    publishedDate: input.publishedDate,
    referenceCode: input.referenceCode?.trim() || null,
    linkUrl: link,
    isPinned: input.isPinned,
    isPublished: input.isPublished,
  };

  if (input.id) {
    const [before] = await db.select().from(schema.newsItem).where(eq(schema.newsItem.id, input.id));
    if (!before) throw new UserFacingError('News item not found.');
    await db
      .update(schema.newsItem)
      .set({...values, updatedAt: new Date()})
      .where(eq(schema.newsItem.id, input.id));
    await audit(actor, {action: 'news.update', targetType: 'news_item', targetId: input.id, summary: values.title});
    return input.id;
  }

  const [row] = await db
    .insert(schema.newsItem)
    .values({...values, isDemo: false, createdBy: actor.id})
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
  await audit(actor, {action: 'news.delete', targetType: 'news_item', targetId: id, summary: before.title});
}
