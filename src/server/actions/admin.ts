'use server';

import {revalidatePath, updateTag} from 'next/cache';
import {CSR_CACHE_TAGS} from '../cache';
import {count, eq} from 'drizzle-orm';
import {z} from 'zod';
import {requireActor} from '../authz';
import {runAction, UserFacingError, zOptText, zRequired, zUuid} from '../action';
import {getDb, schema} from '../db';
import {audit} from '../audit';
import {deleteContactMessage, deleteDepartment} from '../services/master-records';

const DeleteInput = z.object({id: zUuid, reason: zRequired('Reason', 500)});

/* ───────────── Departments (master.manage) ───────────── */

const DepartmentInput = z.object({
  id: z.string().uuid().optional().nullable(),
  name: zRequired('Department name', 200),
  shortName: zOptText(40),
  officialCode: zOptText(40),
  description: zOptText(1000),
  active: z.boolean().default(true),
});

export async function saveDepartmentAction(input: unknown) {
  return runAction(DepartmentInput, input, async (d) => {
    const actor = await requireActor('master.manage');
    const db = getDb();
    if (d.officialCode) {
      const [dup] = await db.select({id: schema.department.id}).from(schema.department).where(eq(schema.department.officialCode, d.officialCode));
      if (dup && dup.id !== d.id) throw new UserFacingError('Another department already uses this official code.');
    }
    const values = {name: d.name, shortName: d.shortName, officialCode: d.officialCode, description: d.description, active: d.active};
    if (d.id) {
      const [before] = await db.select().from(schema.department).where(eq(schema.department.id, d.id));
      if (!before) throw new UserFacingError('Department not found.');
      await db.update(schema.department).set(values).where(eq(schema.department.id, d.id));
      await audit(actor, {action: 'master.department_update', targetType: 'department', targetId: d.id, summary: d.name, before, after: values});
    } else {
      const [row] = await db.insert(schema.department).values(values).returning({id: schema.department.id});
      await audit(actor, {action: 'master.department_create', targetType: 'department', targetId: row.id, summary: d.name, after: values});
    }
    revalidatePath('/admin/departments');
    return null;
  }, 'Department saved.');
}

export async function deleteDepartmentAction(input: z.input<typeof DeleteInput>) {
  return runAction(
    DeleteInput,
    input,
    async (d): Promise<undefined> => {
      const actor = await requireActor('master.manage');
      await deleteDepartment(actor, d.id, d.reason);
      revalidatePath('/admin/departments');
    },
    'Department deleted.',
  );
}

/* ───────────── Administrative units (master.manage) ───────────── */

const UnitInput = z.object({
  id: z.string().uuid().optional().nullable(),
  unitType: z.enum(['BLOCK', 'PANCHAYAT', 'VILLAGE']),
  parentId: z.string().uuid().optional().nullable(),
  name: zRequired('Name', 120),
  nameHi: zOptText(120),
  officialCode: zOptText(40),
  centroidLat: z.union([z.literal(''), z.null(), z.undefined(), z.coerce.number().min(23).max(24.5)]).transform((v) => (v === '' || v === undefined ? null : v)),
  centroidLng: z.union([z.literal(''), z.null(), z.undefined(), z.coerce.number().min(84.8).max(86.3)]).transform((v) => (v === '' || v === undefined ? null : v)),
  isVerified: z.boolean().default(false),
  source: zOptText(500),
});

export async function saveAdminUnitAction(input: unknown) {
  return runAction(UnitInput, input, async (d) => {
    const actor = await requireActor('master.manage');
    const db = getDb();
    if (d.isVerified && !d.source) throw new UserFacingError('A verified record must name its official source.');
    let parentId = d.parentId ?? null;
    if (d.unitType === 'BLOCK') {
      const [district] = await db.select({id: schema.administrativeUnit.id}).from(schema.administrativeUnit).where(eq(schema.administrativeUnit.unitType, 'DISTRICT')).limit(1);
      parentId = district?.id ?? null;
    } else {
      const expected = d.unitType === 'PANCHAYAT' ? 'BLOCK' : 'PANCHAYAT';
      if (!parentId) throw new UserFacingError(`Choose the parent ${expected.toLowerCase()}.`);
      const [parent] = await db.select({t: schema.administrativeUnit.unitType}).from(schema.administrativeUnit).where(eq(schema.administrativeUnit.id, parentId));
      if (parent?.t !== expected) throw new UserFacingError(`A ${d.unitType.toLowerCase()} must sit under a ${expected.toLowerCase()}.`);
    }
    const values = {unitType: d.unitType, parentId, name: d.name, nameHi: d.nameHi, officialCode: d.officialCode, centroidLat: d.centroidLat, centroidLng: d.centroidLng, isVerified: d.isVerified, source: d.source};
    if (d.id) {
      const [before] = await db.select().from(schema.administrativeUnit).where(eq(schema.administrativeUnit.id, d.id));
      if (!before) throw new UserFacingError('Record not found.');
      await db.update(schema.administrativeUnit).set(values).where(eq(schema.administrativeUnit.id, d.id));
      await audit(actor, {action: 'master.unit_update', targetType: 'administrative_unit', targetId: d.id, summary: `${d.unitType} ${d.name}`, before, after: values});
    } else {
      const [row] = await db.insert(schema.administrativeUnit).values(values).returning({id: schema.administrativeUnit.id});
      await audit(actor, {action: 'master.unit_create', targetType: 'administrative_unit', targetId: row.id, summary: `${d.unitType} ${d.name}`, after: values});
    }
    updateTag(CSR_CACHE_TAGS.blocks);
    revalidatePath('/admin/blocks');
    return null;
  }, 'Saved.');
}

