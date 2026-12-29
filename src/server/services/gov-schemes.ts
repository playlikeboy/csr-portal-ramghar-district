import 'server-only';
import {eq, sql} from 'drizzle-orm';
import {audit} from '../audit';
import type {Actor} from '../authz';
import {UserFacingError} from '../action';
import {CSR_CACHE_TAGS, cachedQuery} from '../cache';
import {getDb, schema, withTransaction, type Tx} from '../db';
import {can, ForbiddenError} from '../rbac';
import {GOV_SCHEMES_SETTING_KEY, moveScheme, parseGovSchemes, type GovScheme} from '@/lib/gov-schemes';

const MAX_SCHEMES = 300;

export async function getAllSchemes(): Promise<GovScheme[]> {
  const [row] = await getDb()
    .select({value: schema.systemSetting.value})
    .from(schema.systemSetting)
    .where(eq(schema.systemSetting.key, GOV_SCHEMES_SETTING_KEY));
  return parseGovSchemes(row?.value);
}

export async function getPublicSchemes(): Promise<GovScheme[]> {
  return cachedQuery(['gov-schemes'], [CSR_CACHE_TAGS.schemes], 300, async () => (await getAllSchemes()).filter((s) => s.isPublished));
}

/** The whole list is one saved record, so changes are made one at a time: two officers saving together both keep their work. */
async function changeSchemes(
  actor: Actor,
  change: (list: GovScheme[]) => {next: GovScheme[]; action: string; summary: string},
) {
  if (!can(actor.role, 'content.manage')) throw new ForbiddenError();
  await withTransaction(async (tx: Tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${GOV_SCHEMES_SETTING_KEY}))`);
    const [row] = await tx
      .select({value: schema.systemSetting.value})
      .from(schema.systemSetting)
      .where(eq(schema.systemSetting.key, GOV_SCHEMES_SETTING_KEY));
    const {next, action, summary} = change(parseGovSchemes(row?.value));
    const saved = {value: next as never, updatedBy: actor.id, updatedAt: new Date()};
    await tx
      .insert(schema.systemSetting)
      .values({key: GOV_SCHEMES_SETTING_KEY, description: 'Government schemes shown on /schemes.', ...saved})
      .onConflictDoUpdate({target: schema.systemSetting.key, set: saved});
    await audit(actor, {action, targetType: 'system_setting', targetId: GOV_SCHEMES_SETTING_KEY, summary}, tx);
  });
}

function findScheme(list: GovScheme[], id: string): GovScheme {
  const found = list.find((s) => s.id === id);
  if (!found) throw new UserFacingError('This scheme is no longer in the list. Refresh the page.');
  return found;
}

/** Adds a scheme at the top of the list, or saves changes to one. `updatedAt` is the value the officer's form was opened with. */
export async function saveScheme(actor: Actor, input: Omit<GovScheme, 'id'> & {id: string | null}): Promise<string> {
  const id = input.id ?? crypto.randomUUID();
  await changeSchemes(actor, (list) => {
    const next: GovScheme = {...input, id, updatedAt: new Date().toISOString()};
    if (input.id) {
      const old = findScheme(list, input.id);
      if (old.updatedAt !== input.updatedAt) throw new UserFacingError('Someone else changed this scheme while you were editing. Refresh the page, then make your change again.');
      return {next: list.map((s) => (s.id === id ? next : s)), action: 'scheme.update', summary: `Updated government scheme "${next.nameEn}".`};
    }
    if (list.length >= MAX_SCHEMES) throw new UserFacingError(`The list can hold ${MAX_SCHEMES} schemes. Delete an old one first.`);
    return {next: [next, ...list], action: 'scheme.create', summary: `Added government scheme "${next.nameEn}".`};
  });
  return id;
}

export async function deleteScheme(actor: Actor, id: string) {
  await changeSchemes(actor, (list) => {
    const old = findScheme(list, id);
    return {next: list.filter((s) => s.id !== id), action: 'scheme.delete', summary: `Deleted government scheme "${old.nameEn}".`};
  });
}

export async function setSchemePublished(actor: Actor, id: string, isPublished: boolean) {
  await changeSchemes(actor, (list) => {
    const old = findScheme(list, id);
    return {
      next: list.map((s) => (s.id === id ? {...s, isPublished, updatedAt: new Date().toISOString()} : s)),
      action: 'scheme.update',
      summary: `${isPublished ? 'Published' : 'Hid'} government scheme "${old.nameEn}".`,
    };
  });
}

export async function reorderScheme(actor: Actor, id: string, step: -1 | 1) {
  await changeSchemes(actor, (list) => {
    const old = findScheme(list, id);
    return {next: moveScheme(list, id, step), action: 'scheme.reorder', summary: `Moved government scheme "${old.nameEn}" ${step < 0 ? 'up' : 'down'}.`};
  });
}
