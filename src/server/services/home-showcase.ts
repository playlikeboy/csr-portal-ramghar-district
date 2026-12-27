import 'server-only';
import {eq} from 'drizzle-orm';
import {audit} from '../audit';
import type {Actor} from '../authz';
import {UserFacingError} from '../action';
import {getDb, schema} from '../db';
import {CSR_CACHE_TAGS, cachedQuery} from '../cache';
import {can, ForbiddenError} from '../rbac';
import {deleteObject, getObject, putObject, validateUpload} from '../storage';
import {
  DEFAULT_TOKRIE_SHOWCASE,
  PARTNER_PORTALS_SETTING_KEY,
  TOKRIE_SHOWCASE_SETTING_KEY,
  defaultPartnerPortals,
  parsePartnerPortals,
  parseTokrieShowcase,
  type PartnerPortalItem,
  type TokrieShowcaseContent,
} from '@/lib/home-showcase';

const IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

function assertContent(actor: Actor) {
  if (!can(actor.role, 'content.manage')) throw new ForbiddenError();
}

function validateHref(raw: string, label: string): string {
  const href = raw.trim();
  if (href.startsWith('/') || href.startsWith('https://')) return href;
  throw new UserFacingError(`${label} must start with / or https://.`);
}

function validateImageUrl(raw: string): string {
  const url = raw.trim();
  if (url.startsWith('/')) return url;
  throw new UserFacingError('Image path must start with /.');
}

async function readSetting(key: string): Promise<unknown | null> {
  const [row] = await getDb().select({value: schema.systemSetting.value}).from(schema.systemSetting).where(eq(schema.systemSetting.key, key));
  return row ? row.value : null;
}

async function writeSetting(actor: Actor, key: string, value: unknown, description: string) {
  await getDb()
    .insert(schema.systemSetting)
    .values({key, value: value as never, description, updatedBy: actor.id, updatedAt: new Date()})
    .onConflictDoUpdate({
      target: schema.systemSetting.key,
      set: {value: value as never, updatedBy: actor.id, updatedAt: new Date()},
    });
}

async function storeImage(prefix: string, id: string, file: File): Promise<{storageKey: string; mimeType: string}> {
  if (!IMAGE_MIMES.has(file.type)) throw new UserFacingError('Only JPG, PNG or WEBP images are allowed.');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const problem = validateUpload(file.name, file.type, bytes);
  if (problem) throw new UserFacingError(problem);
  const safeName = file.name.replace(/[^\w.\-]+/g, '_').slice(-120);
  const storageKey = `${prefix}/${id}/${Date.now()}_${safeName}`;
  await putObject(storageKey, bytes, file.type);
  return {storageKey, mimeType: file.type};
}

export async function getAdminPartnerPortals(): Promise<PartnerPortalItem[]> {
  try {
    const stored = await readSetting(PARTNER_PORTALS_SETTING_KEY);
    return stored == null ? defaultPartnerPortals() : parsePartnerPortals(stored);
  } catch {
    return defaultPartnerPortals();
  }
}

export async function getPublicPartnerPortals(): Promise<PartnerPortalItem[]> {
  try {
    return await cachedQuery(['home-partner-portals'], [CSR_CACHE_TAGS.homeShowcase], 300, async () => {
      const items = await getAdminPartnerPortals();
      return items.filter((item) => item.isPublished);
    });
  } catch {
    return defaultPartnerPortals();
  }
}

export async function getAdminTokrieShowcase(): Promise<TokrieShowcaseContent> {
  try {
    const stored = await readSetting(TOKRIE_SHOWCASE_SETTING_KEY);
    return stored == null ? DEFAULT_TOKRIE_SHOWCASE : parseTokrieShowcase(stored);
  } catch {
    return DEFAULT_TOKRIE_SHOWCASE;
  }
}

export async function getPublicTokrieShowcase(): Promise<TokrieShowcaseContent> {
  try {
    return await cachedQuery(['home-tokrie-showcase'], [CSR_CACHE_TAGS.homeShowcase], 300, async () => getAdminTokrieShowcase());
  } catch {
    return DEFAULT_TOKRIE_SHOWCASE;
  }
}

