/**
 * Guide content shared by the onboarding tour (GuideHost) and the public /guide page.
 * Plain data — safe for server and client components.
 */
import type {Role} from '@/server/db/schema';

export interface GuideStep {
  title: string;
  body: string;
  href?: string;
  cta?: string;
}

export interface RoleGuide {
  role: Role;
  title: string;
  summary: string;
  steps: GuideStep[];
}

const WELCOME: GuideStep = {
  title: 'Welcome',
  body: 'This quick tour shows the main tools in your workspace. Use Next to move through the steps.',
};

export const ROLE_GUIDES: Record<Role, RoleGuide> = {
  PUBLIC: {
    role: 'PUBLIC',
    title: 'Public visitor',
    summary: 'Explore district CSR works, block map, gallery, awards, and Tokrie crafts.',
    steps: [
      WELCOME,
      {title: 'Find projects', body: 'Filter works by block, sector, financial year, partner company, budget, or status.', href: '/projects', cta: 'View projects'},
      {title: 'Explore block map', body: 'Inspect Ramgarh blockwise coverage across Mandu, Patratu, Ramgarh, Chitarpur, Gola & Dulmi.', href: '/map', cta: 'Open map'},
      {title: 'Gallery & awards', body: 'View district photo slideshows, awards, and local Ramgarh artisan crafts linked to tokrie.in.', href: '/gallery', cta: 'View gallery'},
      {title: 'Connect with CSR Cell', body: 'CSR companies and citizens can submit enquiries directly to the Ramgarh CSR Cell.', href: '/contact', cta: 'Contact CSR Cell'},
    ],
  },
  CORPORATE_USER: {
    role: 'CORPORATE_USER',
    title: 'CSR Corporate Partner workspace',
    summary: 'Declare CSR funds sent, upload bank transfer proofs, track Nodal approval, and discover projects.',
    steps: [
      WELCOME,
      {title: 'Your dashboard', body: 'See approved passbook credits, pending fund approvals, interests, and partnered projects.', href: '/corporate/dashboard', cta: 'Open dashboard'},
      {title: 'CSR Funds Sent console', body: 'Log CSR fund remittances with UTR & bank receipt PDFs, edit pending entries, and track Nodal verification.', href: '/corporate/funds', cta: 'Manage funds sent'},
      {title: 'Find projects', body: 'Use filters to discover approved district works across blocks & sectors.', href: '/corporate/projects', cta: 'Find projects'},
      {title: 'Show interest & track work', body: 'Express interest and track progress for projects your company supports.', href: '/corporate/partnerships', cta: 'View partnerships'},
      {title: 'Your profile', body: 'Keep your company details and CSR preferences up to date.', href: '/corporate/profile', cta: 'Open profile'},
    ],
  },
  IMPLEMENTING_AGENCY_USER: {
    role: 'IMPLEMENTING_AGENCY_USER',
    title: 'Agency workspace',
    summary: 'Send updates for projects assigned to your team.',
    steps: [
      WELCOME,
      {title: 'Your projects', body: 'Open the projects assigned to your team.', href: '/agency/projects', cta: 'View projects'},
      {title: 'Send progress', body: 'Add progress notes, photos, and files.', href: '/agency/progress', cta: 'Send progress'},
      {title: 'Report results', body: 'Update project results and spending.', href: '/agency/impact', cta: 'Report results'},
      {title: 'Your profile', body: 'Keep your agency details and files current.', href: '/agency/profile', cta: 'Open profile'},
    ],
  },
  DEPARTMENT_SUBMITTER: {
    role: 'DEPARTMENT_SUBMITTER',
    title: 'Department workspace',
    summary: 'Create proposals and reply to review notes.',
    steps: [
      WELCOME,
      {title: 'Your dashboard', body: 'See drafts, submitted proposals, and project updates.', href: '/department/dashboard', cta: 'Open dashboard'},
      {title: 'Create a proposal', body: 'Add the need, place, cost, and expected results.', href: '/department/projects/new', cta: 'New proposal'},
      {title: 'Add files', body: 'Upload the DPR and other useful files.', href: '/department/projects', cta: 'View projects'},
      {title: 'Submit', body: 'Send the proposal for review. Make changes when asked.', href: '/department/projects', cta: 'View projects'},
    ],
  },
  DEPARTMENT_REVIEWER: {
    role: 'DEPARTMENT_REVIEWER',
    title: 'Department reviewer',
    summary: 'Check proposals before they go to the district.',
    steps: [
      WELCOME,
      {title: 'Review queue', body: 'Open proposals sent by your department.', href: '/department/reviews', cta: 'Open reviews'},
      {title: 'Check each proposal', body: 'Check the need, place, cost, and files.', href: '/department/reviews', cta: 'Open reviews'},
      {title: 'Record your review', body: 'Verify the proposal or send it back with clear notes.', href: '/department/reviews', cta: 'Open reviews'},
      {title: 'Next step', body: 'The district team checks verified proposals next.', href: '/guide#lifecycle', cta: 'View steps'},
    ],
  },
  DISTRICT_CSR_NODAL_OFFICER: {
    role: 'DISTRICT_CSR_NODAL_OFFICER',
    title: 'District CSR Nodal Officer',
    summary: 'All-powers operational console for funds, projects, companies, sanctions & monitoring.',
    steps: [
      WELCOME,
      {title: 'Nodal control panel', body: 'Filter live remaining CSR balance, company deposits, and Recharts analytics across blocks & FYs.', href: '/admin/dashboard', cta: 'Open control panel'},
      {title: 'Create CSR project', body: 'Add and publish district CSR projects directly without waiting on multi-step submission queues.', href: '/admin/projects/new', cta: '+ New project'},
      {title: 'Funds, company receipts & approvals', body: 'Record direct deposits & bank interest, or verify and approve CSR Partner fund remittances.', href: '/dc/funds?tab=submissions', cta: 'Open fund ledger'},
      {title: 'Sanctions & monitoring', body: 'Review pending approvals, track implementation milestones, and manage CSR partners.', href: '/admin/monitoring', cta: 'Open monitoring'},
      {title: 'Gallery, news & reports', body: 'Upload photo slides, publish news/awards, or export structured CSV/XLSX/PDF reports.', href: '/admin/reports', cta: 'Open reports'},
    ],
  },
  COMPETENT_AUTHORITY: {
    role: 'COMPETENT_AUTHORITY',
    title: 'DC Sir (Competent Authority)',
    summary: 'Simple executive oversight of remaining CSR funds, company contributions & sanctions.',
    steps: [
      WELCOME,
      {title: 'DC executive workbench', body: 'Slice total funds received, utilized spend, and remaining balance using Excel-style filters and charts.', href: '/dc', cta: 'Open DC workbench'},
      {title: 'Funds & sanctions passbook', body: 'Inspect company-wise CSR receipts, bank interest, and project sanction releases.', href: '/dc/funds', cta: 'View funds'},
      {title: 'Pre & post-sanction tracking', body: 'Check pending proposals awaiting sanction alongside ongoing district implementation.', href: '/dc/monitoring', cta: 'View monitoring'},
      {title: 'Master register & CSV export', body: 'Search and download full project and CSR industry records.', href: '/dc/register', cta: 'Open master register'},
    ],
  },
  SYSTEM_ADMIN: {
    role: 'SYSTEM_ADMIN',
    title: 'IT Administrator',
    summary: 'Manage public Gallery slides, Awards, News, user logins, master data & settings.',
    steps: [
      WELCOME,
      {title: 'Gallery slide manager', body: 'Batch upload photos, replace images, edit captions, reorder slides, and curate Hero banners.', href: '/admin/gallery', cta: 'Manage gallery'},
      {title: 'Awards & news CMS', body: 'Publish District CSR Awards and official News & Updates shown on the public site.', href: '/admin/awards', cta: 'Manage awards'},
      {title: 'Users, partners & MFA reset', body: 'Create accounts for officers & CSR Corporate Partners, reset passwords, or reset optional MFA.', href: '/admin/users', cta: 'Manage users'},
      {title: 'Departments, blocks & settings', body: 'Maintain master block/department tables, answer citizen inbox messages, and inspect audit logs.', href: '/admin/settings', cta: 'Open settings'},
    ],
  },
  AUDITOR_READ_ONLY: {
    role: 'AUDITOR_READ_ONLY',
    title: 'Auditor',
    summary: 'Read project records and the audit trail.',
    steps: [
      WELCOME,
      {title: 'Audit trail', body: 'Filter actions by user, action, record, or date.', href: '/admin/audit-logs', cta: 'Open audit trail'},
      {title: 'Project history', body: 'See who changed a project and when.', href: '/admin/projects', cta: 'View projects'},
      {title: 'Reports', body: 'Download project, finance, and impact reports.', href: '/admin/reports', cta: 'Open reports'},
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
  {keys: '?', label: 'Open the guide'},
  {keys: 'Escape', label: 'Close dialogs and the guide'},
  {keys: 'Tab', label: 'Move between links, fields and buttons'},
] as const;
