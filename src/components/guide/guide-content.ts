/**
 * Guide content for the onboarding tour (GuideHost).
 * Plain data — safe for server and client components.
 */
import type {Role} from '@/server/db/schema';

export type GuidePlacement = 'top' | 'bottom' | 'left' | 'right' | 'bottom start' | 'top start' | 'right top';

export interface GuideStep {
  title: string;
  body: string;
  href?: string;
  cta?: string;
  /** Matches a `data-tour` attribute on the dashboard or shell. */
  target?: string;
  fallbackTargets?: string[];
  placement?: GuidePlacement;
}

export interface RoleGuide {
  role: Role;
  title: string;
  summary: string;
  steps: GuideStep[];
}

const SHELL_FALLBACKS = ['shell-help', 'shell-nav', 'shell-menu', 'public-nav', 'public-menu'];

export const ROLE_GUIDES: Record<Role, RoleGuide> = {
  PUBLIC: {
    role: 'PUBLIC',
    title: 'Public visitor',
    summary: 'Explore district CSR works, block map, gallery, awards, and Tokrie crafts.',
    steps: [
      {
        title: 'Main menu',
        body: 'Use this menu to move between projects, the block map, gallery, awards, news, and help.',
        target: 'public-nav',
        fallbackTargets: ['public-menu'],
        placement: 'bottom',
        href: '/projects',
        cta: 'View projects',
      },
      {
        title: 'Find projects',
        body: 'Filter works by block, sector, financial year, partner company, budget, or status.',
        target: 'public-nav',
        fallbackTargets: ['public-menu'],
        placement: 'bottom',
        href: '/projects',
        cta: 'View projects',
      },
      {
        title: 'Explore block map',
        body: 'Open Explore CSR Data to inspect coverage across Mandu, Patratu, Ramgarh, Chitarpur, Gola and Dulmi.',
        target: 'public-nav',
        fallbackTargets: ['public-menu'],
        placement: 'bottom',
        href: '/map',
        cta: 'Open map',
      },
      {
        title: 'Sign in to a workspace',
        body: 'Officers, companies, agencies and departments sign in here to open their own dashboard.',
        target: 'public-signin',
        fallbackTargets: SHELL_FALLBACKS,
        placement: 'bottom',
        href: '/login',
        cta: 'Sign in',
      },
    ],
  },
  CORPORATE_USER: {
    role: 'CORPORATE_USER',
    title: 'Company',
    summary: 'Your deposits and the projects you support.',
    steps: [
      {
        title: 'Your dashboard',
        body: 'Add a deposit or find a project from here.',
        target: 'dash-header',
        fallbackTargets: SHELL_FALLBACKS,
        placement: 'bottom',
        href: '/corporate/funds#add-deposit',
        cta: 'Add deposit',
      },
      {
        title: 'Shortcuts',
        body: 'Open funds, projects, partnerships and documents.',
        target: 'dash-jumps',
        fallbackTargets: ['dash-header', ...SHELL_FALLBACKS],
        placement: 'bottom',
      },
      {
        title: 'Your money',
        body: 'What you gave, and what was sanctioned and released for your projects.',
        target: 'dash-kpis',
        fallbackTargets: ['dash-jumps', ...SHELL_FALLBACKS],
        placement: 'bottom',
        href: '/corporate/funds',
        cta: 'Open funds',
      },
      {
        title: 'Projects you can support',
        body: 'Approved projects that fit your company. Open one to show interest.',
        target: 'dash-main',
        fallbackTargets: ['dash-kpis', ...SHELL_FALLBACKS],
        placement: 'top',
        href: '/corporate/projects',
        cta: 'Find projects',
      },
      {
        title: 'Menu',
        body: 'Daily work is on top. Profile and settings are under More. Replay this tour from help.',
        target: 'shell-nav',
        fallbackTargets: ['shell-menu', 'shell-help'],
        placement: 'right',
      },
    ],
  },
  IMPLEMENTING_AGENCY_USER: {
    role: 'IMPLEMENTING_AGENCY_USER',
    title: 'Agency',
    summary: 'Your projects and the reports you send.',
    steps: [
      {
        title: 'Your dashboard',
        body: 'Add progress, impact or expenditure from here.',
        target: 'dash-header',
        fallbackTargets: SHELL_FALLBACKS,
        placement: 'bottom',
        href: '/agency/progress',
        cta: 'Add progress',
      },
      {
        title: 'Shortcuts',
        body: 'Open projects, reports and documents.',
        target: 'dash-jumps',
        fallbackTargets: ['dash-header', ...SHELL_FALLBACKS],
        placement: 'bottom',
      },
      {
        title: 'Your figures',
        body: 'Money sanctioned and released for your projects, and work that is due.',
        target: 'dash-kpis',
        fallbackTargets: ['dash-jumps', ...SHELL_FALLBACKS],
        placement: 'bottom',
      },
      {
        title: 'Milestones due',
        body: 'Open one to see the project. Reports to correct are shown next to it.',
        target: 'dash-main',
        fallbackTargets: ['dash-queue', 'dash-kpis', ...SHELL_FALLBACKS],
        placement: 'top',
        href: '/agency/projects',
        cta: 'Open projects',
      },
      {
        title: 'Menu',
        body: 'Daily work is on top. Profile and team are under More. Replay this tour from help.',
        target: 'shell-nav',
        fallbackTargets: ['shell-menu', 'shell-help'],
        placement: 'right',
      },
    ],
  },
  DEPARTMENT_SUBMITTER: {
    role: 'DEPARTMENT_SUBMITTER',
    title: 'Department',
    summary: 'Your projects and proposals.',
    steps: [
      {
        title: 'Your dashboard',
        body: 'Add a proposal or open your projects from here.',
        target: 'dash-header',
        fallbackTargets: SHELL_FALLBACKS,
        placement: 'bottom',
        href: '/department/projects/new',
        cta: 'New proposal',
      },
      {
        title: 'Your figures',
        body: 'Projects, beneficiaries, and money sanctioned and released.',
        target: 'dash-kpis',
        fallbackTargets: ['dash-header', ...SHELL_FALLBACKS],
        placement: 'bottom',
        href: '/department/projects',
        cta: 'Open projects',
      },
      {
        title: 'Proposals by stage',
        body: 'Click a stage to open that list.',
        target: 'dash-pipeline',
        fallbackTargets: ['dash-kpis', ...SHELL_FALLBACKS],
        placement: 'top',
      },
      {
        title: 'Action queue',
        body: 'Proposals sent back to you and late work.',
        target: 'dash-queue',
        fallbackTargets: ['dash-pipeline', 'dash-kpis', ...SHELL_FALLBACKS],
        placement: 'top',
      },
      {
        title: 'Menu',
        body: 'Projects, reviews, monitoring and reports. Replay this tour from help.',
        target: 'shell-nav',
        fallbackTargets: ['shell-menu', 'shell-help'],
        placement: 'right',
      },
    ],
  },
  DEPARTMENT_REVIEWER: {
    role: 'DEPARTMENT_REVIEWER',
    title: 'Department reviewer',
    summary: 'Check proposals before they go to the district.',
    steps: [
      {
        title: 'Your dashboard',
        body: 'Open the review queue from here.',
        target: 'dash-header',
        fallbackTargets: SHELL_FALLBACKS,
        placement: 'bottom',
        href: '/department/reviews',
        cta: 'Open reviews',
      },
      {
        title: 'Department figures',
        body: 'Projects, beneficiaries, and money sanctioned and released.',
        target: 'dash-kpis',
        fallbackTargets: ['dash-header', ...SHELL_FALLBACKS],
        placement: 'bottom',
      },
      {
        title: 'Proposals by stage',
        body: 'Click a stage to open that list.',
        target: 'dash-pipeline',
        fallbackTargets: ['dash-kpis', ...SHELL_FALLBACKS],
        placement: 'top',
      },
      {
        title: 'Action queue',
        body: 'Proposals waiting for your check.',
        target: 'dash-queue',
        fallbackTargets: ['dash-pipeline', 'dash-kpis', ...SHELL_FALLBACKS],
        placement: 'top',
      },
      {
        title: 'Menu',
        body: 'Reviews, projects and reports. Replay this tour from help.',
        target: 'shell-nav',
        fallbackTargets: ['shell-menu', 'shell-help'],
        placement: 'right',
      },
    ],
  },
  DISTRICT_CSR_NODAL_OFFICER: {
    role: 'DISTRICT_CSR_NODAL_OFFICER',
    title: 'District CSR Nodal Officer',
    summary: 'Add and approve projects, manage the CSR fund, companies and the website.',
    steps: [
      {
        title: 'Nodal control panel',
        body: 'Everything starts here: projects, funds, companies and the website.',
        target: 'dash-header',
        fallbackTargets: SHELL_FALLBACKS,
        placement: 'bottom',
      },
      {
        title: 'Primary actions',
        body: 'Add a project, a deposit, bank interest or bank tax. A project you add is approved at once.',
        target: 'dash-actions',
        fallbackTargets: ['dash-header', ...SHELL_FALLBACKS],
        placement: 'bottom',
        href: '/dc/projects?add=1',
        cta: '+ Add project',
      },
      {
        title: 'Jump to work',
        body: 'These shortcuts open projects, funds, companies, the gallery, stories and users.',
        target: 'dash-jumps',
        fallbackTargets: ['dash-header', ...SHELL_FALLBACKS],
        placement: 'bottom',
      },
      {
        title: 'Pipeline counts',
        body: 'Tiles show total projects, items awaiting a decision, implementation, delays, and completions.',
        target: 'dash-kpis',
        fallbackTargets: ['dash-jumps', ...SHELL_FALLBACKS],
        placement: 'bottom',
      },
      {
        title: 'Action queue',
        body: 'Pending fund approvals, delayed projects, and overdue milestones appear here for follow-up.',
        target: 'dash-queue',
        fallbackTargets: ['dash-kpis', ...SHELL_FALLBACKS],
        placement: 'top',
        href: '/dc/funds?tab=submissions',
        cta: 'Open fund ledger',
      },
      {
        title: 'Workspace menu',
        body: 'Daily work is on top. Proposals, reviews and settings are under More. Replay this tour from help.',
        target: 'shell-nav',
        fallbackTargets: ['shell-menu', 'shell-help'],
        placement: 'right',
      },
    ],
  },
  COMPETENT_AUTHORITY: {
    role: 'COMPETENT_AUTHORITY',
    title: 'District Collector (DC)',
    summary: 'See every project, fund and report in one place.',
    steps: [
      {
        title: 'District dashboard',
        body: 'The whole CSR picture of the district: money received, sanctioned, released and left.',
        target: 'dash-header',
        fallbackTargets: SHELL_FALLBACKS,
        placement: 'bottom',
      },
      {
        title: 'Section tabs',
        body: 'Move between overview, projects, funds, monitoring and the master register.',
        target: 'dash-subnav',
        fallbackTargets: ['dash-header', ...SHELL_FALLBACKS],
        placement: 'bottom',
        href: '/dc/funds',
        cta: 'View funds',
      },
      {
        title: 'Fund and block analytics',
        body: 'Filter by year, block, company or sector. Every card and chart follows.',
        target: 'dash-workbench',
        fallbackTargets: ['dash-subnav', ...SHELL_FALLBACKS],
        placement: 'top',
      },
      {
        title: 'Waiting for approval',
        body: 'Proposals the nodal officer has still to approve are listed here.',
        target: 'dash-queue',
        fallbackTargets: ['dash-workbench', ...SHELL_FALLBACKS],
        placement: 'top',
        href: '/dc/monitoring',
        cta: 'View monitoring',
      },
      {
        title: 'Workspace menu',
        body: 'The left menu also opens companies, the map, analytics and reports. Replay this tour from help.',
        target: 'shell-nav',
        fallbackTargets: ['shell-menu', 'shell-help'],
        placement: 'right',
      },
    ],
  },
  SYSTEM_ADMIN: {
    role: 'SYSTEM_ADMIN',
    title: 'IT Administrator',
    summary: 'Manage public Gallery slides, Awards, News, partner portals, the Tokrie landing section, user logins, master data & settings.',
    steps: [
      {
        title: 'Website and access',
        body: 'This hub starts with public website content, then logins, geography, and settings.',
        target: 'dash-header',
        fallbackTargets: SHELL_FALLBACKS,
        placement: 'bottom',
      },
      {
        title: 'Public website',
        body: 'Open Gallery, Success stories, Awards, News, Partner portals, or Tokrie showcase. Each page starts with the current content.',
        target: 'dash-website',
        fallbackTargets: ['dash-header', ...SHELL_FALLBACKS],
        placement: 'bottom',
        href: '/admin/gallery',
        cta: 'Manage gallery',
      },
      {
        title: 'People, places and settings',
        body: 'Manage user logins, departments, blocks, the contact inbox, settings, and the audit trail.',
        target: 'dash-access',
        fallbackTargets: ['dash-website', ...SHELL_FALLBACKS],
        placement: 'top',
        href: '/admin/users',
        cta: 'Manage users',
      },
      {
        title: 'Workspace menu',
        body: 'The left menu lists every CMS and admin page. Replay this tour from the help button.',
        target: 'shell-nav',
        fallbackTargets: ['shell-menu', 'shell-help'],
        placement: 'right',
      },
    ],
  },
  AUDITOR_READ_ONLY: {
    role: 'AUDITOR_READ_ONLY',
    title: 'Auditor',
    summary: 'Read project records and the audit trail.',
    steps: [
      {
        title: 'District dashboard',
        body: 'Money received, sanctioned, released and left. You can read everything and change nothing.',
        target: 'dash-header',
        fallbackTargets: SHELL_FALLBACKS,
        placement: 'bottom',
      },
      {
        title: 'Section tabs',
        body: 'Move between overview, projects, funds, monitoring and the master register.',
        target: 'dash-subnav',
        fallbackTargets: ['dash-header', ...SHELL_FALLBACKS],
        placement: 'bottom',
        href: '/dc/projects',
        cta: 'View projects',
      },
      {
        title: 'Cards and charts',
        body: 'Filter by year, block, company or sector. Every card and chart follows.',
        target: 'dash-workbench',
        fallbackTargets: ['dash-subnav', ...SHELL_FALLBACKS],
        placement: 'top',
      },
      {
        title: 'Audit trail',
        body: 'Use the left menu to open the audit trail, reports, and project history.',
        target: 'shell-nav',
        fallbackTargets: ['shell-menu', 'shell-help'],
        placement: 'right',
        href: '/admin/audit-logs',
        cta: 'Open audit trail',
      },
    ],
  },
};

