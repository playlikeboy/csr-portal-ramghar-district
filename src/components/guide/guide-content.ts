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
    summary: 'Find projects and follow local work.',
    steps: [
      WELCOME,
      {title: 'Find projects', body: 'Browse projects by place, sector, budget, or status.', href: '/projects', cta: 'View projects'},
      {title: 'Open the map', body: 'See where projects are running across Ramgarh.', href: '/map', cta: 'Open map'},
      {title: 'Read reports', body: 'View project and impact reports.', href: '/reports', cta: 'View reports'},
      {title: 'Become a partner', body: 'Register your company or agency to take part.', href: '/register', cta: 'Register'},
    ],
  },
  CORPORATE_USER: {
    role: 'CORPORATE_USER',
    title: 'Company workspace',
    summary: 'Find projects and track your work.',
    steps: [
      WELCOME,
      {title: 'Your dashboard', body: 'See saved projects, open interests, and active partnerships.', href: '/corporate/dashboard', cta: 'Open dashboard'},
      {title: 'Find projects', body: 'Use filters to find projects that match your CSR goals.', href: '/corporate/projects', cta: 'Find projects'},
      {title: 'Show interest', body: 'Send a note to the district team. It is not a funding promise.', href: '/corporate/interests', cta: 'View interests'},
      {title: 'Track your work', body: 'Follow updates for projects your company supports.', href: '/corporate/partnerships', cta: 'View partnerships'},
      {title: 'Your profile', body: 'Keep your company details up to date.', href: '/corporate/profile', cta: 'Open profile'},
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
    title: 'District workspace',
    summary: 'Manage reviews, partners, and project updates.',
    steps: [
      WELCOME,
      {title: 'District dashboard', body: 'See reviews, delays, milestones, and partner requests.', href: '/admin/dashboard', cta: 'Open dashboard'},
      {title: 'Review proposals', body: 'Check verified proposals and send recommendations. Final approval belongs to the competent authority.', href: '/admin/projects/review', cta: 'Review proposals'},
      {title: 'Publish projects', body: 'Publish a project after the formal decision is recorded.', href: '/admin/projects', cta: 'View projects'},
      {title: 'Work with partners', body: 'Track company interest and signed agreements.', href: '/admin/partner-interests', cta: 'View partner requests'},
      {title: 'Track progress', body: 'Review project updates, files, spending, and results.', href: '/admin/monitoring', cta: 'Open monitoring'},
    ],
  },
  COMPETENT_AUTHORITY: {
    role: 'COMPETENT_AUTHORITY',
    title: 'Competent authority',
    summary: 'Make formal decisions and check district progress.',
    steps: [
      WELCOME,
      {title: 'Review proposals', body: 'Read proposals with department and district notes.', href: '/admin/projects/review', cta: 'Open reviews'},
      {title: 'Record a decision', body: 'Approve or reject with the official reference.', href: '/admin/projects/review', cta: 'Record decision'},
      {title: 'Check progress', body: 'Use the dashboard and reports to follow district work.', href: '/admin/dashboard', cta: 'Open dashboard'},
    ],
  },
  SYSTEM_ADMIN: {
    role: 'SYSTEM_ADMIN',
    title: 'System admin',
    summary: 'Manage users and system data.',
    steps: [
      WELCOME,
      {title: 'Users and roles', body: 'Add users and give each person the right role.', href: '/admin/users', cta: 'Manage users'},
      {title: 'Location and departments', body: 'Keep department and location data up to date.', href: '/admin/departments', cta: 'Open departments'},
      {title: 'Audit and settings', body: 'Check saved actions and system settings. You cannot approve projects.', href: '/admin/audit-logs', cta: 'Open audit log'},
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
  {term: 'DMFT', definition: 'District Mineral Foundation Trust funds are a separate statutory source with their own governance. CSR and DMFT records are kept separate and this portal does not manage DMFT works.'},
  {term: 'Financial categories', definition: 'Estimated cost, approved cost, CSR commitment, funds released (as reported), expenditure reported, expenditure verified and other scheme funding are always shown separately — never added into one figure.'},
] as const;

export const FAQ = [
  {q: 'Is this an official Government of Jharkhand system?', a: 'No. Ramgarh CSR Connect is a proposed platform for discussion with the Office of the Deputy Commissioner, Ramgarh. It implies no endorsement, approval or funding commitment.'},
  {q: 'Does the portal collect or transfer CSR money?', a: 'No. The portal coordinates discovery, partnerships and monitoring. Any fund flow follows the company’s own approved process and applicable law.'},
  {q: 'Can the district require a company to fund a project?', a: 'No. Companies decide their CSR spending under their own CSR policy and board approvals. The portal only facilitates.'},
  {q: 'Who verifies projects before they are listed?', a: 'The responsible department verifies the proposal, the District CSR nodal officer recommends it, and the competent authority records the decision with a formal reference.'},
  {q: 'Why are some locations shown only at block level?', a: 'Exact coordinates of schools, health facilities and services for vulnerable groups are not shown publicly.'},
  {q: 'What does “Illustrative Demo Data” mean?', a: 'The record was created for demonstration. It is not a verified district record and must not be quoted as fact.'},
  {q: 'How does my organization get verified?', a: 'Register, complete your profile and upload registration documents. The district team reviews them and records the outcome with its source and date.'},
] as const;

export const SHORTCUTS = [
  {keys: '?', label: 'Open the guide'},
  {keys: 'Escape', label: 'Close dialogs and the guide'},
  {keys: 'Tab', label: 'Move between links, fields and buttons'},
] as const;
