/**
 * Project lifecycle state machine. Pure — no I/O — so it is fully unit-testable.
 *
 * Need → Proposal → Department verification → Nodal review → Approval
 *   → Publication → Interest → Partnership → Implementation → Monitoring → Completion/Closure.
 *
 * An approval for listing is NOT a CSR partnership. Partnership states can only be reached
 * after publication, and PARTNERSHIP_FORMALIZED requires a recorded partnership agreement.
 */
import type {ProjectStatus, Role} from './db/schema';
import type {Permission} from './rbac';
import {can} from './rbac';

export type TransitionKey =
  | 'submit'
  | 'start_review'
  | 'request_changes'
  | 'resubmit'
  | 'recommend'
  | 'approve_for_listing'
  | 'reject'
  | 'publish'
  | 'unpublish'
  | 'mark_interest_received'
  | 'start_partnership'
  | 'formalize_partnership'
  | 'start_implementation'
  | 'mark_delayed'
  | 'resume'
  | 'complete'
  | 'close'
  | 'archive';

export interface TransitionRule {
  key: TransitionKey;
  label: string;
  from: readonly ProjectStatus[];
  to: ProjectStatus;
  permission: Permission;
  /** A written reason is mandatory. */
  requiresReason?: boolean;
  /** A formal reference (order number / letter) is mandatory. */
  requiresReference?: boolean;
  /** Extra guard evaluated with context. */
  guard?: (ctx: TransitionContext) => string | null;
  tone?: 'primary' | 'secondary' | 'danger';
}

export interface TransitionContext {
  role: Role;
  /** Department of the acting user (for department-scoped actions). */
  actorDepartmentId?: string | null;
  projectDepartmentId: string;
  hasFormalPartnership?: boolean;
  hasMilestones?: boolean;
  /** A department reviewer has recorded a RECOMMEND review for the current submission. */
  hasDepartmentRecommendation?: boolean;
}

const sameDepartment = (ctx: TransitionContext) =>
  ctx.role === 'DISTRICT_CSR_NODAL_OFFICER' || (ctx.actorDepartmentId && ctx.actorDepartmentId === ctx.projectDepartmentId)
    ? null
    : 'Only users of the responsible department can take this action.';

