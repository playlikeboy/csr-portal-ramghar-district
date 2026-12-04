import 'server-only';
import {getDb, schema, type Tx} from './db';
import type {Actor} from './authz';

export interface AuditInput {
  action: string; // e.g. project.transition, org.verify, user.deactivate
  targetType: string; // project | organization | user | ...
  targetId?: string | null;
  summary?: string;
  before?: unknown;
  after?: unknown;
}

/** Append-only audit record. Pass `tx` inside a transaction so the audit row commits atomically with the change. */
export async function audit(actor: Pick<Actor, 'id' | 'role' | 'ip' | 'userAgent'> | null, input: AuditInput, tx?: Tx) {
  const row = {
    actorUserId: actor?.id ?? null,
    actorRole: actor?.role ?? null,
    action: input.action,
    targetType: input.targetType,
    targetId: input.targetId ?? null,
    summary: input.summary ?? null,
    beforeData: (input.before ?? null) as never,
    afterData: (input.after ?? null) as never,
    ipAddress: actor?.ip ?? null,
    userAgent: actor?.userAgent?.slice(0, 300) ?? null,
  };
  if (tx) await tx.insert(schema.auditEvent).values(row);
  else await getDb().insert(schema.auditEvent).values(row);
}
