import 'server-only';
import {count, eq} from 'drizzle-orm';
import {UserFacingError} from '../action';
import {audit} from '../audit';
import type {Actor} from '../authz';
import {schema, withTransaction} from '../db';
import {assertPermission} from '../rbac';

/** Deletes a department that nothing refers to. One in use can only be switched to inactive. */
export async function deleteDepartment(actor: Actor, id: string, reason: string): Promise<void> {
  assertPermission(actor.role, 'master.manage');
  await withTransaction(async (tx) => {
    // The lock stops a project or a login from being attached to it before the delete.
    const [department] = await tx.select().from(schema.department).where(eq(schema.department.id, id)).for('update');
    if (!department) throw new UserFacingError('This department is no longer in the list. Refresh the page.');
    const [projects] = await tx.select({n: count()}).from(schema.project).where(eq(schema.project.departmentId, id));
    const [logins] = await tx.select({n: count()}).from(schema.user).where(eq(schema.user.departmentId, id));
    if (projects.n || logins.n) {
      throw new UserFacingError(`${department.name} is used by ${projects.n} project(s), deleted ones included, and ${logins.n} login(s). Edit it and switch it to inactive instead.`);
    }
    await tx.delete(schema.department).where(eq(schema.department.id, id));
    await audit(actor, {action: 'master.department_delete', targetType: 'department', targetId: id, summary: `${department.name} deleted. ${reason}`, before: department, after: {reason}}, tx);
  });
}

/** Removes a message from the public contact form. The audit trail keeps no part of what the citizen wrote. */
export async function deleteContactMessage(actor: Actor, id: string, reason: string): Promise<void> {
  assertPermission(actor.role, 'contact.delete');
  await withTransaction(async (tx) => {
    const [message] = await tx.delete(schema.contactMessage).where(eq(schema.contactMessage.id, id)).returning({subject: schema.contactMessage.subject, createdAt: schema.contactMessage.createdAt});
    if (!message) throw new UserFacingError('This message is no longer in the list. Refresh the page.');
    await audit(actor, {action: 'contact.delete', targetType: 'contact_message', targetId: id, summary: `${message.subject} message of ${message.createdAt.toISOString().slice(0, 10)} deleted. ${reason}`}, tx);
  });
}