export async function savePartnerPortal(
  actor: Actor,
  input: {
    id?: string | null;
    name: string;
    subtitleEn: string;
    subtitleHi?: string | null;
    href: string;
    external: boolean;
    isPublished: boolean;
    sortOrder: number;
    logoSrc?: string | null;
    file?: File | null;
  },
) {
  assertContent(actor);
  if (!input.name.trim()) throw new UserFacingError('Name is required.');
  if (!input.subtitleEn.trim()) throw new UserFacingError('Subtitle is required.');
  const items = await getAdminPartnerPortals();
  const id = input.id?.trim() || crypto.randomUUID();
  if (!/^[\w.-]{1,80}$/.test(id)) throw new UserFacingError('Invalid partner id.');
  const existing = items.find((item) => item.id === id);
  let logoStorageKey = existing?.logoStorageKey ?? null;
  let logoMimeType = existing?.logoMimeType ?? null;
  let logoSrc = existing?.logoSrc ?? '/logo.png';

  if (input.file && input.file.size > 0) {
    const uploaded = await storeImage('home-partners', id, input.file);
    if (logoStorageKey) await deleteObject(logoStorageKey).catch(() => undefined);
    logoStorageKey = uploaded.storageKey;
    logoMimeType = uploaded.mimeType;
    logoSrc = `/api/home-assets/partner/${encodeURIComponent(id)}`;
  } else if (input.logoSrc?.trim()) {
    const nextUrl = validateImageUrl(input.logoSrc);
    if (nextUrl !== existing?.logoSrc || !existing?.logoStorageKey) {
      if (logoStorageKey && !nextUrl.startsWith('/api/home-assets/')) {
        await deleteObject(logoStorageKey).catch(() => undefined);
        logoStorageKey = null;
        logoMimeType = null;
      }
      logoSrc = nextUrl.startsWith('/api/home-assets/') && logoStorageKey ? `/api/home-assets/partner/${encodeURIComponent(id)}` : nextUrl;
    }
  } else if (!existing) {
    throw new UserFacingError('Upload a logo or provide a logo path.');
  }

  const next: PartnerPortalItem = {
    id,
    name: input.name.trim(),
    logoSrc,
    logoStorageKey,
    logoMimeType,
    subtitleEn: input.subtitleEn.trim(),
    subtitleHi: input.subtitleHi?.trim() || input.subtitleEn.trim(),
    href: validateHref(input.href, 'Link'),
    external: input.external,
    isPublished: input.isPublished,
    sortOrder: input.sortOrder,
  };

  const updated = existing ? items.map((item) => (item.id === id ? next : item)) : [...items, next];
  await writeSetting(actor, PARTNER_PORTALS_SETTING_KEY, updated, 'Landing page CSR partner, PSU and institutional portal list.');
  await audit(actor, {
    action: existing ? 'home_partner.update' : 'home_partner.create',
    targetType: 'system_setting',
    targetId: PARTNER_PORTALS_SETTING_KEY,
    summary: `${existing ? 'Updated' : 'Added'} landing partner portal "${next.name}".`,
  });
  return next;
}

export async function deletePartnerPortal(actor: Actor, id: string) {
  assertContent(actor);
  const items = await getAdminPartnerPortals();
  const existing = items.find((item) => item.id === id);
  if (!existing) throw new UserFacingError('Partner portal not found.');
  if (existing.logoStorageKey) await deleteObject(existing.logoStorageKey).catch(() => undefined);
  await writeSetting(
    actor,
    PARTNER_PORTALS_SETTING_KEY,
    items.filter((item) => item.id !== id),
    'Landing page CSR partner, PSU and institutional portal list.',
  );
  await audit(actor, {
    action: 'home_partner.delete',
    targetType: 'system_setting',
    targetId: PARTNER_PORTALS_SETTING_KEY,
    summary: `Removed landing partner portal "${existing.name}".`,
  });
}

export async function reorderPartnerPortals(actor: Actor, updates: Array<{id: string; sortOrder: number}>) {
  assertContent(actor);
  const items = await getAdminPartnerPortals();
  const order = new Map(updates.map((row) => [row.id, row.sortOrder]));
  const next = items.map((item) => (order.has(item.id) ? {...item, sortOrder: order.get(item.id)!} : item));
  await writeSetting(actor, PARTNER_PORTALS_SETTING_KEY, next, 'Landing page CSR partner, PSU and institutional portal list.');
}

