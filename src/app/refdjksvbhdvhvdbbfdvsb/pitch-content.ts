export const FILES = {
  conceptNote: '/documents/District_CSR_Management_Portal_Concept_Note.docx',
  statusSheet: '/documents/PsuNonPSUWiseReport_filled.xlsx',
  deck: '/refdjksvbhdvhvdbbfdvsb/ramgarh-csr-connect-pitch.pptx',
  pitchVideo: '/refdjksvbhdvhvdbbfdvsb/ramgarh_csr_connect_pitch.mp4',
  pitchCaptions: '/refdjksvbhdvhvdbbfdvsb/ramgarh_csr_connect_pitch.vtt',
  howToVideo: '/refdjksvbhdvhvdbbfdvsb/ramgarh_csr_connect_how_to_use.mp4',
  explainerVideo: '/refdjksvbhdvhvdbbfdvsb/ramgarh_csr_connect_explainer.mp4',
  blueprint: '/refdjksvbhdvhvdbbfdvsb/ramgarh-csr-connect-blueprint.pdf',
} as const;

export const SHARED_ACCOUNT_PASSWORD = process.env.SEED_DEMO_PASSWORD ?? 'Ramgarh@Demo2026';

export interface PortalAccount {
  id: string;
  roleTitle: string;
  roleCode: string;
  email: string;
  workspaceRoute: string;
  workspaceLabel: string;
  tone: 'accent' | 'success' | 'info' | 'warning' | 'neutral';
  summary: string;
  capabilities: readonly string[];
}

export interface PartnerLoginAccount {
  id: string;
  companyName: string;
  shortName: string;
  email: string;
  portfolioSummary: string;
  workspaceRoute: string;
}

