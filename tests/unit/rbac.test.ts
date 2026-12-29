import {describe, expect, it} from 'vitest';
import {ROLE_PERMISSIONS, PERMISSIONS, WORKSPACE_ROLES, can, assertPermission, homeForRole, projectPowers, ForbiddenError, type Permission} from '@/server/rbac';
import {ROLES} from '@/server/db/schema';

const WRITE_PERMISSIONS = (Object.keys(PERMISSIONS) as Permission[]).filter(
  (p) =>
    !p.startsWith('project.view') &&
    !['org.view_all', 'interest.view_own', 'interest.view_all', 'partnership.view_own', 'partnership.view_all', 'financial.view_all', 'fund.view', 'document.view_restricted', 'report.generate', 'audit.view', 'contact.view'].includes(p),
);

describe('rbac matrix', () => {
  it('every role grants only known permissions', () => {
    for (const r of ROLES) for (const p of ROLE_PERMISSIONS[r]) expect(PERMISSIONS).toHaveProperty(p);
  });

  it('only the nodal officer records project decisions', () => {
    for (const r of ROLES) expect(can(r, 'project.decide'), r).toBe(r === 'DISTRICT_CSR_NODAL_OFFICER');
  });

  it('nodal officer holds all portal permissions', () => {
    for (const p of Object.keys(PERMISSIONS) as Permission[]) {
      expect(can('DISTRICT_CSR_NODAL_OFFICER', p), p).toBe(true);
    }
  });

  it('only the nodal officer edits, freezes or deletes any project', () => {
    for (const r of ROLES) {
      const isNodal = r === 'DISTRICT_CSR_NODAL_OFFICER';
      expect(can(r, 'project.edit_any'), r).toBe(isNodal);
      expect(can(r, 'project.delete'), r).toBe(isNodal);
      expect(can(r, 'project.freeze'), r).toBe(isNodal);
      expect(projectPowers(r), r).toEqual(isNodal ? {canApprove: true, canEdit: true, canFreeze: true, canDelete: true} : undefined);
    }
  });

  it('system admin has no approval, review or publication authority', () => {
    for (const p of ['project.decide', 'project.review_department', 'project.review_nodal', 'project.publish', 'project.manage_lifecycle', 'project.assign_reviewer'] as Permission[]) {
      expect(can('SYSTEM_ADMIN', p)).toBe(false);
    }
  });

  it('the collector and the auditor read everything and change nothing', () => {
    for (const r of ['COMPETENT_AUTHORITY', 'AUDITOR_READ_ONLY'] as const) {
      for (const p of WRITE_PERMISSIONS) expect(can(r, p), `${r} ${p}`).toBe(false);
      for (const p of ['project.view_internal', 'fund.view', 'financial.view_all', 'org.view_all', 'report.generate', 'audit.view'] as const) expect(can(r, p), `${r} ${p}`).toBe(true);
    }
  });

  it('corporate and agency users cannot see internal records', () => {
    for (const r of ['CORPORATE_USER', 'IMPLEMENTING_AGENCY_USER'] as const) {
      expect(can(r, 'project.view_internal')).toBe(false);
      expect(can(r, 'interest.view_all')).toBe(false);
      expect(can(r, 'financial.view_all')).toBe(false);
      expect(can(r, 'audit.view')).toBe(false);
      expect(can(r, 'document.view_restricted')).toBe(false);
    }
  });

  it('only implementing agencies and nodal officer submit progress', () => {
    for (const r of ROLES) expect(can(r, 'progress.submit')).toBe(r === 'IMPLEMENTING_AGENCY_USER' || r === 'DISTRICT_CSR_NODAL_OFFICER');
  });

  it('anonymous users only see public projects', () => {
    expect(can(null, 'project.view_public')).toBe(true);
    expect(can(undefined, 'project.view_internal')).toBe(false);
    expect(() => assertPermission(null, 'interest.create')).toThrow(ForbiddenError);
  });

  it('every role lands in a workspace it is allowed into', () => {
    for (const r of ROLES) {
      const home = homeForRole(r);
      const ws = home.split('/')[1] as keyof typeof WORKSPACE_ROLES;
      if (ws in WORKSPACE_ROLES) expect(WORKSPACE_ROLES[ws]).toContain(r);
      else expect(r).toBe('PUBLIC');
    }
  });
});
