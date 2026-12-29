import {describe, expect, it} from 'vitest';
import {safePath} from '@/lib/request-path';
import {landingPath} from '@/server/rbac';

describe('the page opened after sign-in', () => {
  it('stays on this site', () => {
    expect(safePath('/dc/projects?add=1')).toBe('/dc/projects?add=1');
    for (const path of [null, undefined, '', 'dc', 'https://evil.example', '//evil.example', '/\\evil.example', '/\t/evil.example', '/\n/evil.example', 'javascript:alert(1)']) expect(safePath(path), String(path)).toBeNull();
  });

  it('is the page that was asked for, with its tab and filters', () => {
    expect(landingPath('COMPETENT_AUTHORITY', '/dc/monitoring?tab=pre-sanction')).toBe('/dc/monitoring?tab=pre-sanction');
    expect(landingPath('DISTRICT_CSR_NODAL_OFFICER', '/dc/projects?add=1')).toBe('/dc/projects?add=1');
    expect(landingPath('CORPORATE_USER', '/projects/some-project')).toBe('/projects/some-project');
  });

  it('is the own dashboard when that area belongs to another login', () => {
    expect(landingPath('SYSTEM_ADMIN', '/dc/funds')).toBe('/admin/dashboard');
    expect(landingPath('CORPORATE_USER', '/admin/users')).toBe('/corporate/dashboard');
    expect(landingPath('COMPETENT_AUTHORITY', '/corporate/funds')).toBe('/dc');
    expect(landingPath('AUDITOR_READ_ONLY', null)).toBe('/dc');
  });

  it('survives the second sign-in step', () => {
    const next = `/workspace?next=${encodeURIComponent('/dc/monitoring?tab=pre-sanction')}`;
    expect(landingPath('DISTRICT_CSR_NODAL_OFFICER', next)).toBe('/dc/monitoring?tab=pre-sanction');
    expect(landingPath('DISTRICT_CSR_NODAL_OFFICER', '/workspace?next=//evil.example')).toBe('/admin/dashboard');
    expect(landingPath('DISTRICT_CSR_NODAL_OFFICER', `/workspace?next=${encodeURIComponent(next)}`)).toBe('/admin/dashboard');
  });

  it('never returns to the sign-in pages', () => {
    for (const path of ['/login', '/login?next=/dc', '/mfa', '/workspace']) expect(landingPath('COMPETENT_AUTHORITY', path)).toBe('/dc');
  });
});
