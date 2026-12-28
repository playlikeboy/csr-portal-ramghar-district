/**
 * Workspace navigation. Icons are string keys resolved in the client shell (see components/shell/icons.tsx)
 * so this config can be passed from Server Components.
 * Hiding an item here is cosmetic only — every page and action re-checks permissions on the server.
 */
import type {Role} from '@/server/db/schema';
import type {Permission} from '@/server/rbac';

export type NavIconKey =
  | 'dashboard'
  | 'projects'
  | 'review'
  | 'add'
  | 'org'
  | 'corporate'
  | 'agency'
  | 'interest'
  | 'partnership'
  | 'monitoring'
  | 'finance'
  | 'impact'
  | 'reports'
  | 'users'
  | 'departments'
  | 'map'
  | 'audit'
  | 'settings'
  | 'documents'
  | 'profile'
  | 'bookmark'
  | 'inbox'
  | 'guide'
  | 'home'
  | 'bell'
  | 'gallery'
  | 'awards'
  | 'news'
  | 'partners'
  | 'marketplace';

export interface NavItem {
  label: string;
  href: string;
  icon: NavIconKey;
  permission?: Permission;
  roles?: Role[];
}
export interface NavSection {
  title: string;
  items: NavItem[];
}

export const DC_NAV: NavSection[] = [
  {
    title: 'Executive View',
    items: [
      {label: 'Overview', href: '/dc', icon: 'dashboard', permission: 'fund.view'},
      {label: 'Funds & Sanctions', href: '/dc/funds', icon: 'finance', permission: 'fund.view'},
      {label: 'Monitoring', href: '/dc/monitoring', icon: 'monitoring', permission: 'project.view_internal'},
      {label: 'Master Register', href: '/dc/register', icon: 'projects', permission: 'project.view_internal'},
      {label: 'Past Years & Docs', href: '/dc/legacy', icon: 'documents', permission: 'legacy.manage'},
    ],
  },
  {
    title: 'Others',
    items: [
      {label: 'All projects', href: '/admin/projects', icon: 'projects', permission: 'project.view_internal'},
      {label: 'Analytics', href: '/admin/analytics', icon: 'monitoring', permission: 'project.view_internal'},
      {label: 'District map', href: '/admin/map', icon: 'map', permission: 'project.view_internal'},
      {label: 'Impact', href: '/admin/impact', icon: 'impact', permission: 'project.view_internal'},
      {label: 'Reports', href: '/admin/reports', icon: 'reports', permission: 'report.generate'},
      {label: 'Audit trail', href: '/admin/audit-logs', icon: 'audit', permission: 'audit.view'},
      {label: 'Full District Cell', href: '/admin/dashboard', icon: 'departments', permission: 'project.view_internal'},
    ],
  },
];