export async function saveTokrieShowcase(
  actor: Actor,
  input: TokrieShowcaseContent & {heroFile?: File | null; logoFile?: File | null},
) {
  assertContent(actor);
  const current = await getAdminTokrieShowcase();
  let heroStorageKey = current.heroStorageKey;
  let heroMimeType = current.heroMimeType;
  let heroSrc = current.heroSrc;
  let logoStorageKey = current.logoStorageKey;
  let logoMimeType = current.logoMimeType;
  let logoSrc = current.logoSrc;

  if (input.heroFile && input.heroFile.size > 0) {
    const uploaded = await storeImage('home-tokrie', 'hero', input.heroFile);
    if (heroStorageKey) await deleteObject(heroStorageKey).catch(() => undefined);
    heroStorageKey = uploaded.storageKey;
    heroMimeType = uploaded.mimeType;
    heroSrc = '/api/home-assets/tokrie/hero';
  } else if (input.heroSrc.trim()) {
    heroSrc = validateImageUrl(input.heroSrc);
    if (!heroSrc.startsWith('/api/home-assets/')) {
      if (heroStorageKey) await deleteObject(heroStorageKey).catch(() => undefined);
      heroStorageKey = null;
      heroMimeType = null;
    }
  }

  if (input.logoFile && input.logoFile.size > 0) {
    const uploaded = await storeImage('home-tokrie', 'logo', input.logoFile);
    if (logoStorageKey) await deleteObject(logoStorageKey).catch(() => undefined);
    logoStorageKey = uploaded.storageKey;
    logoMimeType = uploaded.mimeType;
    logoSrc = '/api/home-assets/tokrie/logo';
  } else if (input.logoSrc.trim()) {
    logoSrc = validateImageUrl(input.logoSrc);
    if (!logoSrc.startsWith('/api/home-assets/')) {
      if (logoStorageKey) await deleteObject(logoStorageKey).catch(() => undefined);
      logoStorageKey = null;
      logoMimeType = null;
    }
  }

  const next: TokrieShowcaseContent = {
    ...parseTokrieShowcase(input),
    siteUrl: validateHref(input.siteUrl, 'Website link'),
    shopHref: validateHref(input.shopHref, 'Shop link'),
    sellersHref: validateHref(input.sellersHref, 'Sellers link'),
    categories: input.categories.map((cat) => ({...cat, href: validateHref(cat.href, 'Category link')})),
    heroSrc,
    heroStorageKey,
    heroMimeType,
    logoSrc,
    logoStorageKey,
    logoMimeType,
  };

  await writeSetting(actor, TOKRIE_SHOWCASE_SETTING_KEY, next, 'Landing page Ramgarh की Tokrie marketplace showcase.');
  await audit(actor, {
    action: 'home_tokrie.update',
    targetType: 'system_setting',
    targetId: TOKRIE_SHOWCASE_SETTING_KEY,
    summary: 'Updated landing page Ramgarh की Tokrie showcase.',
  });
  return next;
}

export async function getHomeAsset(kind: 'partner' | 'tokrie-hero' | 'tokrie-logo', id?: string) {
  if (kind === 'partner') {
    if (!id) return null;
    const item = (await getAdminPartnerPortals()).find((row) => row.id === id);
    if (!item?.logoStorageKey) return null;
    const obj = await getObject(item.logoStorageKey);
    if (!obj) return null;
    return {body: obj.body, mimeType: item.logoMimeType || 'image/png', isPublished: item.isPublished};
  }
  const showcase = await getAdminTokrieShowcase();
  const storageKey = kind === 'tokrie-hero' ? showcase.heroStorageKey : showcase.logoStorageKey;
  const mimeType = kind === 'tokrie-hero' ? showcase.heroMimeType : showcase.logoMimeType;
  if (!storageKey) return null;
  const obj = await getObject(storageKey);
  if (!obj) return null;
  return {body: obj.body, mimeType: mimeType || 'image/png', isPublished: true};
}