export const LIFECYCLE = [
  {stage: 'Proposal', who: 'Department submitter', what: 'Drafts the need, intervention, location, beneficiaries and cost, with DPR and estimates.'},
  {stage: 'Verification', who: 'Department reviewer', what: 'Checks the site, cost and documents, then verifies or returns with reasons.'},
  {stage: 'Recommendation', who: 'District CSR nodal officer', what: 'Reviews the verified proposal.'},
  {stage: 'Decision', who: 'District CSR nodal officer', what: 'Records approval for listing or rejection, with the formal order reference.'},
  {stage: 'Listing', who: 'District CSR nodal officer', what: 'Publishes approved projects to the public project bank.'},
  {stage: 'Interest', who: 'Companies', what: 'Express interest. This is a conversation, not a commitment or fund transfer.'},
  {stage: 'Partnership', who: 'District team with partners', what: 'Records the signed agreement, parties and responsibilities separately from enquiries.'},
  {stage: 'Implementation', who: 'Implementing agency', what: 'Delivers milestones and reports progress, evidence, expenditure and impact.'},
  {stage: 'Monitoring & impact', who: 'District and department', what: 'Accept or return updates, verify expenditure, and track indicators to completion.'},
] as const;

export const GLOSSARY = [
  {term: 'CSR', definition: 'Corporate Social Responsibility. Under Section 135 of the Companies Act, 2013, qualifying companies spend on activities listed in Schedule VII through their board-approved CSR policy.'},
  {term: 'Schedule VII', definition: 'The list of activities eligible as CSR under the Companies Act — for example education, health, sanitation, environment, livelihoods, rural development and sports.'},
  {term: 'CSR-1 and CRN', definition: 'Form CSR-1 is the registration filed with the Ministry of Corporate Affairs by entities that undertake CSR activities. On approval, the entity receives a CSR Registration Number (CRN).'},
  {term: 'CIN', definition: 'Corporate Identity Number assigned to a company by the Registrar of Companies.'},
  {term: 'DPR', definition: 'Detailed Project Report — the technical and financial document describing scope, design, cost and implementation plan.'},
  {term: 'Expression of interest', definition: 'A company’s request to discuss supporting a project. It is not a sanction, commitment or transfer of funds.'},
  {term: 'Partnership', definition: 'A recorded agreement (for example an MoU) between the parties, kept separate from interest enquiries.'},
  {term: 'Financial categories', definition: 'Estimated cost, approved cost, CSR commitment, funds released (as reported), expenditure reported, expenditure verified and other scheme funding are always shown separately — never added into one figure.'},
] as const;

