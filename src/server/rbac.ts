/**
 * Role-based access control. This is the single source of truth for what each role may do.
 * Every server action / route handler must call `assertPermission` (or `can`) before acting.
 * Hiding navigation in the UI is a convenience only — never the control.
 *
 * Key separations of duty:
 * - SYSTEM_ADMIN manages users and settings but holds NO project approval authority.
 * - DISTRICT_CSR_NODAL_OFFICER runs the portal: adds, approves, edits and deletes projects and manages the fund.
 * - COMPETENT_AUTHORITY (the DC) sees everything and changes nothing.
 * - AUDITOR_READ_ONLY can read everything internal, including the audit trail, but write nothing.
 * - Corporate and agency users are scoped to their own organization (see scope helpers in ./authz).
 */
import {safePath} from '@/lib/request-path';
import {homeForRole} from '@/lib/role-home';
import type {Role} from './db/schema';

export {homeForRole};

export const PERMISSIONS = {
  'project.view_public': 'View published projects',
  'project.view_internal': 'View internal project records across departments',
  'project.view_department': "View own department's projects",
  'project.create': 'Create a project proposal (draft)',
  'project.edit_own_department': "Edit own department's draft or returned proposals",
  'project.submit': 'Submit a proposal for review',
  'project.assign_reviewer': 'Assign a department reviewer',
  'project.review_department': 'Record department-level review (recommend / return)',
  'project.review_nodal': 'Record nodal-level review and route to competent authority',
  'project.decide': 'Approve or reject a project',
  'project.publish': 'Publish an approved project to the public directory',
  'project.manage_lifecycle': 'Move projects through implementation, delay, completion and closure',
  'project.archive': 'Archive a project',
  'project.edit_any': 'Edit any project and its records at every stage',
  'project.delete': 'Delete a project and its records',
  'project.freeze': 'Freeze or unfreeze a project so its data cannot be changed',
  'project.comment_internal': 'Add internal review comments',
  'org.view_all': 'View all organization profiles',
  'org.manage_own': "Manage own organization's profile",
  'org.manage': 'Add, edit and delete company and agency records',
  'org.verify': 'Record organization verification / due-diligence outcomes',
  'interest.create': 'Express interest in a published project',
  'interest.view_own': "View own organization's expressions of interest",
  'interest.view_all': 'View all expressions of interest',
  'interest.manage': 'Assign follow-up, log meetings, change interest status',
  'partnership.view_own': "View own organization's partnerships",
  'partnership.view_all': 'View all partnerships',
  'partnership.manage': 'Record and update partnership records',
  'milestone.manage': 'Create and edit milestones',
  'progress.submit': 'Submit progress updates for assigned projects',
  'progress.review': 'Accept, return or flag progress updates',
  'financial.submit': 'Submit financial reports for assigned projects',
  'financial.review': 'Verify financial reports',
  'financial.view_all': 'View district financial monitoring',
  'fund.view': 'View district CSR bank ledger and fund availability',
  'fund.manage': 'Manage district CSR bank deposits, monthly bank interest and tax, allocations and releases',
  'fund.submit': 'Submit company CSR fund transfers for district Nodal Officer approval',
  'legacy.manage': 'Add and correct past or current projects directly, without the approval route',
  'impact.submit': 'Submit impact observations',
  'impact.manage': 'Define impact indicators and review observations',
  'document.upload': 'Upload documents to authorized records',
  'document.manage': 'Rename, reclassify and delete uploaded documents',
  'document.view_restricted': 'Download restricted documents',
  'report.generate': 'Generate and export reports',
  'audit.view': 'View the audit trail',
  'user.manage': 'Create, activate and deactivate users',
  'master.manage': 'Manage departments, blocks and reference data',
  'settings.manage': 'Manage system settings',
  'content.manage': 'Manage public gallery, government schemes, CSR awards, news, partner portals and landing showcase',
  'contact.view': 'View public contact messages',
  'contact.delete': 'Delete public contact messages',
} as const;

export type Permission = keyof typeof PERMISSIONS;

const ALL_READ_INTERNAL: Permission[] = [
  'project.view_public',
  'project.view_internal',
  'org.view_all',
  'interest.view_all',
  'partnership.view_all',
  'financial.view_all',
  'fund.view',
  'document.view_restricted',
  'report.generate',
];

const ALL_PERMISSIONS = Object.keys(PERMISSIONS) as Permission[];

export const CORE_PORTAL_ROLES = ['DISTRICT_CSR_NODAL_OFFICER', 'COMPETENT_AUTHORITY', 'SYSTEM_ADMIN', 'CORPORATE_USER'] as const;

