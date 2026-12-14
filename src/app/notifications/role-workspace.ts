import type {Role} from '@/server/db/schema';
import {ADMIN_NAV, AGENCY_NAV, CORPORATE_NAV, DC_NAV, DEPARTMENT_NAV, type NavSection} from '@/lib/nav';

/** Which workspace shell to render shared pages (notifications, account) in, for a given role. */
export function workspaceForRole(role: Role): {workspace: 'dc' | 'admin' | 'department' | 'corporate' | 'agency'; label: string; nav: NavSection[]} {
  switch (role) {
    case 'COMPETENT_AUTHORITY':
      return {workspace: 'dc', label: 'DC Executive Office', nav: DC_NAV};
    case 'CORPORATE_USER':
      return {workspace: 'corporate', label: 'Company workspace', nav: CORPORATE_NAV};
    case 'IMPLEMENTING_AGENCY_USER':
      return {workspace: 'agency', label: 'Agency workspace', nav: AGENCY_NAV};
    case 'DEPARTMENT_SUBMITTER':
    case 'DEPARTMENT_REVIEWER':
      return {workspace: 'department', label: 'Department workspace', nav: DEPARTMENT_NAV};
    default:
      return {workspace: 'admin', label: 'District administration', nav: ADMIN_NAV};
  }
}
