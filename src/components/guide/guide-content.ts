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
  title: 'Welcome to Ramgarh CSR Connect',
  body: 'This portal connects verified development needs in Ramgarh district with responsible CSR partners, and tracks every project from proposal to impact. This short tour shows what you can do with your role. You can reopen it any time from “Guide & help” or by pressing the ? key.',
};

export const ROLE_GUIDES: Record<Role, RoleGuide> = {
  PUBLIC: {
    role: 'PUBLIC',
    title: 'Public visitor',
    summary: 'Explore published projects, see where they are, and follow progress and reported impact.',
    steps: [
      WELCOME,
      {title: 'Explore the project bank', body: 'Every listed project has been verified by its department and approved for listing by the competent authority. Filter by sector, block, budget and status.', href: '/projects', cta: 'Explore projects'},
      {title: 'See projects on the map', body: 'The impact page shows where work is happening across the six blocks. Sensitive sites (schools, health facilities) are shown only at block level.', href: '/impact', cta: 'Open impact view'},
      {title: 'Understand the numbers', body: 'Every figure states what it counts and the period. Demonstration records are clearly labelled “Illustrative Demo Data”.', href: '/reports', cta: 'View public reports'},
      {title: 'Become a CSR partner', body: 'Companies and eligible implementing agencies can register. Access to partner features starts after the district verifies the organization.', href: '/register', cta: 'Register an organization'},
    ],
  },
  CORPORATE_USER: {
    role: 'CORPORATE_USER',
    title: 'Corporate CSR user',
    summary: 'Discover verified projects that match your CSR policy, express interest, and follow implementation.',
    steps: [
      WELCOME,
      {title: 'Your dashboard', body: 'See your saved projects, open expressions of interest, active partnerships and the latest progress at a glance.', href: '/corporate/dashboard', cta: 'Open dashboard'},
      {title: 'Discover projects', body: 'Filter the project bank by sector, block, budget range and readiness. Open a project to read the need, the intervention, documents and indicators.', href: '/corporate/projects', cta: 'Discover projects'},
      {title: 'Express interest', body: 'On any open project, use “Express interest” to describe what you would like to support. This starts a conversation with the district team. It is not a commitment, sanction or transfer of funds — your company’s own CSR approvals still apply.', href: '/corporate/interests', cta: 'View my interests'},
      {title: 'Partnerships and monitoring', body: 'Once a partnership agreement is recorded, you can follow milestones, verified progress, financial categories and impact indicators for that project.', href: '/corporate/partnerships', cta: 'View partnerships'},
      {title: 'Keep your profile current', body: 'Your sector and block preferences help the district suggest suitable projects. Verification status is set by the district team after due diligence.', href: '/corporate/profile', cta: 'Company profile'},
    ],
  },
  IMPLEMENTING_AGENCY_USER: {
    role: 'IMPLEMENTING_AGENCY_USER',
    title: 'Implementing agency',
    summary: 'Report progress, evidence, finances and impact for projects your organization implements.',
    steps: [
      WELCOME,
      {title: 'Assigned projects', body: 'Projects appear here once a partnership names your organization as implementing agency.', href: '/agency/projects', cta: 'Assigned projects'},
      {title: 'Report progress', body: 'Submit a progress update for each reporting period with a narrative, physical progress and photographs or documents as evidence. The district team accepts, returns or flags each update.', href: '/agency/progress', cta: 'Report progress'},
      {title: 'Report impact and finances', body: 'Enter impact observations against the agreed indicators, and financial reports with each category kept separate: funds released, expenditure reported. Verification is done by the district.', href: '/agency/impact', cta: 'Impact reporting'},
      {title: 'Your organization profile', body: 'Keep registration details (CSR-1 / CRN) and documents current. Registering on this portal does not certify your organization — verification is a separate review.', href: '/agency/profile', cta: 'Organization profile'},
    ],
  },
  DEPARTMENT_SUBMITTER: {
    role: 'DEPARTMENT_SUBMITTER',
    title: 'Department submitter',
    summary: 'Prepare project proposals for your department and respond to review comments.',
    steps: [
      WELCOME,
      {title: 'Your department dashboard', body: 'See proposals by stage — drafts, under review, returned for changes, approved and published — plus milestones due on live projects.', href: '/department/dashboard', cta: 'Open dashboard'},
      {title: 'Create a proposal', body: 'Describe the need, objectives, intervention, location, beneficiaries (with the estimation method), cost estimate, readiness and O&M plan. Save as a draft anytime.', href: '/department/projects/new', cta: 'New proposal'},
      {title: 'Attach documents', body: 'Upload the DPR, technical estimate and supporting documents. Choose who can see each file: public, internal or restricted.', href: '/department/projects', cta: 'Our projects'},
      {title: 'Submit and respond', body: 'Submit sends the proposal to your department reviewer. If changes are requested you will be notified with the reason; update the proposal and resubmit.', href: '/department/projects', cta: 'Our projects'},
    ],
  },
  DEPARTMENT_REVIEWER: {
    role: 'DEPARTMENT_REVIEWER',
    title: 'Department reviewer',
    summary: 'Verify proposals from your department before they go to the district.',
    steps: [
      WELCOME,
      {title: 'Review queue', body: 'Proposals submitted by your department appear here. Start a review to take ownership.', href: '/department/reviews', cta: 'Open reviews'},
      {title: 'Verify or return', body: 'Check the need, site, cost estimate and documents. Record a department verification with remarks, or return the proposal with clear reasons.', href: '/department/reviews', cta: 'Open reviews'},
      {title: 'What happens next', body: 'After your verification, the District CSR nodal officer recommends the proposal to the competent authority, who records the formal decision.', href: '/guide#lifecycle', cta: 'See the lifecycle'},
    ],
  },
  DISTRICT_CSR_NODAL_OFFICER: {
    role: 'DISTRICT_CSR_NODAL_OFFICER',
    title: 'District CSR nodal officer',
    summary: 'Coordinate the full workflow — reviews, publication, partners, monitoring and reporting.',
    steps: [
      WELCOME,
      {title: 'Command centre', body: 'Your dashboard shows the whole portfolio: proposals awaiting action, delayed projects, upcoming milestones and partner enquiries. Click any chart to drill down.', href: '/admin/dashboard', cta: 'Open command centre'},
      {title: 'Review queue', body: 'Assign department reviewers, add internal comments, and recommend verified proposals to the competent authority. You cannot approve projects yourself.', href: '/admin/projects/review', cta: 'Review queue'},
      {title: 'Publish approved projects', body: 'Only projects with a recorded competent-authority decision and reference can be published to the public directory.', href: '/admin/projects', cta: 'All projects'},
      {title: 'Coordinate partners', body: 'Track expressions of interest, assign follow-up officers, log meetings and record partnership agreements separately from enquiries.', href: '/admin/partner-interests', cta: 'Partner interests'},
      {title: 'Monitor and report', body: 'Review progress updates and evidence, verify financial reports by category, and export portfolio, block, sector and financial reports as PDF, CSV or XLSX.', href: '/admin/monitoring', cta: 'Monitoring'},
    ],
  },
  COMPETENT_AUTHORITY: {
    role: 'COMPETENT_AUTHORITY',
    title: 'Competent authority',
    summary: 'Record formal decisions on recommended proposals and oversee the portfolio.',
    steps: [
      WELCOME,
      {title: 'Proposals awaiting your decision', body: 'Recommended proposals come to you with department and nodal remarks. Open one to read the full record and documents.', href: '/admin/projects/review', cta: 'Review queue'},
      {title: 'Record the decision', body: 'Record approval for listing or rejection with your reason and the formal order / reference number. The decision, reference and time are kept permanently in the project history.', href: '/admin/projects/review', cta: 'Review queue'},
      {title: 'Portfolio oversight', body: 'Use the command centre and reports to follow delays, completions and financial categories across the district.', href: '/admin/dashboard', cta: 'Command centre'},
    ],
  },
  SYSTEM_ADMIN: {
    role: 'SYSTEM_ADMIN',
    title: 'System administrator',
    summary: 'Manage users, reference data and settings. You have no project approval authority.',
    steps: [
      WELCOME,
      {title: 'Users and roles', body: 'Create accounts for officials and department users, assign roles and departments, and deactivate accounts that are no longer needed.', href: '/admin/users', cta: 'Manage users'},
      {title: 'Reference data', body: 'Maintain departments, blocks and geography. Replace illustrative centroids with verified district GIS data before production.', href: '/admin/departments', cta: 'Departments'},
      {title: 'Audit and settings', body: 'Every sensitive action is recorded in the audit trail. Settings control demo mode and notification behaviour.', href: '/admin/audit-logs', cta: 'Audit trail'},
    ],
  },
  AUDITOR_READ_ONLY: {
    role: 'AUDITOR_READ_ONLY',
    title: 'Auditor (read-only)',
    summary: 'Read all records and the complete audit trail. You cannot change data.',
    steps: [
      WELCOME,
      {title: 'Audit trail', body: 'Filter every recorded action by user, role, action type, record and date.', href: '/admin/audit-logs', cta: 'Open audit trail'},
      {title: 'Project histories', body: 'Each project shows its full status history: who moved it, when, why, and under which reference.', href: '/admin/projects', cta: 'All projects'},
      {title: 'Reports', body: 'Export portfolio, financial and impact reports for your review.', href: '/admin/reports', cta: 'Reports'},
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