export async function deleteAdminUnitAction(input: unknown) {
  return runAction(z.object({id: z.string().uuid()}), input, async ({id}) => {
    const actor = await requireActor('master.manage');
    const db = getDb();
    const [u] = await db.select().from(schema.administrativeUnit).where(eq(schema.administrativeUnit.id, id));
    if (!u) throw new UserFacingError('Record not found.');
    if (u.unitType === 'BLOCK' || u.unitType === 'DISTRICT') throw new UserFacingError('Blocks cannot be deleted; projects refer to them. Correct the record instead.');
    const [[children], [projects]] = await Promise.all([
      db.select({n: count()}).from(schema.administrativeUnit).where(eq(schema.administrativeUnit.parentId, id)),
      db.select({n: count()}).from(schema.project).where(eq(schema.project.blockId, id)),
    ]);
    if ((children?.n ?? 0) > 0 || (projects?.n ?? 0) > 0) throw new UserFacingError('Remove the records under it first.');
    await db.delete(schema.administrativeUnit).where(eq(schema.administrativeUnit.id, id));
    await audit(actor, {action: 'master.unit_delete', targetType: 'administrative_unit', targetId: id, summary: `${u.unitType} ${u.name}`, before: u});
    updateTag(CSR_CACHE_TAGS.blocks);
    revalidatePath('/admin/blocks');
    return null;
  }, 'Deleted.');
}

/* ───────────── Contact inbox (contact.view) ───────────── */

export async function setContactStatusAction(input: unknown) {
  return runAction(z.object({id: z.string().uuid(), status: z.enum(['NEW', 'IN_PROGRESS', 'RESOLVED', 'SPAM'])}), input, async (d) => {
    const actor = await requireActor('contact.view');
    const [m] = await getDb().select().from(schema.contactMessage).where(eq(schema.contactMessage.id, d.id));
    if (!m) throw new UserFacingError('Message not found.');
    await getDb().update(schema.contactMessage).set({status: d.status}).where(eq(schema.contactMessage.id, d.id));
    await audit(actor, {action: 'contact.status', targetType: 'contact_message', targetId: d.id, summary: `${m.subject} from ${m.name}: ${m.status} → ${d.status}`});
    revalidatePath('/admin/inbox');
    return null;
  });
}

export async function deleteContactMessageAction(input: z.input<typeof DeleteInput>) {
  return runAction(
    DeleteInput,
    input,
    async (d): Promise<undefined> => {
      const actor = await requireActor('contact.delete');
      await deleteContactMessage(actor, d.id, d.reason);
      revalidatePath('/admin/inbox');
    },
    'Message deleted.',
  );
}

/* ───────────── System settings (settings.manage) ───────────── */

const EDITABLE_SETTINGS = {
  milestone_due_soon_days: z.coerce.number().int().min(1).max(90),
  public_disclaimer: z.string().trim().min(20).max(1000),
  support_contact_note: z.string().trim().max(500),
  reporting_reminder_days: z.coerce.number().int().min(1).max(60),
} as const;

export async function saveSettingAction(input: unknown) {
  return runAction(z.object({key: z.enum(Object.keys(EDITABLE_SETTINGS) as [keyof typeof EDITABLE_SETTINGS, ...Array<keyof typeof EDITABLE_SETTINGS>]), value: z.unknown()}), input, async (d) => {
    const actor = await requireActor('settings.manage');
    const parsed = EDITABLE_SETTINGS[d.key].safeParse(d.value);
    if (!parsed.success) throw new UserFacingError(parsed.error.issues[0]?.message ?? 'Invalid value.');
    const db = getDb();
    const [before] = await db.select().from(schema.systemSetting).where(eq(schema.systemSetting.key, d.key));
    await db
      .insert(schema.systemSetting)
      .values({key: d.key, value: parsed.data as never, updatedBy: actor.id, updatedAt: new Date()})
      .onConflictDoUpdate({target: schema.systemSetting.key, set: {value: parsed.data as never, updatedBy: actor.id, updatedAt: new Date()}});
    await audit(actor, {action: 'settings.update', targetType: 'system_setting', targetId: d.key, summary: `Setting ${d.key} updated`, before: before?.value ?? null, after: parsed.data});
    revalidatePath('/admin/settings');
    return null;
  }, 'Setting saved.');
}

