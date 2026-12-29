import {describe, expect, it} from 'vitest';
import {
  TRANSITIONS,
  PUBLIC_STATUSES,
  availableTransitions,
  isPubliclyVisible,
  validateTransition,
  WorkflowError,
  type TransitionContext,
  type TransitionKey,
} from '@/server/workflow';
import {PROJECT_STATUSES, ROLES, type ProjectStatus, type Role} from '@/server/db/schema';
import {can} from '@/server/rbac';

const DEPT = 'dept-a';
const OTHER = 'dept-b';

function ctx(role: Role, over: Partial<TransitionContext> = {}): TransitionContext {
  return {
    role,
    actorDepartmentId: role.startsWith('DEPARTMENT_') ? DEPT : null,
    projectDepartmentId: DEPT,
    hasFormalPartnership: true,
    hasMilestones: true,
    hasDepartmentRecommendation: true,
    ...over,
  };
}
const full = {reason: 'Because', reference: 'REF/1'};

describe('workflow: role × status matrix', () => {
  for (const rule of TRANSITIONS) {
    describe(rule.key, () => {
      for (const role of ROLES) {
        for (const status of PROJECT_STATUSES) {
          const allowedRole = can(role, rule.permission);
          const allowedStatus = rule.from.includes(status);
          const shouldPass = allowedRole && allowedStatus;
          it(`${role} from ${status} → ${shouldPass ? 'allowed' : 'denied'}`, () => {
            const run = () => validateTransition(status, rule.key, ctx(role), full);
            if (shouldPass) expect(run().to).toBe(rule.to);
            else expect(run).toThrow(WorkflowError);
          });
        }
      }
    });
  }
});

describe('workflow: required inputs', () => {
  it('requires a reason where configured', () => {
    for (const rule of TRANSITIONS.filter((t) => t.requiresReason)) {
      const role = ROLES.find((r) => can(r, rule.permission))!;
      expect(() => validateTransition(rule.from[0], rule.key, ctx(role), {reason: '   ', reference: 'X'}), rule.key).toThrow(/reason/i);
    }
  });

  it('requires a formal reference for decisions and formalization', () => {
    const needsRef = TRANSITIONS.filter((t) => t.requiresReference).map((t) => t.key);
    expect(needsRef).toEqual(expect.arrayContaining(['approve_for_listing', 'reject', 'formalize_partnership']));
    expect(() => validateTransition('RECOMMENDED', 'approve_for_listing', ctx('DISTRICT_CSR_NODAL_OFFICER'), {reason: 'ok', reference: ''})).toThrow(/reference/i);
  });
});

describe('workflow: separation of duties', () => {
  it('only the nodal officer can approve for listing', () => {
    for (const role of ROLES) {
      const run = () => validateTransition('RECOMMENDED', 'approve_for_listing', ctx(role), full);
      if (role === 'DISTRICT_CSR_NODAL_OFFICER') expect(run().to).toBe('APPROVED_FOR_LISTING');
      else expect(run).toThrow(WorkflowError);
    }
  });

  it('system admin cannot move any project', () => {
    for (const status of PROJECT_STATUSES) {
      expect(availableTransitions(status, ctx('SYSTEM_ADMIN'))).toHaveLength(0);
    }
  });

  it('the collector and the auditor cannot move any project', () => {
    for (const status of PROJECT_STATUSES) {
      for (const role of ['COMPETENT_AUTHORITY', 'AUDITOR_READ_ONLY'] as const) expect(availableTransitions(status, ctx(role))).toHaveLength(0);
    }
  });

  it('publication requires an approval first', () => {
    expect(() => validateTransition('RECOMMENDED', 'publish', ctx('DISTRICT_CSR_NODAL_OFFICER'), full)).toThrow(WorkflowError);
    expect(validateTransition('APPROVED_FOR_LISTING', 'publish', ctx('DISTRICT_CSR_NODAL_OFFICER'), full).to).toBe('PUBLISHED');
  });
});