export const ADMIN_NAV: NavSection[] = [
  {
    title: 'Overview',
    items: [
      {label: 'Command centre', href: '/admin/dashboard', icon: 'dashboard'},
      {label: 'DC Executive View', href: '/dc', icon: 'departments', permission: 'fund.view'},
      {label: 'District Fund Ledger', href: '/dc/funds', icon: 'finance', permission: 'fund.view'},
      {label: 'Past Years & Docs', href: '/dc/legacy', icon: 'documents', permission: 'legacy.manage'},
      {label: 'District map', href: '/admin/map', icon: 'map', permission: 'project.view_internal'},
      {label: 'Analytics', href: '/admin/analytics', icon: 'monitoring', permission: 'project.view_internal'},
    ],
  },
  {
    title: 'Public website',
    items: [
      {label: 'Gallery manager', href: '/admin/gallery', icon: 'gallery', permission: 'content.manage'},
      {label: 'Success stories', href: '/admin/success-stories', icon: 'awards', permission: 'content.manage'},
      {label: 'District awards', href: '/admin/awards', icon: 'awards', permission: 'content.manage'},
      {label: 'News & updates', href: '/admin/news', icon: 'news', permission: 'content.manage'},
      {label: 'Partner portals', href: '/admin/partner-portals', icon: 'partners', permission: 'content.manage'},
      {label: 'Tokrie showcase', href: '/admin/tokrie', icon: 'marketplace', permission: 'content.manage'},
    ],
  },
  {
    title: 'Project bank',
    items: [
      {label: 'All projects', href: '/admin/projects', icon: 'projects', permission: 'project.view_internal'},
      {label: 'New project', href: '/admin/projects/new', icon: 'add', permission: 'project.create'},
      {label: 'Review queue', href: '/admin/projects/review', icon: 'review', permission: 'project.view_internal'},
    ],
  },
  {
    title: 'Partners',
    items: [
      {label: 'Corporates', href: '/admin/corporates', icon: 'corporate', permission: 'org.view_all'},
      {label: 'Implementing agencies', href: '/admin/implementing-agencies', icon: 'agency', permission: 'org.view_all'},
      {label: 'Partner interests', href: '/admin/partner-interests', icon: 'interest', permission: 'interest.view_all'},
      {label: 'Partnerships', href: '/admin/partnerships', icon: 'partnership', permission: 'partnership.view_all'},
    ],
  },
  {
    title: 'Monitoring',
    items: [
      {label: 'Progress & milestones', href: '/admin/monitoring', icon: 'monitoring', permission: 'project.view_internal'},
      {label: 'Financials', href: '/admin/financials', icon: 'finance', permission: 'financial.view_all'},
      {label: 'Impact', href: '/admin/impact', icon: 'impact', permission: 'project.view_internal'},
      {label: 'Reports', href: '/admin/reports', icon: 'reports', permission: 'report.generate'},
    ],
  },
  {
    title: 'Administration',
    items: [
      {label: 'Users', href: '/admin/users', icon: 'users', permission: 'user.manage'},
      {label: 'Departments', href: '/admin/departments', icon: 'departments', permission: 'master.manage'},
      {label: 'Blocks & geography', href: '/admin/blocks', icon: 'map', permission: 'master.manage'},
      {label: 'Contact inbox', href: '/admin/inbox', icon: 'inbox', permission: 'contact.view'},
      {label: 'Audit trail', href: '/admin/audit-logs', icon: 'audit', permission: 'audit.view'},
      {label: 'Settings', href: '/admin/settings', icon: 'settings', permission: 'settings.manage'},
    ],
  },
];

export const DEPARTMENT_NAV: NavSection[] = [
  {
    title: 'Department',
    items: [
      {label: 'Dashboard', href: '/department/dashboard', icon: 'dashboard'},
      {label: 'Our projects', href: '/department/projects', icon: 'projects'},
      {label: 'New proposal', href: '/department/projects/new', icon: 'add', permission: 'project.create'},
      {label: 'Reviews', href: '/department/reviews', icon: 'review', permission: 'project.review_department'},
      {label: 'Monitoring', href: '/department/monitoring', icon: 'monitoring'},
      {label: 'Reports', href: '/department/reports', icon: 'reports'},
      {label: 'Profile', href: '/department/profile', icon: 'profile'},
    ],
  },
];

export const CORPORATE_NAV: NavSection[] = [
  {
    title: 'Company workspace',
    items: [
      {label: 'Dashboard', href: '/corporate/dashboard', icon: 'dashboard'},
      {label: 'CSR Funds Sent', href: '/corporate/funds', icon: 'finance', permission: 'fund.submit'},
      {label: 'Discover projects', href: '/corporate/projects', icon: 'projects'},
      {label: 'Saved projects', href: '/corporate/saved', icon: 'bookmark'},
      {label: 'Our interests', href: '/corporate/interests', icon: 'interest'},
      {label: 'Partnerships', href: '/corporate/partnerships', icon: 'partnership'},
      {label: 'Monitoring', href: '/corporate/monitoring', icon: 'monitoring'},
      {label: 'Documents', href: '/corporate/documents', icon: 'documents'},
      {label: 'Company profile', href: '/corporate/profile', icon: 'corporate'},
      {label: 'Settings', href: '/corporate/settings', icon: 'settings'},
    ],
  },
];

export const AGENCY_NAV: NavSection[] = [
  {
    title: 'Agency workspace',
    items: [
      {label: 'Dashboard', href: '/agency/dashboard', icon: 'dashboard'},
      {label: 'Assigned projects', href: '/agency/projects', icon: 'projects'},
      {label: 'Progress reporting', href: '/agency/progress', icon: 'monitoring'},
      {label: 'Impact reporting', href: '/agency/impact', icon: 'impact'},
      {label: 'Financial reports', href: '/agency/financials', icon: 'finance'},
      {label: 'Discover projects', href: '/agency/discover', icon: 'review'},
      {label: 'Documents', href: '/agency/documents', icon: 'documents'},
      {label: 'Organization profile', href: '/agency/profile', icon: 'agency'},
    ],
  },
];
