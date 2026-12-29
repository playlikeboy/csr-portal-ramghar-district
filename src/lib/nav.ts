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
  /** Starts closed, unless the open page is inside it. */
  isCollapsible?: boolean;
  items: NavItem[];
}

const PROJECTS: NavItem = {label: 'Projects', href: '/dc/projects', icon: 'projects', permission: 'project.view_internal'};
const FUNDS: NavItem = {label: 'Funds', href: '/dc/funds', icon: 'finance', permission: 'fund.view'};
const COMPANIES: NavItem = {label: 'Corporates', href: '/admin/corporates', icon: 'corporate', permission: 'org.view_all'};
const AGENCIES: NavItem = {label: 'Implementing agencies', href: '/admin/implementing-agencies', icon: 'agency', permission: 'org.view_all'};
const REPORTS: NavItem = {label: 'Reports', href: '/admin/reports', icon: 'reports', permission: 'report.generate'};
const AUDIT: NavItem = {label: 'Audit trail', href: '/admin/audit-logs', icon: 'audit', permission: 'audit.view'};
const MASTER_REGISTER: NavItem = {label: 'Master Register', href: '/dc/register', icon: 'documents', permission: 'project.view_internal'};
const INSIGHTS: NavItem[] = [
  {label: 'District map', href: '/admin/map', icon: 'map', permission: 'project.view_internal'},
  {label: 'Analytics', href: '/admin/analytics', icon: 'monitoring', permission: 'project.view_internal'},
  {label: 'Impact', href: '/admin/impact', icon: 'impact', permission: 'project.view_internal'},
];
const WEBSITE: NavSection = {
  title: 'Public website',
  items: [
    {label: 'Gallery manager', href: '/admin/gallery', icon: 'gallery', permission: 'content.manage'},
    {label: 'Success stories', href: '/admin/success-stories', icon: 'awards', permission: 'content.manage'},
    {label: 'District awards', href: '/admin/awards', icon: 'awards', permission: 'content.manage'},
    {label: 'Government schemes', href: '/admin/schemes', icon: 'departments', permission: 'content.manage'},
    {label: 'News & updates', href: '/admin/news', icon: 'news', permission: 'content.manage'},
    {label: 'Partner portals', href: '/admin/partner-portals', icon: 'partners', permission: 'content.manage'},
    {label: 'Tokrie showcase', href: '/admin/tokrie', icon: 'marketplace', permission: 'content.manage'},
    {label: 'Contact inbox', href: '/admin/inbox', icon: 'inbox', permission: 'contact.view'},
  ],
};
const SYSTEM: NavItem[] = [
  {label: 'Users', href: '/admin/users', icon: 'users', permission: 'user.manage'},
  {label: 'Departments', href: '/admin/departments', icon: 'departments', permission: 'master.manage'},
  {label: 'Blocks & geography', href: '/admin/blocks', icon: 'map', permission: 'master.manage'},
  {label: 'Settings', href: '/admin/settings', icon: 'settings', permission: 'settings.manage'},
];

/** The DC sees everything and changes nothing. The auditor reads through the same menu. */
export const DC_NAV: NavSection[] = [
  {
    title: 'Overview',
    items: [
      {label: 'Dashboard', href: '/dc', icon: 'dashboard', permission: 'fund.view'},
      PROJECTS,
      FUNDS,
      {label: 'Monitoring', href: '/dc/monitoring', icon: 'monitoring', permission: 'project.view_internal'},
      MASTER_REGISTER,
      COMPANIES,
    ],
  },
  {title: 'Insights', items: [...INSIGHTS, REPORTS, AUDIT]},
];

