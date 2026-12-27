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
    title: 'CSR Corporate Partner workspace',
    summary: 'Declare CSR funds sent, upload bank transfer proofs, track Nodal approval, and discover projects.',
    steps: [
      {
        title: 'Your dashboard',
        body: 'This header shows your company workspace and the main actions for funds and project discovery.',
        target: 'dash-header',
        fallbackTargets: SHELL_FALLBACKS,
        placement: 'bottom',
      },
      {
        title: 'Funds and projects',
        body: 'Manage CSR Funds Sent to log remittances, or Discover projects to browse approved district works.',
        target: 'dash-actions',
        fallbackTargets: ['dash-header', ...SHELL_FALLBACKS],
        placement: 'bottom',
        href: '/corporate/funds',
        cta: 'Manage funds sent',
      },
      {
        title: 'Passbook snapshot',
        body: 'These figures show approved credits, pending nodal checks, open interests, and active partnerships.',
        target: 'dash-kpis',
        fallbackTargets: ['dash-header', ...SHELL_FALLBACKS],
        placement: 'bottom',
      },
      {
        title: 'Recommended work',
        body: 'Open a recommended project, express interest, and track partnerships from the left menu.',
        target: 'dash-main',
        fallbackTargets: ['dash-kpis', ...SHELL_FALLBACKS],
        placement: 'top',
        href: '/corporate/partnerships',
        cta: 'View partnerships',
      },
      {
        title: 'Workspace menu',
        body: 'The left menu holds funds, projects, partnerships, profile, and documents. Replay this tour from the help button.',
        target: 'shell-nav',
        fallbackTargets: ['shell-menu', 'shell-help'],
        placement: 'right',
      },
    ],
  },
  IMPLEMENTING_AGENCY_USER: {
    role: 'IMPLEMENTING_AGENCY_USER',
    title: 'Agency workspace',
    summary: 'Send updates for projects assigned to your team.',
    steps: [
      {
        title: 'Your dashboard',
        body: 'This is the agency home. Use the header actions to report impact or submit progress.',
        target: 'dash-header',
        fallbackTargets: SHELL_FALLBACKS,
        placement: 'bottom',
      },
      {
        title: 'Send updates',
        body: 'Submit progress notes, photos, and files, or report results and spending for assigned projects.',
        target: 'dash-actions',
        fallbackTargets: ['dash-header', ...SHELL_FALLBACKS],
        placement: 'bottom',
        href: '/agency/progress',
        cta: 'Send progress',
      },
      {
        title: 'Assigned work',
        body: 'These figures show assigned projects, upcoming milestones, overdue work, and returned reports.',
        target: 'dash-kpis',
        fallbackTargets: ['dash-header', ...SHELL_FALLBACKS],
        placement: 'bottom',
      },
      {
        title: 'Milestones',
        body: 'Open a due milestone to update the project. Returned reports appear beside this list.',
        target: 'dash-main',
        fallbackTargets: ['dash-kpis', ...SHELL_FALLBACKS],
        placement: 'top',
        href: '/agency/projects',
        cta: 'View projects',
      },
      {
        title: 'Workspace menu',
        body: 'Use the left menu for projects, progress, financials, impact, and your profile. Replay this tour from help.',
        target: 'shell-nav',
        fallbackTargets: ['shell-menu', 'shell-help'],
        placement: 'right',
      },
    ],
  },
  DEPARTMENT_SUBMITTER: {
    role: 'DEPARTMENT_SUBMITTER',
    title: 'Department workspace',
    summary: 'Create proposals and reply to review notes.',
    steps: [
      {
        title: 'Your dashboard',
        body: 'This header greets you and offers New proposal, All projects, and other department actions.',
        target: 'dash-header',
        fallbackTargets: SHELL_FALLBACKS,
        placement: 'bottom',
      },
      {
        title: 'Create a proposal',
        body: 'Start a new proposal with the need, place, cost, and expected results.',
        target: 'dash-actions',
        fallbackTargets: ['dash-header', ...SHELL_FALLBACKS],
        placement: 'bottom',
        href: '/department/projects/new',
        cta: 'New proposal',
      },
      {
        title: 'Project counts',
        body: 'These tiles open drafts, submitted work, reviews, listed projects, and delayed items.',
        target: 'dash-kpis',
        fallbackTargets: ['dash-header', ...SHELL_FALLBACKS],
        placement: 'bottom',
      },
      {
        title: 'Pipeline',
        body: 'Charts show where proposals sit in the lifecycle. Click a stage to open that list.',
        target: 'dash-pipeline',
        fallbackTargets: ['dash-kpis', ...SHELL_FALLBACKS],
        placement: 'top',
      },
      {
        title: 'Workspace menu',
        body: 'The left menu holds projects, reviews, monitoring, and reports. Replay this tour from the help button.',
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
        body: 'Reviewers start here, then open the review queue from the header or the left menu.',
        target: 'dash-header',
        fallbackTargets: SHELL_FALLBACKS,
        placement: 'bottom',
      },
      {
        title: 'Review queue',
        body: 'Open the review queue to check proposals sent by your department.',
        target: 'dash-actions',
        fallbackTargets: ['dash-header', ...SHELL_FALLBACKS],
        placement: 'bottom',
        href: '/department/reviews',
        cta: 'Open reviews',
      },
      {
        title: 'Project counts',
        body: 'These tiles show drafts, submitted proposals, and items waiting for review.',
        target: 'dash-kpis',
        fallbackTargets: ['dash-header', ...SHELL_FALLBACKS],
        placement: 'bottom',
      },
      {
        title: 'Pipeline',
        body: 'Use the stage chart to see how many proposals are in verification, approval, or listing.',
        target: 'dash-pipeline',
        fallbackTargets: ['dash-kpis', ...SHELL_FALLBACKS],
        placement: 'top',
      },
      {
        title: 'Workspace menu',
        body: 'The left menu opens reviews, projects, and reports. Replay this tour from the help button.',
        target: 'shell-nav',
        fallbackTargets: ['shell-menu', 'shell-help'],
        placement: 'right',
      },
    ],
  },
  DISTRICT_CSR_NODAL_OFFICER: {
    role: 'DISTRICT_CSR_NODAL_OFFICER',
    title: 'District CSR Nodal Officer',
    summary: 'All-powers operational console for funds, projects, companies, sanctions & monitoring.',
    steps: [
      {
        title: 'Nodal control panel',
        body: 'This is the district control panel. Create projects, record funds, or export reports from the header.',
        target: 'dash-header',
        fallbackTargets: SHELL_FALLBACKS,
        placement: 'bottom',
      },
      {
        title: 'Primary actions',
        body: 'New Project, Add Company Fund, Add Interest, and Reports sit here for daily nodal work.',
        target: 'dash-actions',
        fallbackTargets: ['dash-header', ...SHELL_FALLBACKS],
        placement: 'bottom',
        href: '/admin/projects/new',
        cta: '+ New project',
      },
      {
        title: 'Jump to work',
        body: 'These shortcuts open projects, the review queue, funds, companies, stories, and users.',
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
        body: 'The left menu covers the public website, funds, monitoring, and reports. Replay this tour from help.',
        target: 'shell-nav',
        fallbackTargets: ['shell-menu', 'shell-help'],
        placement: 'right',
      },
    ],
  },
  COMPETENT_AUTHORITY: {
    role: 'COMPETENT_AUTHORITY',
    title: 'DC Sir (Competent Authority)',
    summary: 'Simple executive oversight of remaining CSR funds, company contributions & sanctions.',
    steps: [
      {
        title: 'DC executive workbench',
        body: 'This dashboard shows the district fund position, company contributions, and sanctions.',
        target: 'dash-header',
        fallbackTargets: SHELL_FALLBACKS,
        placement: 'bottom',
      },
      {
        title: 'Section tabs',
        body: 'Move between overview, funds, monitoring, the master register, and past-year documents.',
        target: 'dash-subnav',
        fallbackTargets: ['dash-header', ...SHELL_FALLBACKS],
        placement: 'bottom',
        href: '/dc/funds',
        cta: 'View funds',
      },
      {
        title: 'Fund and block analytics',
        body: 'Filter remaining balance, utilised spend, and company deposits with the workbench charts.',
        target: 'dash-workbench',
        fallbackTargets: ['dash-subnav', ...SHELL_FALLBACKS],
        placement: 'top',
      },
      {
        title: 'Sanction queue',
        body: 'Proposals waiting for a DC decision are listed here. Open one to record approval or return it.',
        target: 'dash-queue',
        fallbackTargets: ['dash-workbench', ...SHELL_FALLBACKS],
        placement: 'top',
        href: '/dc/monitoring',
        cta: 'View monitoring',
      },
      {
        title: 'Workspace menu',
        body: 'The left menu also opens funds, monitoring, the register, and district reports. Replay this tour from help.',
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
        body: 'This read-only dashboard shows pipeline counts and the action queue.',
        target: 'dash-header',
        fallbackTargets: SHELL_FALLBACKS,
        placement: 'bottom',
      },
      {
        title: 'Pipeline counts',
        body: 'Tiles open the project list filtered by decision, implementation, delay, or completion.',
        target: 'dash-kpis',
        fallbackTargets: ['dash-header', ...SHELL_FALLBACKS],
        placement: 'bottom',
        href: '/admin/projects',
        cta: 'View projects',
      },
      {
        title: 'Action queue',
        body: 'Delayed projects and overdue milestones are listed for review. Auditors can inspect, not change, records.',
        target: 'dash-queue',
        fallbackTargets: ['dash-kpis', ...SHELL_FALLBACKS],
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
  {stage: 'Recommendation', who: 'District CSR nodal officer', what: 'Reviews the verified proposal and recommends it to the competent authority.'},
  {stage: 'Decision', who: 'Competent authority', what: 'Records approval for listing or rejection, with the formal order reference.'},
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
  {q: 'Who verifies projects before they are listed?', a: 'The responsible department verifies the proposal, the District CSR nodal officer recommends it, and the competent authority records the decision with a formal reference.'},
  {q: 'Why are some locations shown only at block level?', a: 'Exact coordinates of schools, health facilities and services for vulnerable groups are not shown publicly.'},
  {q: 'How can a CSR partner or NGO connect with the district team?', a: 'Submit an enquiry via the Contact Us page (/contact) or reach out directly to the District CSR Nodal Officer for project onboarding and verification.'},
] as const;

export const SHORTCUTS = [
  {keys: '?', label: 'Open the dashboard tour'},
  {keys: 'Escape', label: 'Close dialogs and the tour'},
  {keys: '← →', label: 'Move between tour steps'},
  {keys: 'Tab', label: 'Move between links, fields and buttons'},
] as const;
