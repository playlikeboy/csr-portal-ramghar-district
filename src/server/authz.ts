import 'server-only';
import {cache} from 'react';
import {headers} from 'next/headers';
import {redirect} from 'next/navigation';
import {eq} from 'drizzle-orm';
import {getAuth} from './auth';
import {getDb, schema} from './db';
import type {Role} from './db/schema';
import {isDemoMode} from './env';
import {assertPermission, ForbiddenError, UnauthenticatedError, WORKSPACE_ROLES, can, type Permission} from './rbac';
import {isAuthorityMfaRole} from './services/mfa';

export interface Actor {
  id: string;
  name: string;
  email: string;
  role: Role;
  departmentId: string | null;
  organizationId: string | null;
  designation: string | null;
  hasSeenGuide: boolean;
  mfaEnabled: boolean;
  mfaCompleted: boolean;
  ip: string | null;
  userAgent: string | null;
}

/**
 * Resolves the signed-in user for this request, re-reading role/scope from the database
 * (never trusting the cookie cache for authorization) and rejecting deactivated accounts.
 */
export const getActor = cache(async (): Promise<Actor | null> => {
  const h = await headers();
  const s = await getAuth().api.getSession({headers: h});
  if (!s) return null;
  const [u] = await getDb().select().from(schema.user).where(eq(schema.user.id, s.user.id));
  if (!u || !u.isActive) return null;
  const [sessRow] = await getDb()
    .select({mfaCompletedAt: schema.session.mfaCompletedAt})
    .from(schema.session)
    .where(eq(schema.session.id, s.session.id));
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    departmentId: u.departmentId,
    organizationId: u.organizationId,
    designation: u.designation,
    hasSeenGuide: u.hasSeenGuide,
    mfaEnabled: u.mfaEnabled,
    mfaCompleted: Boolean(sessRow?.mfaCompletedAt),
    ip: h.get('cf-connecting-ip') ?? h.get('x-forwarded-for')?.split(',')[0]?.trim() ?? null,
    userAgent: h.get('user-agent'),
  };
});

/** For server actions / route handlers: throws instead of redirecting. */
export async function requireActor(permission?: Permission): Promise<Actor> {
  const actor = await getActor();
  if (!actor) throw new UnauthenticatedError();
  if (permission) assertPermission(actor.role, permission);
  return actor;
}

/** For pages/layouts: redirects to login, MFA challenge, or access-denied page. */
export async function requirePageActor(
  opts: {workspace?: keyof typeof WORKSPACE_ROLES; permission?: Permission; next?: string; skipMfaCheck?: boolean} = {},
): Promise<Actor> {
  const actor = await getActor();
  if (!actor) redirect(`/login${opts.next ? `?next=${encodeURIComponent(opts.next)}` : ''}`);
  if (opts.workspace && !WORKSPACE_ROLES[opts.workspace].includes(actor.role)) redirect('/access-denied');
  if (opts.permission && !can(actor.role, opts.permission)) redirect('/access-denied');
  if (!opts.skipMfaCheck) {
    if (actor.mfaEnabled && !actor.mfaCompleted) {
      redirect(`/mfa${opts.next ? `?next=${encodeURIComponent(opts.next)}` : ''}`);
    }
    if (!isDemoMode() && isAuthorityMfaRole(actor.role) && !actor.mfaEnabled) {
      redirect(`/mfa?setup=1${opts.next ? `&next=${encodeURIComponent(opts.next)}` : ''}`);
    }
  }
  return actor;
}

/** Organization isolation: corporate/agency users may only touch their own organization's records. */
export function assertOwnOrganization(actor: Actor, organizationId: string | null | undefined) {
  if (actor.role === 'CORPORATE_USER' || actor.role === 'IMPLEMENTING_AGENCY_USER') {
    if (!actor.organizationId || actor.organizationId !== organizationId) {
      throw new ForbiddenError('This record belongs to another organization.');
    }
  }
}

/** Department isolation for department roles. */
export function assertOwnDepartment(actor: Actor, departmentId: string | null | undefined) {
  if (actor.role === 'DEPARTMENT_SUBMITTER' || actor.role === 'DEPARTMENT_REVIEWER') {
    if (!actor.departmentId || actor.departmentId !== departmentId) {
      throw new ForbiddenError('This record belongs to another department.');
    }
  }
}