export const PORTAL_ACCOUNTS: readonly PortalAccount[] = [
  {
    id: 'dc',
    roleTitle: 'DC Sir (Competent Authority)',
    roleCode: 'COMPETENT_AUTHORITY',
    email: 'authority@demo.ramgarh-csr.in',
    workspaceRoute: '/dc',
    workspaceLabel: 'DC Executive Workbench (/dc)',
    tone: 'accent',
    summary:
      'Executive oversight across the official Ramgarh CSR register: slicer filters, Recharts graphs, remaining CSR fund balance, company deposits, and sanctions.',
    capabilities: [
      'Filter live CSR figures across Financial Year, Block, Sector, CSR Company, and Project Stage',
      'Track District Passbook Balance, Direct Company Receipts (PVUNL PSU, CCL PSU, Dayal Steels Non-PSU), Interest Pool (₹78.84 L), and Project Sanctions (₹9.37 Cr)',
      'Inspect interactive Recharts company/block/sector visuals and export filtered CSV registers',
      'Review Pre-Sanction, Post-Sanction Monitoring (/dc/monitoring), District Fund Passbook & Partner Approvals (/dc/funds), and Master Register (/dc/register)',
    ],
  },
  {
    id: 'nodal',
    roleTitle: 'District CSR Nodal Officer',
    roleCode: 'DISTRICT_CSR_NODAL_OFFICER',
    email: 'nodal@demo.ramgarh-csr.in',
    workspaceRoute: '/admin/dashboard',
    workspaceLabel: 'Nodal All-Powers Console (/admin/dashboard)',
    tone: 'success',
    summary:
      'Primary operational authority holding all permissions: verify and approve CSR partner fund transfers, create/publish projects with cover photos, manage companies, and oversee monitoring.',
    capabilities: [
      'Approve or Return CSR partner fund transfers in /dc/funds?tab=submissions — verified approvals credit the District CSR Passbook atomically',
      'Create projects directly (/admin/projects/new) with optional project cover photo uploads shown on /projects and /projects/[slug]',
      'Manage CSR Companies (/admin/corporates), Implementing Agencies (/admin/implementing-agencies), Financial Reviews (/admin/financials), and Monitoring (/admin/monitoring)',
      'Create & reset logins for officers and CSR Corporate Partners under /admin/users, and manage Success Stories, Gallery, Awards, News & Reports',
    ],
  },
  {
    id: 'it-admin',
    roleTitle: 'IT Administrator',
    roleCode: 'SYSTEM_ADMIN',
    email: 'admin@demo.ramgarh-csr.in',
    workspaceRoute: '/admin/dashboard',
    workspaceLabel: 'IT Admin CMS & User Hub (/admin/dashboard)',
    tone: 'info',
    summary:
      'Maintains public website content (Gallery slides, Success Stories, News with PDF attachments, District Awards), user logins across officers & CSR companies, blocks, departments, and settings.',
    capabilities: [
      'Batch-upload, caption, reorder, replace photos, and curate Hero slides in Gallery Manager (/admin/gallery)',
      'Publish multi-photo Success Stories (/admin/success-stories) with homepage spotlight visibility control',
      'Publish Announcements, Circulars, and Updates with cover photos & inline PDFs in News Manager (/admin/news)',
      'Provision officer and CSR Corporate Partner logins (/admin/users), maintain Ramgarh Blocks/Departments, answer Inbox (/admin/inbox), and inspect Audit Logs',
    ],
  },
  {
    id: 'corporate',
    roleTitle: 'CSR Corporate Partners',
    roleCode: 'CORPORATE_USER',
    email: 'pvunl@demo.ramgarh-csr.in · ccl@demo.ramgarh-csr.in · dayal@demo.ramgarh-csr.in',
    workspaceRoute: '/corporate/funds',
    workspaceLabel: 'CSR Partner Workspace (/corporate/dashboard & /corporate/funds)',
    tone: 'warning',
    summary:
      'Dedicated logins for verified CSR donor companies (PVUNL, CCL, Dayal Steels) to declare funds sent to the district, attach bank advice proofs, and track live Nodal Officer approvals.',
    capabilities: [
      'Log new CSR fund transfers sent via RTGS/NEFT/IMPS/Cheque with UTR reference, target scheme or District Pool, and optional bank proof upload (/corporate/funds)',
      'Edit/resubmit returned submissions or withdraw pending entries prior to Nodal Officer verification',
      'View company-scoped Verified District Passbook credits alongside project sanction utilization & supported projects (/corporate/dashboard)',
      'Discover open district CSR proposals (/corporate/projects), bookmark shortlists, express partnership interest, and monitor execution',
    ],
  },
  {
    id: 'public',
    roleTitle: 'Public Visitor',
    roleCode: 'PUBLIC',
    email: 'Open access — no login required',
    workspaceRoute: '/',
    workspaceLabel: 'Public Ramgarh CSR Portal (/)',
    tone: 'neutral',
    summary:
      'Public district window serving all 19 official Ramgarh CSR projects (₹9.37 Cr sanctioned), interactive sector/block views, Concept Note (/about), Success Stories, Gallery, News & Reports.',
    capabilities: [
      'Explore FY-wise CSR Summary KPIs, interactive sector buttons, charts, 6-block Ramgarh map, and Success Stories on /',
      'Browse all verified CSR works with cover photos on /projects and detailed project pages (/projects/[slug])',
      'Inspect Stakeholders & CSR Flow Models on /about with direct downloads for PsuNonPSUWiseReport_filled.xlsx and Concept Note DOCX',
      'Explore multi-slide photos (/gallery), detailed bulletins with inline PDFs (/news), /awards, /partners, /impact, /reports, and Tokrie Ramgarh (tokrie.in)',
    ],
  },
] as const;

export const PARTNER_ACCOUNTS: readonly PartnerLoginAccount[] = [
  {
    id: 'pvunl',
    companyName: 'Patratu Vidyut Utpadan Nigam Ltd. (PVUNL)',
    shortName: 'PVUNL',
    email: 'pvunl@demo.ramgarh-csr.in',
    portfolioSummary: '₹2.00 Cr PSU passbook credits · 4 School Science Labs, Rajrappa 254 Shops, Disum Guru Atithishala, Civil Court Audio, Toilets, Hunar & ALIMCO',
    workspaceRoute: '/corporate/funds',
  },
  {
    id: 'ccl',
    companyName: 'Central Coalfields Limited (CCL)',
    shortName: 'CCL',
    email: 'ccl@demo.ramgarh-csr.in',
    portfolioSummary: '₹3.67 Cr PSU passbook credits · 157 Anganwadi Centres, Bijulia Pond Renovation (88%), Sadar Hospital Equipment & Mushroom Cultivation',
    workspaceRoute: '/corporate/funds',
  },
  {
    id: 'dayal',
    companyName: 'Dayal Steels',
    shortName: 'Dayal Steels',
    email: 'dayal@demo.ramgarh-csr.in',
    portfolioSummary: '₹4.42 L Non-PSU passbook credits · Nagar Parishad Ramgarh sanitation staff daily wages (₹26.52 L annual sanction)',
    workspaceRoute: '/corporate/funds',
  },
] as const;

