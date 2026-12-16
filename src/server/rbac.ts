/**
 * Role-based access control. This is the single source of truth for what each role may do.
 * Every server action / route handler must call `assertPermission` (or `can`) before acting.
 * Hiding navigation in the UI is a convenience only — never the control.
 *
 * Key separations of duty:
 * - SYSTEM_ADMIN manages users and settings but holds NO project approval authority.
 * - Only COMPETENT_AUTHORITY can record the approval-for-listing decision.
 * - AUDITOR_READ_ONLY can read everything internal, including the audit trail, but write nothing.
 * - Corporate and agency users are scoped to their own organization (see scope helpers in ./authz).
 */
import type {Role} from './db/schema';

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
  'project.decide': 'Record competent-authority decision (approve for listing / reject)',
  'project.publish': 'Publish an approved project to the public directory',
  'project.manage_lifecycle': 'Move projects through implementation, delay, completion and closure',
  'project.archive': 'Archive a project',
  'project.comment_internal': 'Add internal review comments',
  'org.view_all': 'View all organization profiles',
  'org.manage_own': "Manage own organization's profile",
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
  'fund.manage': 'Manage district CSR bank deposits, monthly bank interest, allocations and releases',
  'legacy.manage': 'Record prior-year CSR projects and historical records with documents',
  'impact.submit': 'Submit impact observations',
  'impact.manage': 'Define impact indicators and review observations',
  'document.upload': 'Upload documents to authorized records',
  'document.view_restricted': 'Download restricted documents',
  'report.generate': 'Generate and export reports',
  'audit.view': 'View the audit trail',
  'user.manage': 'Create, activate and deactivate users',
  'master.manage': 'Manage departments, blocks and reference data',
  'settings.manage': 'Manage system settings',
  'content.manage': 'Manage public gallery, CSR awards and news updates',
  'contact.view': 'View public contact messages',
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

export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  PUBLIC: ['project.view_public'],
  CORPORATE_USER: [
    'project.view_public',
    'org.manage_own',
    'interest.create',
    'interest.view_own',
    'partnership.view_own',
    'financial.submit',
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
  DISTRICT_CSR_NODAL_OFFICER: [
    ...ALL_READ_INTERNAL,
    'project.assign_reviewer',
    'project.review_nodal',
    'project.publish',
    'project.manage_lifecycle',
    'project.comment_internal',
    'org.verify',
    'interest.manage',
    'partnership.manage',
    'milestone.manage',
    'progress.review',
    'financial.review',
    'fund.manage',
    'legacy.manage',
    'impact.manage',
    'document.upload',
    'audit.view',
    'content.manage',
    'contact.view',
  ],
  COMPETENT_AUTHORITY: [
    ...ALL_READ_INTERNAL,
    'project.decide',
    'project.comment_internal',
    'project.archive',
    'fund.manage',
    'legacy.manage',
    'org.verify',
    'document.upload',
    'audit.view',
  ],
  // Technical administration only — deliberately no project decision, review or publication rights.
  SYSTEM_ADMIN: ['project.view_public', 'user.manage', 'master.manage', 'settings.manage', 'content.manage', 'audit.view', 'org.view_all', 'contact.view'],
  AUDITOR_READ_ONLY: [...ALL_READ_INTERNAL, 'audit.view'],
};

export const ROLE_LABELS: Record<Role, {label: string; description: string}> = {
  PUBLIC: {label: 'Public visitor', description: 'Browses published projects and impact information.'},
  CORPORATE_USER: {label: 'Corporate CSR user', description: 'Discovers projects and expresses interest on behalf of a company.'},
  IMPLEMENTING_AGENCY_USER: {label: 'Implementing agency user', description: 'NGO / agency staff reporting progress on assigned projects.'},
  DEPARTMENT_SUBMITTER: {label: 'Department submitter', description: 'Prepares and submits project proposals for a line department.'},
  DEPARTMENT_REVIEWER: {label: 'Department reviewer', description: 'Reviews proposals of their department and recommends or returns them.'},
  DISTRICT_CSR_NODAL_OFFICER: {label: 'District CSR nodal officer', description: 'Coordinates the district CSR workflow, partners and monitoring.'},
  COMPETENT_AUTHORITY: {label: 'Competent authority', description: 'Records the formal decision to approve a project for listing.'},
  SYSTEM_ADMIN: {label: 'System administrator', description: 'Technical administration of users and reference data. No approval authority.'},
  AUDITOR_READ_ONLY: {label: 'Auditor (read-only)', description: 'Reads records and the audit trail. Cannot change data.'},
};

export function can(role: Role | null | undefined, permission: Permission): boolean {
  if (!role) return permission === 'project.view_public';
  return ROLE_PERMISSIONS[role].includes(permission);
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

/** Which workspace a role lands in after sign-in. */
export function homeForRole(role: Role): string {
  switch (role) {
    case 'CORPORATE_USER':
      return '/corporate/dashboard';
    case 'IMPLEMENTING_AGENCY_USER':
      return '/agency/dashboard';
    case 'DEPARTMENT_SUBMITTER':
    case 'DEPARTMENT_REVIEWER':
      return '/department/dashboard';
    case 'COMPETENT_AUTHORITY':
      return '/dc';
    case 'PUBLIC':
      return '/projects';
    default:
      return '/admin/dashboard';
  }
}

/** Roles allowed into each workspace prefix (checked in layouts AND again in every action). */
export const WORKSPACE_ROLES: Record<'dc' | 'admin' | 'department' | 'corporate' | 'agency', readonly Role[]> = {
  dc: ['COMPETENT_AUTHORITY', 'DISTRICT_CSR_NODAL_OFFICER', 'SYSTEM_ADMIN', 'AUDITOR_READ_ONLY'],
  admin: ['DISTRICT_CSR_NODAL_OFFICER', 'COMPETENT_AUTHORITY', 'SYSTEM_ADMIN', 'AUDITOR_READ_ONLY'],
  department: ['DEPARTMENT_SUBMITTER', 'DEPARTMENT_REVIEWER'],
  corporate: ['CORPORATE_USER'],
  agency: ['IMPLEMENTING_AGENCY_USER'],
};
