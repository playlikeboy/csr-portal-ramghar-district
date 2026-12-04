/** Prints the RBAC matrix as a Markdown table (used to generate docs/handover/ARCHITECTURE.md). Run: npx tsx tests/print-rbac-matrix.ts */
import {ROLE_PERMISSIONS, PERMISSIONS, type Permission} from '../src/server/rbac';
import {ROLES} from '../src/server/db/schema';

const short: Record<string, string> = {
  PUBLIC: 'Public',
  CORPORATE_USER: 'Corp',
  IMPLEMENTING_AGENCY_USER: 'Agency',
  DEPARTMENT_SUBMITTER: 'Dept sub',
  DEPARTMENT_REVIEWER: 'Dept rev',
  DISTRICT_CSR_NODAL_OFFICER: 'Nodal',
  COMPETENT_AUTHORITY: 'Authority',
  SYSTEM_ADMIN: 'Sys admin',
  AUDITOR_READ_ONLY: 'Auditor',
};
const rows = [`| Permission | ${ROLES.map((r) => short[r]).join(' | ')} |`, `|---|${ROLES.map(() => ':-:').join('|')}|`];
for (const p of Object.keys(PERMISSIONS) as Permission[]) {
  rows.push(`| \`${p}\` — ${PERMISSIONS[p]} | ${ROLES.map((r) => (ROLE_PERMISSIONS[r].includes(p) ? '✓' : '')).join(' | ')} |`);
}
console.log(rows.join('\n'));
