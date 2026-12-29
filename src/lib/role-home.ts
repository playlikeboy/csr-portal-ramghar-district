/** Which workspace a role lands in after sign-in. Pure helper safe for both server and client. */
export function homeForRole(role: string | null | undefined): string {
  switch (role) {
    case 'CORPORATE_USER':
      return '/corporate/dashboard';
    case 'IMPLEMENTING_AGENCY_USER':
      return '/agency/dashboard';
    case 'DEPARTMENT_SUBMITTER':
    case 'DEPARTMENT_REVIEWER':
      return '/department/dashboard';
    case 'COMPETENT_AUTHORITY':
    case 'AUDITOR_READ_ONLY':
      return '/dc';
    case 'PUBLIC':
      return '/projects';
    default:
      return '/admin/dashboard';
  }
}