export const LEGACY_HIDDEN_ROLES = [
  {code: 'DEPARTMENT_SUBMITTER', label: 'Department Submitter', status: 'Consolidated under Nodal Officer workflow & deactivated in DB'},
  {code: 'DEPARTMENT_REVIEWER', label: 'Department Reviewer', status: 'Consolidated under Nodal Officer workflow & deactivated in DB'},
  {code: 'IMPLEMENTING_AGENCY_USER', label: 'Implementing Agency (NGO)', status: 'Consolidated under Nodal monitoring & deactivated in DB'},
  {code: 'AUDITOR_READ_ONLY', label: 'Internal Auditor', status: 'Deactivated in DB; DC & Nodal hold direct register and audit access'},
] as const;

export const WHO = [
  {
    title: 'DC Sir (Competent Authority)',
    line: 'Single executive workbench at /dc for remaining CSR balance, company receipts, Recharts analytics, Excel-style filters, and sanction decisions.',
  },
  {
    title: 'District CSR Nodal Officer',
    line: 'All-powers workspace to approve CSR partner fund transfers, create/manage projects & cover images, verify progress, and oversee all districts.',
  },
  {
    title: 'CSR Corporate Partners',
    line: 'Signed-in company accounts (PVUNL, CCL, Dayal Steels) on /corporate/funds to log CSR remittances sent, edit pending entries, and track Nodal approvals.',
  },
  {
    title: 'IT Admin & Public Window',
    line: 'IT Admin manages Gallery, Success Stories, News PDFs, Awards & logins; Citizens explore transparent /projects, /about Concept Note & /reports.',
  },
] as const;

export const FEATURES = [
  {
    title: 'CSR Partner Fund Console & Approvals',
    line: 'Partners log funds sent with UTR & bank proofs on /corporate/funds; Nodal Officer verifies & credits the District CSR Passbook on /dc/funds.',
    href: '/corporate/funds',
  },
  {
    title: 'DC Executive & Nodal Workbench',
    line: 'Excel-style slicer filters tracking 19 official works (₹9.37 Cr sanctioned), PSU vs Non-PSU Credits, Interest Pool (₹78.84 L) & CSV exports.',
    href: '/dc',
  },
  {
    title: 'Projects Directory & Cover Photos',
    line: 'Optional cover image upload on proposals & direct projects rendered cleanly across /projects cards, list rows, and /projects/[slug].',
    href: '/projects',
  },
  {
    title: 'Concept Note, Stakeholders & Official Data',
    line: 'All official Sheet1/Sheet2 works loaded cleanly alongside District Stakeholders, CSR Flow Models & DOCX/XLSX downloads on /about.',
    href: '/about',
  },
  {
    title: 'Gallery, Success Stories & News PDFs',
    line: 'Mobile-friendly CMS for Hero & Gallery slides (/admin/gallery), multi-photo Success Stories (/success-stories), Awards & inline PDF News (/news).',
    href: '/gallery',
  },
  {
    title: 'Mobile Dashboards & Optional 2FA',
    line: 'Responsive WorkspaceShell with sticky mobile header/drawer across all dashboards, interactive dark/light UI, and optional MFA (/mfa).',
    href: '/login',
  },
] as const;