export const TRANSITIONS: readonly TransitionRule[] = [
  {key: 'submit', label: 'Submit for review', from: ['DRAFT'], to: 'SUBMITTED', permission: 'project.submit', guard: sameDepartment, tone: 'primary'},
  {key: 'resubmit', label: 'Resubmit with changes', from: ['CHANGES_REQUESTED'], to: 'SUBMITTED', permission: 'project.submit', guard: sameDepartment, requiresReason: true, tone: 'primary'},
  {key: 'start_review', label: 'Start department review', from: ['SUBMITTED'], to: 'UNDER_REVIEW', permission: 'project.review_department', guard: sameDepartment},
  {key: 'request_changes', label: 'Return for changes', from: ['SUBMITTED', 'UNDER_REVIEW', 'RECOMMENDED'], to: 'CHANGES_REQUESTED', permission: 'project.comment_internal', requiresReason: true, tone: 'secondary', guard: (ctx) => (ctx.role.startsWith('DEPARTMENT_') ? sameDepartment(ctx) : null)},
  {
    key: 'recommend',
    label: 'Recommend for approval',
    from: ['UNDER_REVIEW'],
    to: 'RECOMMENDED',
    permission: 'project.review_nodal',
    requiresReason: true,
    guard: (ctx) =>
      ctx.role === 'DISTRICT_CSR_NODAL_OFFICER' || ctx.hasDepartmentRecommendation
        ? null
        : 'The department reviewer must verify and recommend the proposal first.',
    tone: 'primary',
  },
  {key: 'approve_for_listing', label: 'Record approval for listing', from: ['RECOMMENDED'], to: 'APPROVED_FOR_LISTING', permission: 'project.decide', requiresReason: true, requiresReference: true, tone: 'primary'},
  {key: 'reject', label: 'Record rejection', from: ['SUBMITTED', 'UNDER_REVIEW', 'RECOMMENDED'], to: 'REJECTED', permission: 'project.decide', requiresReason: true, requiresReference: true, tone: 'danger'},
  {key: 'publish', label: 'Publish to project directory', from: ['APPROVED_FOR_LISTING'], to: 'PUBLISHED', permission: 'project.publish', tone: 'primary'},
  {key: 'unpublish', label: 'Withdraw from directory', from: ['PUBLISHED', 'INTEREST_RECEIVED'], to: 'APPROVED_FOR_LISTING', permission: 'project.publish', requiresReason: true, tone: 'secondary'},
  {key: 'mark_interest_received', label: 'Mark interest received', from: ['PUBLISHED'], to: 'INTEREST_RECEIVED', permission: 'interest.manage'},
  {key: 'start_partnership', label: 'Partnership discussions started', from: ['PUBLISHED', 'INTEREST_RECEIVED'], to: 'PARTNERSHIP_IN_PROGRESS', permission: 'partnership.manage'},
  {
    key: 'formalize_partnership',
    label: 'Mark partnership formalized',
    from: ['PARTNERSHIP_IN_PROGRESS'],
    to: 'PARTNERSHIP_FORMALIZED',
    permission: 'partnership.manage',
    requiresReference: true,
    guard: (ctx) => (ctx.hasFormalPartnership ? null : 'Record the partnership agreement before marking it formalized.'),
    tone: 'primary',
  },
  {
    key: 'start_implementation',
    label: 'Start implementation',
    from: ['PARTNERSHIP_FORMALIZED'],
    to: 'IMPLEMENTATION',
    permission: 'project.manage_lifecycle',
    guard: (ctx) => (ctx.hasMilestones ? null : 'Define at least one milestone before implementation starts.'),
    tone: 'primary',
  },
  {key: 'mark_delayed', label: 'Flag as delayed', from: ['IMPLEMENTATION'], to: 'DELAYED', permission: 'project.manage_lifecycle', requiresReason: true, tone: 'danger'},
  {key: 'resume', label: 'Back on track', from: ['DELAYED'], to: 'IMPLEMENTATION', permission: 'project.manage_lifecycle', requiresReason: true},
  {key: 'complete', label: 'Mark completed', from: ['IMPLEMENTATION', 'DELAYED'], to: 'COMPLETED', permission: 'project.manage_lifecycle', requiresReason: true, tone: 'primary'},
  {key: 'close', label: 'Close project', from: ['COMPLETED'], to: 'CLOSED', permission: 'project.manage_lifecycle', requiresReason: true},
  {key: 'archive', label: 'Archive', from: ['DRAFT', 'REJECTED', 'CLOSED', 'CHANGES_REQUESTED'], to: 'ARCHIVED', permission: 'project.archive', requiresReason: true, tone: 'danger'},
];

export class WorkflowError extends Error {
  readonly status = 422;
  constructor(message: string) {
    super(message);
    this.name = 'WorkflowError';
  }
}

export function getTransition(key: TransitionKey): TransitionRule {
  const rule = TRANSITIONS.find((t) => t.key === key);
  if (!rule) throw new WorkflowError(`Unknown transition: ${key}`);
  return rule;
}

/** Validates a transition and returns the target status, or throws WorkflowError / ForbiddenError semantics as messages. */
export function validateTransition(
  current: ProjectStatus,
  key: TransitionKey,
  ctx: TransitionContext,
  input: {reason?: string | null; reference?: string | null},
): {rule: TransitionRule; to: ProjectStatus} {
  const rule = getTransition(key);
  if (!can(ctx.role, rule.permission)) throw new WorkflowError('Your role is not authorised to take this action.');
  if (!rule.from.includes(current)) {
    throw new WorkflowError(`“${rule.label}” is not allowed while the project is ${statusLabel(current)}.`);
  }
  if (rule.requiresReason && !input.reason?.trim()) throw new WorkflowError('A reason is required for this action.');
  if (rule.requiresReference && !input.reference?.trim()) {
    throw new WorkflowError('A formal decision / agreement reference is required for this action.');
  }
  const guardMsg = rule.guard?.(ctx);
  if (guardMsg) throw new WorkflowError(guardMsg);
  return {rule, to: rule.to};
}

