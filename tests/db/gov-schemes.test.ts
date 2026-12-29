import {and, eq, like} from 'drizzle-orm';
import {afterAll, beforeAll, describe, expect, it, vi} from 'vitest';
import {DEFAULT_GOV_SCHEMES, GOV_SCHEMES_SETTING_KEY, type GovScheme} from '@/lib/gov-schemes';
import type {Actor} from '@/server/authz';
import {getDb, schema} from '@/server/db';
import {deleteScheme, getAllSchemes, getPublicSchemes, reorderScheme, saveScheme, setSchemePublished} from '@/server/services/gov-schemes';
import {actorFor} from './fixtures';

// Outside a Next.js request there is no cache to read through.
vi.mock('next/cache', () => ({unstable_cache: (fn: unknown) => fn}));

const TAG = `gs-${Date.now()}`;
const isOurs = eq(schema.systemSetting.key, GOV_SCHEMES_SETTING_KEY);

const form = (name: string, patch: Partial<GovScheme> = {}) => ({
  ...DEFAULT_GOV_SCHEMES[0],
  nameEn: `${TAG} ${name}`,
  ...patch,
  id: patch.id ?? null,
});

let admin: Actor;
let before: Array<typeof schema.systemSetting.$inferSelect>;

beforeAll(async () => {
  admin = await actorFor('SYSTEM_ADMIN');
  before = await getDb().select().from(schema.systemSetting).where(isOurs);
  await getDb().delete(schema.systemSetting).where(isOurs);
});

afterAll(async () => {
  await getDb().delete(schema.systemSetting).where(isOurs);
  if (before.length) await getDb().insert(schema.systemSetting).values(before);
  await getDb().delete(schema.auditEvent).where(and(eq(schema.auditEvent.targetId, GOV_SCHEMES_SETTING_KEY), like(schema.auditEvent.summary, `%${TAG}%`)));
});

describe('government schemes kept by the IT administrator', () => {
  it('adds a scheme on top and keeps the starting list', async () => {
    const id = await saveScheme(admin, form('added'));
    const list = await getAllSchemes();
    expect(list[0]).toMatchObject({id, nameEn: `${TAG} added`});
    expect(list).toHaveLength(DEFAULT_GOV_SCHEMES.length + 1);
  });

  it('edits, hides, moves and deletes one scheme', async () => {
    const id = await saveScheme(admin, form('change me'));
    const {updatedAt} = (await getAllSchemes())[0];
    await saveScheme(admin, form('changed', {id, updatedAt, benefitEn: '₹9 a day'}));
    expect((await getAllSchemes())[0]).toMatchObject({id, nameEn: `${TAG} changed`, benefitEn: '₹9 a day'});

    await setSchemePublished(admin, id, false);
    expect((await getPublicSchemes()).some((s) => s.id === id)).toBe(false);
    expect((await getAllSchemes()).some((s) => s.id === id)).toBe(true);

    await reorderScheme(admin, id, 1);
    expect((await getAllSchemes())[1].id).toBe(id);

    await deleteScheme(admin, id);
    expect((await getAllSchemes()).some((s) => s.id === id)).toBe(false);
    await expect(saveScheme(admin, form('gone', {id}))).rejects.toThrow('no longer in the list');
  });

  it('refuses a save from a copy that someone else has changed since', async () => {
    const id = await saveScheme(admin, form('shared'));
    const {updatedAt} = (await getAllSchemes())[0];
    await setSchemePublished(admin, id, false);
    await expect(saveScheme(admin, form('old copy', {id, updatedAt}))).rejects.toThrow('Someone else changed this scheme');
    expect((await getAllSchemes()).find((s) => s.id === id)).toMatchObject({nameEn: `${TAG} shared`, isPublished: false});
  });

  it('keeps both schemes when two officers save at the same moment', async () => {
    const ids = await Promise.all(['one', 'two', 'three'].map((name) => saveScheme(admin, form(name))));
    const saved = new Set((await getAllSchemes()).map((s) => s.id));
    expect(ids.every((id) => saved.has(id))).toBe(true);
  });

  it('refuses everyone without the website permission', async () => {
    for (const role of ['COMPETENT_AUTHORITY', 'CORPORATE_USER', 'AUDITOR_READ_ONLY'] as const) {
      const actor = await actorFor(role);
      await expect(saveScheme(actor, form('refused')), role).rejects.toThrow();
      await expect(deleteScheme(actor, DEFAULT_GOV_SCHEMES[0].id), role).rejects.toThrow();
    }
    expect((await getAllSchemes()).some((s) => s.nameEn === `${TAG} refused`)).toBe(false);
  });
});