describe('workflow: guards', () => {
  it('department actions are limited to the responsible department', () => {
    const other = ctx('DEPARTMENT_SUBMITTER', {actorDepartmentId: OTHER});
    expect(() => validateTransition('DRAFT', 'submit', other, full)).toThrow(/department/i);
    expect(validateTransition('DRAFT', 'submit', ctx('DEPARTMENT_SUBMITTER'), full).to).toBe('SUBMITTED');
    const rev = ctx('DEPARTMENT_REVIEWER', {actorDepartmentId: OTHER});
    expect(() => validateTransition('SUBMITTED', 'start_review', rev, full)).toThrow(/department/i);
    expect(() => validateTransition('UNDER_REVIEW', 'request_changes', rev, full)).toThrow(/department/i);
  });

  it('department scope hides the action rather than showing it blocked', () => {
    const other = ctx('DEPARTMENT_SUBMITTER', {actorDepartmentId: OTHER});
    expect(availableTransitions('DRAFT', other).map((t) => t.key)).not.toContain('submit');
    expect(availableTransitions('DRAFT', ctx('DEPARTMENT_SUBMITTER')).map((t) => t.key)).toContain('submit');
  });

  it('nodal officer can advance proposals directly across departments', () => {
    const c = ctx('DISTRICT_CSR_NODAL_OFFICER', {hasDepartmentRecommendation: false, actorDepartmentId: null});
    expect(validateTransition('DRAFT', 'submit', c, full).to).toBe('SUBMITTED');
    expect(validateTransition('UNDER_REVIEW', 'recommend', c, full).to).toBe('RECOMMENDED');
  });

  it('partnership must be recorded before it is marked formalized', () => {
    const c = ctx('DISTRICT_CSR_NODAL_OFFICER', {hasFormalPartnership: false});
    expect(() => validateTransition('PARTNERSHIP_IN_PROGRESS', 'formalize_partnership', c, full)).toThrow(/partnership agreement/i);
    expect(validateTransition('PARTNERSHIP_IN_PROGRESS', 'formalize_partnership', ctx('DISTRICT_CSR_NODAL_OFFICER'), full).to).toBe('PARTNERSHIP_FORMALIZED');
  });

  it('implementation needs at least one milestone', () => {
    const c = ctx('DISTRICT_CSR_NODAL_OFFICER', {hasMilestones: false});
    expect(() => validateTransition('PARTNERSHIP_FORMALIZED', 'start_implementation', c, full)).toThrow(/milestone/i);
  });

  it('a listing approval never jumps straight to a partnership state', () => {
    const fromApproved = TRANSITIONS.filter((t) => t.from.includes('APPROVED_FOR_LISTING')).map((t) => t.to);
    expect(fromApproved).not.toContain('PARTNERSHIP_FORMALIZED');
    expect(fromApproved).not.toContain('PARTNERSHIP_IN_PROGRESS');
  });

  it('rejects unknown transitions', () => {
    expect(() => validateTransition('DRAFT', 'teleport' as TransitionKey, ctx('DISTRICT_CSR_NODAL_OFFICER'), full)).toThrow(WorkflowError);
  });
});

describe('workflow: public visibility', () => {
  const hidden: ProjectStatus[] = ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'CHANGES_REQUESTED', 'RECOMMENDED', 'APPROVED_FOR_LISTING', 'REJECTED', 'ARCHIVED'];
  it('internal stages are never public', () => {
    for (const s of hidden) expect(isPubliclyVisible(s)).toBe(false);
  });
  it('published and later stages are public', () => {
    expect(PUBLIC_STATUSES).toContain('PUBLISHED');
    expect(PUBLIC_STATUSES).toContain('IMPLEMENTATION');
    expect(PUBLIC_STATUSES).toContain('COMPLETED');
    expect(PUBLIC_STATUSES.length + hidden.length).toBe(PROJECT_STATUSES.length);
  });
});