export const HOW_TO: readonly {
  id: string;
  role: string;
  login: string;
  summary: string;
  steps: readonly string[];
}[] = [
  {
    id: 'corporate-guide',
    role: 'CSR Corporate Partner — Log Funds Sent, Upload Proofs & Track Approvals',
    login: 'Sign in at /login with pvunl@demo.ramgarh-csr.in, ccl@demo.ramgarh-csr.in, or dayal@demo.ramgarh-csr.in',
    summary: 'Declare CSR fund transfers sent to Ramgarh District, upload bank advice proofs, and track Nodal verification into the Passbook.',
    steps: [
      'Sign in at /login using any CSR partner account (for example pvunl@demo.ramgarh-csr.in). You land on /corporate/dashboard showing Approved Funds Sent, Pending Approvals, Open Interests & Active Partnerships.',
      'Open CSR Funds Sent (/corporate/funds) from the sidebar or dashboard CTA to view company-specific District CSR Passbook receipts already verified for your organization.',
      'Fill in Amount Sent (₹), Transfer Date, Financial Year, Payment Mode (RTGS/NEFT, IMPS, Cheque, DD, Direct Escrow), UTR/Cheque Reference, target Project or District General Pool, and optionally attach a PDF/image bank receipt.',
      'Click Submit for Nodal Approval — an in-app notification is sent immediately to the District CSR Nodal Officer. While Pending or Returned, you can Edit/Resubmit or Withdraw anytime.',
      'Once approved by the Nodal Officer, the submission locks cleanly as Approved & Credited, updates your company KPIs, and appears live inside the District CSR Passbook and /dc analytics.',
    ],
  },
  {
    id: 'dc-guide',
    role: 'DC Sir — Executive Dashboard & Fund Oversight',
    login: 'Sign in at /login with authority@demo.ramgarh-csr.in',
    summary: 'Bird’s-eye district oversight: remaining CSR balances, company contributions, charts, and sanctions.',
    steps: [
      'Sign in at /login using authority@demo.ramgarh-csr.in (2FA on /mfa is optional and skippable anytime). You land automatically on /dc.',
      'Use the Excel-style Slicer Bar at the top of /dc to filter by Financial Year, Block (Mandu, Patratu, Ramgarh, Chitarpur, Gola, Dulmi), Sector, Company, or Stage.',
      'Inspect Total Funds Received (₹6.50 Cr cumulative including PVUNL ₹2.00 Cr PSU, CCL ₹3.67 Cr PSU, Dayal Steels ₹4.42 L Non-PSU & Interest Pool ₹78.84 L), Sanctioned Outlay (₹9.37 Cr), Verified Spend (₹4.18 Cr), and Remaining Pool.',
      'Switch between Recharts company/block/sector visuals and CSV-exportable Company, Project, and Passbook sheets.',
      'Open /dc/funds for direct deposits, Partner Fund Approvals, sanctions & reconciliation; /dc/monitoring for pre/post-sanction status; and /dc/register for Master Register & Section 135 net-profit view.',
    ],
  },
  {
    id: 'nodal-guide',
    role: 'District CSR Nodal Officer — All-Powers Operations & Fund Approval',
    login: 'Sign in at /login with nodal@demo.ramgarh-csr.in',
    summary: 'Approve CSR partner fund remittances, create projects with cover photos, manage companies, sanctions & monitoring.',
    steps: [
      'Sign in at /login using nodal@demo.ramgarh-csr.in -> opens Nodal All-Powers Console at /admin/dashboard.',
      'Check the Action Queue or click Funds & Sanctions -> Partner Fund Approvals (/dc/funds?tab=submissions) whenever a CSR Partner logs a new fund transfer.',
      'Click Approve & Credit (optionally confirming final verified ₹ amount, date, UTR ref & approval note) to credit the District CSR Passbook atomically, or Return for Clarification to send it back to the partner with remarks.',
      'Create projects directly via + New Project (/admin/projects/new) with optional project cover photo upload, or edit cover images anytime from /admin/projects/[id].',
      'Create and manage CSR Corporate Partner or Officer logins under /admin/users, verify organizations under /admin/corporates, and review reports in /admin/reports.',
    ],
  },
  {
    id: 'it-admin-guide',
    role: 'IT Administrator — CMS, Gallery, Success Stories, News PDFs & Users',
    login: 'Sign in at /login with admin@demo.ramgarh-csr.in',
    summary: 'Manage public Gallery slides, Success Stories, News with PDF attachments, Awards, user logins, blocks & settings.',
    steps: [
      'Sign in at /login using admin@demo.ramgarh-csr.in to open the IT Administrator Hub at /admin/dashboard (fully responsive across desktop & mobile drawers).',
      'Use /admin/gallery to single- or batch-upload photo slides across 10 categories, curate Hero slides, reorder, replace photos, or publish cleanly.',
      'Curate multi-photo /success-stories entries via /admin/success-stories and toggle homepage Success Stories visibility directly.',
      'Publish circulars/announcements with photos and inline PDF attachments via /admin/news, and manage awards via /admin/awards.',
      'Provision or reset logins for District Officers and CSR Corporate Partners via /admin/users, maintain Blocks/Departments, and answer Contact enquiries via /admin/inbox.',
    ],
  },
  {
    id: 'public-guide',
    role: 'Public Window — Official CSR Register, Projects, Concept Note & Media',
    login: 'Open access on / — no account needed',
    summary: 'Transparent access to verified Ramgarh CSR works, partner contributions, success stories & reports.',
    steps: [
      'Visit / to inspect the Ramgarh hero slideshow, FY charts, colorful sector buttons, 6-block map, Success Stories, News & Gallery, and Tokrie Ramgarh showcase (tokrie.in).',
      'Open /projects to filter all 19 official works by Block, Sector, FY, Company, and Stage, displaying uploaded project cover photos cleanly.',
      'Open /about to inspect Stakeholders, CSR Flow Models, Core Portal Modules, and download PsuNonPSUWiseReport_filled.xlsx or District_CSR_Management_Portal_Concept_Note.docx.',
      'Explore /news/[id] inline PDF previews, /gallery carousels & lightbox, /awards, /impact, /partners, and /reports.',
    ],
  },
];