export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  PUBLIC: ['project.view_public'],
  CORPORATE_USER: [
    'project.view_public',
    'org.manage_own',
    'interest.create',
    'interest.view_own',
    'partnership.view_own',
    'financial.submit',
    'fund.submit',
    'document.upload',
  ],
  IMPLEMENTING_AGENCY_USER: [
    'project.view_public',
    'org.manage_own',
    'interest.create',
    'interest.view_own',
    'partnership.view_own',
    'progress.submit',
    'financial.submit',
    'impact.submit',
    'document.upload',
  ],
  DEPARTMENT_SUBMITTER: [
    'project.view_public',
    'project.view_department',
    'project.create',
    'project.edit_own_department',
    'project.submit',
    'milestone.manage',
    'document.upload',
    'report.generate',
  ],
  DEPARTMENT_REVIEWER: [
    'project.view_public',
    'project.view_department',
    'project.review_department',
    'project.comment_internal',
    'milestone.manage',
    'progress.review',
    'document.upload',
    'document.view_restricted',
    'report.generate',
  ],
  // Every power in one login, so no project has to wait for a second person.
  DISTRICT_CSR_NODAL_OFFICER: ALL_PERMISSIONS,
  // A bird's-eye view: reads every record, writes none.
  COMPETENT_AUTHORITY: [...ALL_READ_INTERNAL, 'audit.view'],
  // Technical administration only — deliberately no project decision, review or publication rights.
  SYSTEM_ADMIN: ['project.view_public', 'user.manage', 'master.manage', 'settings.manage', 'content.manage', 'audit.view', 'org.view_all', 'contact.view'],
  AUDITOR_READ_ONLY: [...ALL_READ_INTERNAL, 'audit.view'],
};

export const ROLE_LABELS: Record<Role, {label: string; description: string}> = {
  PUBLIC: {label: 'Public visitor', description: 'Browses published projects and impact information.'},
  CORPORATE_USER: {
    label: 'CSR Corporate Partner',
    description: 'CSR company user: logs funds sent to the district for Nodal approval, expresses project interest, and tracks partnered works.',
  },
  IMPLEMENTING_AGENCY_USER: {label: 'Implementing agency user', description: 'NGO / agency staff reporting progress on assigned projects.'},
  DEPARTMENT_SUBMITTER: {label: 'Department submitter', description: 'Prepares and submits project proposals for a line department.'},
  DEPARTMENT_REVIEWER: {label: 'Department reviewer', description: 'Reviews proposals of their department and recommends or returns them.'},
  DISTRICT_CSR_NODAL_OFFICER: {label: 'District CSR Nodal Officer', description: 'Adds and approves projects, manages the CSR fund, companies and the website.'},
  COMPETENT_AUTHORITY: {label: 'District Collector (DC)', description: 'Sees every project, fund and report. Cannot change data.'},
  SYSTEM_ADMIN: {label: 'IT Administrator', description: 'Website content, users, departments, blocks, and system settings.'},
  AUDITOR_READ_ONLY: {label: 'Auditor (read-only)', description: 'Reads records and the audit trail. Cannot change data.'},
};

export function can(role: Role | null | undefined, permission: Permission): boolean {
  if (!role) return permission === 'project.view_public';
  return ROLE_PERMISSIONS[role].includes(permission);
}

/** Which corrections a role may make to projects. */
export interface ProjectPowers {
  /** Approve and publish in one step. */
  canApprove: boolean;
  canEdit: boolean;
  canFreeze: boolean;
  canDelete: boolean;
}

/** Undefined when the role may make none, so callers can leave the controls out. */
export function projectPowers(role: Role): ProjectPowers | undefined {
  const powers = {canApprove: can(role, 'project.decide') && can(role, 'project.publish'), canEdit: can(role, 'project.edit_any'), canFreeze: can(role, 'project.freeze'), canDelete: can(role, 'project.delete')};
  return Object.values(powers).some(Boolean) ? powers : undefined;
}

export class ForbiddenError extends Error {
  readonly status = 403;
  constructor(message = 'You do not have permission to perform this action.') {
    super(message);
    this.name = 'ForbiddenError';
  }
}

export class UnauthenticatedError extends Error {
  readonly status = 401;
  constructor(message = 'Please sign in to continue.') {
    super(message);
    this.name = 'UnauthenticatedError';
  }
}

export function assertPermission(role: Role | null | undefined, permission: Permission): void {
  if (!can(role, permission)) throw new ForbiddenError();
}

/** Roles allowed into each workspace prefix (checked in layouts AND again in every action). */
export const WORKSPACE_ROLES: Record<'dc' | 'admin' | 'department' | 'corporate' | 'agency', readonly Role[]> = {
  dc: ['COMPETENT_AUTHORITY', 'DISTRICT_CSR_NODAL_OFFICER', 'AUDITOR_READ_ONLY'],
  admin: ['DISTRICT_CSR_NODAL_OFFICER', 'COMPETENT_AUTHORITY', 'SYSTEM_ADMIN', 'AUDITOR_READ_ONLY'],
  department: ['DISTRICT_CSR_NODAL_OFFICER', 'DEPARTMENT_SUBMITTER', 'DEPARTMENT_REVIEWER'],
  corporate: ['CORPORATE_USER'],
  agency: ['IMPLEMENTING_AGENCY_USER'],
};

const SIGN_IN_PATHS = ['login', 'mfa', 'workspace'];

/** `/workspace?next=…` only passes the page on, so with a second sign-in step the page is inside it. */
function askedPage(next: string | null | undefined): string | null | undefined {
  return next?.startsWith('/workspace?') ? new URLSearchParams(next.slice('/workspace?'.length)).get('next') : next;
}

/** Where to go after sign-in: the page that was asked for if this role may open that area, otherwise its own home. */
export function landingPath(role: Role, next: string | null | undefined): string {
  const path = safePath(askedPage(next));
  const area = path?.split(/[/?#]/)[1] ?? '';
  if (!path || SIGN_IN_PATHS.includes(area)) return homeForRole(role);
  const allowed = Object.entries(WORKSPACE_ROLES).find(([name]) => name === area)?.[1];
  return allowed && !allowed.includes(role) ? homeForRole(role) : path;
}
