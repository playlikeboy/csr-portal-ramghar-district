import 'server-only';
import {eq, like, sql} from 'drizzle-orm';
import {freezeKey, freezeKeyPrefix, frozenMessage, parseFreezeInfo, type FreezeInfo, type FreezeTarget} from '@/lib/freeze';
import {UserFacingError} from '../action';
import type {Actor} from '../authz';
import {getDb, schema, type Db, type Tx} from '../db';

/*
 * A frozen record has a row in `system_setting` under `frozen.<target>.<id>`. Keeping it there, not in a new
 * column, means the feature needs no change to the production database structure.
 *
 * Every service that writes project or fund data must call `assertNotFrozen` first. Hiding buttons is not the control.
 */

// Both objects run the same select; their types differ only by driver.
const reader = (tx?: Tx): Db => (tx as unknown as Db | undefined) ?? getDb();

/** True for a frozen project. For use in queries that select from `project`. */
export const projectIsFrozen = sql<boolean>`exists (select 1 from ${schema.systemSetting} where ${schema.systemSetting.key} = 'frozen.project.' || ${schema.project.id}::text)`;

export async function getFreeze(target: FreezeTarget, id: string, tx?: Tx): Promise<FreezeInfo | null> {
  const [row] = await reader(tx)
    .select({value: schema.systemSetting.value})
    .from(schema.systemSetting)
    .where(eq(schema.systemSetting.key, freezeKey(target, id)));
  return row ? parseFreezeInfo(row.value) : null;
}

export async function listFrozenIds(target: FreezeTarget): Promise<Set<string>> {
  const prefix = freezeKeyPrefix(target);
  const rows = await getDb()
    .select({key: schema.systemSetting.key})
    .from(schema.systemSetting)
    .where(like(schema.systemSetting.key, `${prefix.replaceAll('_', '\\_')}%`));
  return new Set(rows.map((r) => r.key.slice(prefix.length)));
}

export async function assertNotFrozen(target: FreezeTarget, id: string, tx?: Tx): Promise<void> {
  if (await getFreeze(target, id, tx)) throw new UserFacingError(frozenMessage(target));
}

/**
 * For a money write inside a transaction: holds the project still until commit, so that a freeze or a delete
 * cannot land between the check and the write. Returns false when the project has been deleted.
 */
export async function holdOpenProject(tx: Tx, id: string): Promise<boolean> {
  const [p] = await tx.select({deletedAt: schema.project.deletedAt}).from(schema.project).where(eq(schema.project.id, id)).for('share');
  await assertNotFrozen('project', id, tx);
  return p !== undefined && p.deletedAt === null;
}

/** The same for any other record of a project: throws when the project is frozen or deleted. */
export async function assertProjectOpen(tx: Tx, id: string): Promise<void> {
  if (!(await holdOpenProject(tx, id))) throw new UserFacingError('Project not found.');
}

/** Call inside the transaction that holds the lock on the record itself. */
export async function storeFreeze(tx: Tx, actor: Pick<Actor, 'id' | 'name'>, target: FreezeTarget, id: string, reason: string): Promise<FreezeInfo> {
  if (await getFreeze(target, id, tx)) throw new UserFacingError('This is already frozen.');
  const info: FreezeInfo = {reason, frozenBy: actor.id, frozenByName: actor.name, frozenAt: new Date().toISOString()};
  await tx.insert(schema.systemSetting).values({
    key: freezeKey(target, id),
    value: info,
    description: `Read-only lock on ${target.replace('_', ' ')} ${id}.`,
    updatedBy: actor.id,
    updatedAt: new Date(),
  });
  return info;
}

export async function clearFreeze(tx: Tx, target: FreezeTarget, id: string): Promise<FreezeInfo> {
  const info = await getFreeze(target, id, tx);
  if (!info) throw new UserFacingError('This is not frozen.');
  await tx.delete(schema.systemSetting).where(eq(schema.systemSetting.key, freezeKey(target, id)));
  return info;
}