/**
 * Transitions this role may see from the current status (used to render action buttons).
 * Department-scope failures hide the action; other guard failures keep it visible with `blockedReason`.
 */
export function availableTransitions(
  current: ProjectStatus,
  ctx: TransitionContext,
): Array<TransitionRule & {blockedReason: string | null}> {
  return TRANSITIONS.filter((t) => t.from.includes(current) && can(ctx.role, t.permission))
    .filter((t) => !(t.guard === sameDepartment && sameDepartment(ctx)))
    .map((t) => ({...t, blockedReason: t.guard && t.guard !== sameDepartment ? t.guard(ctx) : null}));
}

export const PUBLIC_STATUSES: readonly ProjectStatus[] = [
  'PUBLISHED',
  'INTEREST_RECEIVED',
  'PARTNERSHIP_IN_PROGRESS',
  'PARTNERSHIP_FORMALIZED',
  'IMPLEMENTATION',
  'DELAYED',
  'COMPLETED',
  'CLOSED',
];

/** Proposals the nodal officer can approve and publish in one step. */
export const APPROVABLE_STATUSES: readonly ProjectStatus[] = ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'CHANGES_REQUESTED', 'RECOMMENDED', 'APPROVED_FOR_LISTING'];

export const isPubliclyVisible = (s: ProjectStatus) => PUBLIC_STATUSES.includes(s);

export const STATUS_META: Record<ProjectStatus, {label: string; tone: 'neutral' | 'info' | 'warning' | 'success' | 'danger' | 'accent'; stage: string}> = {
  DRAFT: {label: 'Draft', tone: 'neutral', stage: 'Proposal'},
  SUBMITTED: {label: 'Submitted', tone: 'info', stage: 'Proposal'},
  UNDER_REVIEW: {label: 'Under review', tone: 'info', stage: 'Verification'},
  CHANGES_REQUESTED: {label: 'Changes requested', tone: 'warning', stage: 'Verification'},
  RECOMMENDED: {label: 'Recommended', tone: 'accent', stage: 'Approval'},
  APPROVED_FOR_LISTING: {label: 'Approved for listing', tone: 'success', stage: 'Approval'},
  PUBLISHED: {label: 'Open for partnership', tone: 'success', stage: 'Listing'},
  INTEREST_RECEIVED: {label: 'Interest received', tone: 'accent', stage: 'Partnership'},
  PARTNERSHIP_IN_PROGRESS: {label: 'Partnership in progress', tone: 'accent', stage: 'Partnership'},
  PARTNERSHIP_FORMALIZED: {label: 'Partnership formalized', tone: 'success', stage: 'Partnership'},
  IMPLEMENTATION: {label: 'Under implementation', tone: 'info', stage: 'Implementation'},
  DELAYED: {label: 'Delayed', tone: 'danger', stage: 'Implementation'},
  COMPLETED: {label: 'Completed', tone: 'success', stage: 'Impact'},
  CLOSED: {label: 'Closed', tone: 'neutral', stage: 'Impact'},
  REJECTED: {label: 'Not approved', tone: 'danger', stage: 'Approval'},
  ARCHIVED: {label: 'Archived', tone: 'neutral', stage: 'Archive'},
};

export const statusLabel = (s: ProjectStatus) => STATUS_META[s].label;

export const LIFECYCLE_STAGES = [
  'Proposal',
  'Verification',
  'Approval',
  'Listing',
  'Partnership',
  'Implementation',
  'Impact',
] as const;