export const SCREENS = [
  {
    src: '/refdjksvbhdvhvdbbfdvsb/screens/home.png',
    caption: 'Public landing layout with district CSR KPIs, block map & navigation.',
  },
  {
    src: '/refdjksvbhdvhvdbbfdvsb/screens/projects-filters.png',
    caption: 'Multi-criteria public and operational project directory.',
  },
  {
    src: '/refdjksvbhdvhvdbbfdvsb/screens/map.png',
    caption: 'Block-wise GIS view covering all 6 blocks of Ramgarh district.',
  },
  {
    src: '/refdjksvbhdvhvdbbfdvsb/screens/admin-dashboard.png',
    caption: 'Executive & Nodal workbench with KPIs, filters & action queues.',
  },
  {
    src: '/refdjksvbhdvhvdbbfdvsb/screens/admin-analytics.png',
    caption: 'FY expenditure, company contribution & sector visualizations.',
  },
  {
    src: '/refdjksvbhdvhvdbbfdvsb/screens/admin-reports.png',
    caption: 'Structured reporting, utilization statements & CSV exports.',
  },
] as const;

export const DEMO_SCRIPT = [
  {
    time: '0:00',
    move: 'Public Overview & Official Data',
    say: 'Start on /: inspect live official Ramgarh CSR totals (19 works, ₹9.37 Cr sanctioned), interactive sector buttons, Success Stories, Gallery, and /about Concept Note + Excel/DOCX downloads.',
  },
  {
    time: '1:00',
    move: 'Projects & Cover Images',
    say: 'Open /projects and /projects/upgradation-157-model-awcs to show official CCL, PVUNL & Dayal Steels works with project cover photos, milestones, and budgets.',
  },
  {
    time: '2:00',
    move: 'CSR Partner Login & Fund Logging',
    say: 'Sign in at /login as pvunl@demo.ramgarh-csr.in -> /corporate/dashboard & /corporate/funds. Show PVUNL’s ₹2.00 Cr passbook credits and submit a new CSR fund remittance with UTR & bank receipt.',
  },
  {
    time: '3:00',
    move: 'Nodal Officer Approval & DC Analytics',
    say: 'Sign in as nodal@demo.ramgarh-csr.in (or authority@demo.ramgarh-csr.in) -> open /dc/funds?tab=submissions, click Approve & Credit, and watch the District Passbook Balance & /dc Recharts update immediately.',
  },
  {
    time: '4:15',
    move: 'IT Admin CMS & Mobile UX',
    say: 'Open /admin/gallery, /admin/success-stories, /admin/news, and /admin/users on desktop or mobile viewport to highlight batch photo slides, inline news PDFs, and mobile drawer navigation.',
  },
] as const;