export const FAQ = [
  {q: 'What is Ramgarh CSR Connect?', a: 'Ramgarh CSR Connect is the district CSR partnership, project discovery, and monitoring portal for Ramgarh district, Jharkhand.'},
  {q: 'Does the portal collect or transfer CSR money?', a: 'No. The portal coordinates discovery, partnerships and monitoring. Any fund flow follows the company’s own approved process and applicable law.'},
  {q: 'Can the district require a company to fund a project?', a: 'No. Companies decide their CSR spending under their own CSR policy and board approvals. The portal only facilitates.'},
  {q: 'Who verifies projects before they are listed?', a: 'The responsible department verifies the proposal, and the District CSR nodal officer records the approval.'},
  {q: 'Why are some locations shown only at block level?', a: 'Exact coordinates of schools, health facilities and services for vulnerable groups are not shown publicly.'},
  {q: 'How can a CSR partner or NGO connect with the district team?', a: 'Submit an enquiry via the Contact Us page (/contact) or reach out directly to the District CSR Nodal Officer for project onboarding and verification.'},
] as const;

export const SHORTCUTS = [
  {keys: '?', label: 'Open the dashboard tour'},
  {keys: 'Escape', label: 'Close dialogs and the tour'},
  {keys: '← →', label: 'Move between tour steps'},
  {keys: 'Tab', label: 'Move between links, fields and buttons'},
] as const;