/** The nodal officer: daily work first, then the website. The department and review steps stay under "More". */
export const OFFICER_NAV: NavSection[] = [
  {
    title: 'Daily work',
    items: [
      {label: 'Dashboard', href: '/admin/dashboard', icon: 'dashboard'},
      PROJECTS,
      FUNDS,
      COMPANIES,
      REPORTS,
      {label: 'DC view', href: '/dc', icon: 'departments', permission: 'fund.view'},
    ],
  },
  WEBSITE,
  {
    title: 'More',
    isCollapsible: true,
    items: [
      {label: 'New proposal', href: '/admin/projects/new', icon: 'add', permission: 'project.create'},
      {label: 'Review queue', href: '/admin/projects/review', icon: 'review', permission: 'project.view_internal'},
      {label: 'Project search', href: '/admin/projects', icon: 'projects', permission: 'project.view_internal'},
      MASTER_REGISTER,
      {label: 'Sanction progress', href: '/dc/monitoring', icon: 'monitoring', permission: 'project.view_internal'},
      {label: 'Progress & milestones', href: '/admin/monitoring', icon: 'monitoring', permission: 'project.view_internal'},
      {label: 'Financials', href: '/admin/financials', icon: 'finance', permission: 'financial.view_all'},
      AGENCIES,
      {label: 'Partner interests', href: '/admin/partner-interests', icon: 'interest', permission: 'interest.view_all'},
      {label: 'Partnerships', href: '/admin/partnerships', icon: 'partnership', permission: 'partnership.view_all'},
      ...INSIGHTS,
      ...SYSTEM,
      AUDIT,
    ],
  },
];

/** The IT administrator: website, logins and settings. No project or fund decisions. */
export const IT_NAV: NavSection[] = [
  {title: 'Overview', items: [{label: 'Dashboard', href: '/admin/dashboard', icon: 'dashboard'}]},
  WEBSITE,
  {title: 'Administration', items: [...SYSTEM, COMPANIES, AGENCIES, AUDIT]},
];

/** The menu follows the login, not the address, so it never changes while an officer moves between pages. */
export function officeFor(role: Role): {label: string; nav: NavSection[]} {
  switch (role) {
    case 'COMPETENT_AUTHORITY':
      return {label: 'DC Executive Office', nav: DC_NAV};
    case 'AUDITOR_READ_ONLY':
      return {label: 'Audit office', nav: DC_NAV};
    case 'SYSTEM_ADMIN':
      return {label: 'IT administration', nav: IT_NAV};
    default:
      return {label: 'District CSR Cell', nav: OFFICER_NAV};
  }
}

/** Departments, companies and agencies follow the officer's menu: daily work first. What is left goes under "More". */
export const DEPARTMENT_NAV: NavSection[] = [
  {
    title: 'Daily work',
    items: [
      {label: 'Dashboard', href: '/department/dashboard', icon: 'dashboard'},
      {label: 'Projects', href: '/department/projects', icon: 'projects'},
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
    title: 'Daily work',
    items: [
      {label: 'Dashboard', href: '/corporate/dashboard', icon: 'dashboard'},
      {label: 'Funds', href: '/corporate/funds', icon: 'finance', permission: 'fund.submit'},
      {label: 'Projects', href: '/corporate/monitoring', icon: 'projects'},
      {label: 'Discover projects', href: '/corporate/projects', icon: 'review'},
      {label: 'Our interests', href: '/corporate/interests', icon: 'interest'},
    ],
  },
  {
    title: 'More',
    isCollapsible: true,
    items: [
      {label: 'Saved projects', href: '/corporate/saved', icon: 'bookmark'},
      {label: 'Partnerships', href: '/corporate/partnerships', icon: 'partnership'},
      {label: 'Documents', href: '/corporate/documents', icon: 'documents'},
      {label: 'Company profile', href: '/corporate/profile', icon: 'corporate'},
      {label: 'Settings', href: '/corporate/settings', icon: 'settings'},
    ],
  },
];

export const AGENCY_NAV: NavSection[] = [
  {
    title: 'Daily work',
    items: [
      {label: 'Dashboard', href: '/agency/dashboard', icon: 'dashboard'},
      {label: 'Projects', href: '/agency/projects', icon: 'projects'},
      {label: 'Progress reporting', href: '/agency/progress', icon: 'monitoring'},
      {label: 'Impact reporting', href: '/agency/impact', icon: 'impact'},
      {label: 'Financial reports', href: '/agency/financials', icon: 'finance'},
    ],
  },
  {
    title: 'More',
    isCollapsible: true,
    items: [
      {label: 'Discover projects', href: '/agency/discover', icon: 'review'},
      {label: 'Documents', href: '/agency/documents', icon: 'documents'},
      {label: 'Organization profile', href: '/agency/profile', icon: 'agency'},
    ],
  },
];
