export const FILES = {
  conceptNote: '/pitch/ramgarh-csr-connect-concept-note.pdf',
  deck: '/pitch/ramgarh-csr-connect-pitch.pptx',
  pitchVideo: '/pitch/ramgarh_csr_connect_pitch.mp4',
  pitchCaptions: '/pitch/ramgarh_csr_connect_pitch.vtt',
  howToVideo: '/pitch/ramgarh_csr_connect_how_to_use.mp4',
  explainerVideo: '/pitch/ramgarh_csr_connect_explainer.mp4',
  blueprint: '/pitch/ramgarh-csr-connect-blueprint.pdf',
} as const;

export const SHARED_ACCOUNT_PASSWORD = process.env.SEED_DEMO_PASSWORD ?? 'Ramgarh@Demo2026';

export interface PortalAccount {
  id: string;
  roleTitle: string;
  roleCode: string;
  email: string;
  workspaceRoute: string;
  workspaceLabel: string;
  tone: 'accent' | 'success' | 'info' | 'neutral';
  summary: string;
  capabilities: readonly string[];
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
      'Simple executive dashboard with Excel-style slicer filters, Recharts visualizations, remaining CSR fund balance, company contributions, and sanction oversight.',
    capabilities: [
      'Filter live CSR numbers across Financial Year, Block, Sector, Company, and Project Status',
      'Inspect Total CSR Received, Committed/Sanctioned, Utilized Spend, Interest Earned, and Remaining Fund Balance',
      'View interactive Recharts bar, trend, and sector charts plus CSV-exportable company and block sheets',
      'Review Pre-Sanction, Post-Sanction Monitoring (/dc/monitoring), Fund Passbook (/dc/funds), and Master Register (/dc/register)',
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
      'Primary operational authority holding all system permissions: create and manage projects directly, record company funds, advance approvals, and oversee monitoring.',
    capabilities: [
      'Operates the same Excel-style filterable Recharts fund & remaining balance workbench directly on /admin/dashboard',
      'Create new CSR projects directly (/admin/projects/new) and advance proposals from Draft through DC Sanction and Completion',
      'Manage District Fund Receipts (/admin/financials), CSR Companies (/admin/corporates), Implementing Agencies (/admin/implementing-agencies), and Monitoring (/admin/monitoring)',
      'Full cross-portal authority covering Gallery, Awards, News, Reports, User Management, Blocks, Departments, Inbox, and Settings',
    ],
  },
  {
    id: 'it-admin',
    roleTitle: 'IT Administrator',
    roleCode: 'SYSTEM_ADMIN',
    email: 'admin@demo.ramgarh-csr.in',
    workspaceRoute: '/admin/dashboard',
    workspaceLabel: 'IT Admin CMS & System Hub (/admin/dashboard)',
    tone: 'info',
    summary:
      'Manages website content (multi-slide Gallery, Awards, News), active user logins and passwords, master blocks/departments, inbox messages, and system settings.',
    capabilities: [
      'Batch-upload, caption, reorder, replace photos, and manage 10 categories in Gallery Manager (/admin/gallery)',
      'Publish District CSR Awards (/admin/awards) and News & Updates (/admin/news)',
      'Manage active portal accounts (/admin/users), 6 Ramgarh Blocks (/admin/blocks), Departments (/admin/departments), and Citizen Inbox (/admin/inbox)',
      'Inspect system Audit Logs (/admin/audit-logs) and Portal Settings (/admin/settings) while public Tokrie showcase remains protected',
    ],
  },
  {
    id: 'public',
    roleTitle: 'Public Visitor & CSR Partner',
    roleCode: 'PUBLIC',
    email: 'Open access — no login required',
    workspaceRoute: '/',
    workspaceLabel: 'Public Ramgarh CSR Portal (/)',
    tone: 'neutral',
    summary:
      'Public district interface modeled on national CSR portal conventions for Ramgarh: hero slideshow, FY charts, 6-block map, partner marquee, gallery, and Tokrie crafts showcase.',
    capabilities: [
      'Explore FY-wise CSR Summary KPIs, Recharts charts, and interactive 6-block Ramgarh map on /',
      'Filter verified works on /projects across Block, Sector, Financial Year, Status, and Implementing Partner',
      'View multi-slide photo carousels on /gallery, awards on /awards, news on /news, and downloadable data on /reports',
      'Submit partnership enquiries via /contact and browse verified Ramgarh artisan products linked to tokrie.in',
    ],
  },
] as const;

export const LEGACY_HIDDEN_ROLES = [
  {code: 'DEPARTMENT_SUBMITTER', label: 'Department Submitter', status: 'Consolidated into Nodal Officer & deactivated in DB'},
  {code: 'DEPARTMENT_REVIEWER', label: 'Department Reviewer', status: 'Consolidated into Nodal Officer & deactivated in DB'},
  {code: 'CORPORATE_USER', label: 'Corporate CSR Partner', status: 'Self-registration closed (/register -> /login); managed via Nodal/Contact'},
  {code: 'IMPLEMENTING_AGENCY_USER', label: 'Implementing Agency (NGO)', status: 'Consolidated under Nodal monitoring & deactivated in DB'},
  {code: 'AUDITOR_READ_ONLY', label: 'Internal Auditor', status: 'Account deactivated in DB; DC & Nodal hold direct register access'},
] as const;

export const WHO = [
  {
    title: 'DC Sir (Competent Authority)',
    line: 'Single executive view at /dc for remaining CSR balance, company receipts, Recharts analytics, Excel slicer filters, and sanction decisions.',
  },
  {
    title: 'District CSR Nodal Officer',
    line: 'Holds all system permissions to create projects, manage funds, coordinate companies & NGOs, verify milestones, and run daily district operations.',
  },
  {
    title: 'IT Administrator',
    line: 'Maintains multi-slide Gallery photos, Awards, News, user logins, master Ramgarh blocks/departments, inbox, and system settings.',
  },
  {
    title: 'Citizens & CSR Partners',
    line: 'Inspect verified CSR expenditure across Ramgarh’s 6 blocks, explore project maps and reports, and submit CSR interest via /contact.',
  },
] as const;

export const FEATURES = [
  {
    title: 'District Home & FY Charts',
    line: 'Full-width Ramgarh hero slideshow, FY-wise Recharts graphs, CSR company marquee, and interactive 6-block map.',
    href: '/',
  },
  {
    title: 'DC Executive & Nodal Workbench',
    line: 'Excel-style slicer filters showing Remaining CSR Funds vs. Company Contributions, Utilization %, and downloadable CSV sheets.',
    href: '/dc',
  },
  {
    title: 'Nodal All-Powers & Direct Projects',
    line: 'Streamlined Nodal workflow with full RBAC permissions plus one-click project creation at /admin/projects/new.',
    href: '/admin/projects/new',
  },
  {
    title: 'Multi-Slide Gallery & IT Admin CMS',
    line: 'Interactive multi-photo slideshows, category chips, lightbox zoom, and batch upload/reorder/replace controls for IT Admin.',
    href: '/gallery',
  },
  {
    title: 'Awards, News & Reports',
    line: 'Published district recognitions (/awards), press updates (/news), and structured CSV/printable summaries (/reports).',
    href: '/awards',
  },
  {
    title: 'Ramgarh Tokrie Showcase',
    line: 'Locked bottom showcase featuring local Ramgarh SHG artisan products linking directly to tokrie.in.',
    href: '/#tokrie-ramgarh',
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
    id: 'dc-guide',
    role: 'DC Sir — Executive Dashboard & Fund Oversight',
    login: 'Sign in at /login with authority@demo.ramgarh-csr.in',
    summary: 'Bird’s-eye district oversight: remaining CSR balances, company contributions, charts, and sanctions.',
    steps: [
      'Sign in at /login using authority@demo.ramgarh-csr.in (optional 2FA can be enabled or skipped anytime). You land automatically on /dc.',
      'Use the Excel-style Slicer Bar at the top of /dc to filter by Financial Year, Block (Mandu, Patratu, Ramgarh, Chitarpur, Gola, Dulmi), Sector, Company, or Status.',
      'Review the KPI strip for Total CSR Given by Companies, Committed/Sanctioned, Utilized Spend, Interest Earned, and Remaining District Balance.',
      'Switch between the interactive Recharts visualizations (Company Contributions, Block-wise Spend, Sector Mix, FY Utilization Trend) and export any view to CSV.',
      'Open /dc/funds for passbook receipts, /dc/monitoring for pre/post-sanction alerts, /dc/register for the Master Project & Industry Register, and /dc/legacy for past FY records.',
    ],
  },
  {
    id: 'nodal-guide',
    role: 'District CSR Nodal Officer — All-Powers Operations Panel',
    login: 'Sign in at /login with nodal@demo.ramgarh-csr.in',
    summary: 'Complete operational authority across projects, funds, CSR companies, monitoring, and portal administration.',
    steps: [
      'Sign in at /login using nodal@demo.ramgarh-csr.in (with optional /mfa 2FA if enabled). You land on the Nodal All-Powers Console at /admin/dashboard.',
      'Use the built-in Excel-style Recharts Fund & Balance Workbench right on /admin/dashboard or jump straight to + New Project (/admin/projects/new).',
      'Create, review, verify, shortlist, and submit projects for DC Sanction in /admin/projects, or manage corporate/agency profiles under /admin/corporates and /admin/implementing-agencies.',
      'Record new CSR company fund receipts, utilization transfers, and accrued interest in /admin/financials so Remaining Balance stays live across /dc and /admin/dashboard.',
      'Review physical progress milestones and field inspection proofs in /admin/monitoring, generate reports in /admin/reports, or access any CMS/admin section directly.',
    ],
  },
  {
    id: 'it-admin-guide',
    role: 'IT Administrator — Website Content, Gallery & User Management',
    login: 'Sign in at /login with admin@demo.ramgarh-csr.in',
    summary: 'Manage public Gallery slides, Awards, News, active user logins, Blocks, Departments, and Settings.',
    steps: [
      'Sign in at /login using admin@demo.ramgarh-csr.in to open the dedicated IT Administrator CMS & System Hub at /admin/dashboard.',
      'Open /admin/gallery to upload single or multiple photos in batch, assign them to 10 categories (Hero Banner, Education, Health, Skill, Solar, etc.), replace images, reorder slides, or remove entries.',
      'Publish district announcements in /admin/news and CSR recognition entries in /admin/awards; changes appear immediately on /news, /awards, and /.',
      'Manage user credentials and active status in /admin/users, maintain Ramgarh Blocks (/admin/blocks) and Line Departments (/admin/departments), and answer /contact enquiries in /admin/inbox.',
      'Review /admin/audit-logs and /admin/settings. The Tokrie Ramgarh showcase linking to tokrie.in is intentionally locked so brand assets cannot be altered accidentally.',
    ],
  },
  {
    id: 'public-guide',
    role: 'Public Portal & Signing In (/login)',
    login: 'No account needed for public pages — officers sign in manually at /login',
    summary: 'Browse transparent Ramgarh CSR data, interactive filters, photo slideshows, and partner links.',
    steps: [
      'Visit / to inspect the full-width Ramgarh hero slideshow, FY-wise CSR Summary & charts, interactive 6-block map, partner logo marquee, and Tokrie Ramgarh showcase.',
      'Use /projects to filter district works by Block, Sector, Financial Year, CSR Company, and Status, then open any project slug for full budget, milestone, and photo details.',
      'Visit /gallery for multi-slide carousels and full-screen lightbox photo viewing, /awards for district recognitions, and /reports for downloadable summaries.',
      'Self-registration (/register) is intentionally closed and redirects to /login so only vetted district officers access workspaces.',
    ],
  },
];

export const SCREENS = [
  {
    src: '/pitch/screens/home.png',
    caption: 'Public landing layout with district CSR KPIs, block map & navigation.',
  },
  {
    src: '/pitch/screens/projects-filters.png',
    caption: 'Multi-criteria public and operational project directory.',
  },
  {
    src: '/pitch/screens/map.png',
    caption: 'Block-wise GIS view covering all 6 blocks of Ramgarh district.',
  },
  {
    src: '/pitch/screens/admin-dashboard.png',
    caption: 'Executive & Nodal workbench with KPIs, filters & action queues.',
  },
  {
    src: '/pitch/screens/admin-analytics.png',
    caption: 'FY expenditure, company contribution & sector visualizations.',
  },
  {
    src: '/pitch/screens/admin-reports.png',
    caption: 'Structured reporting, utilization statements & CSV exports.',
  },
] as const;

export const DEMO_SCRIPT = [
  {
    time: '0:00',
    move: 'Public Overview',
    say: 'Start on /: show the Ramgarh hero slideshow, FY-wise CSR Expenditure charts, 6-block map, CSR Partner Marquee, and bottom Tokrie Ramgarh showcase (tokrie.in).',
  },
  {
    time: '1:00',
    move: 'Projects & Gallery',
    say: 'Filter live projects on /projects by Block, Sector, FY & Company, then preview the interactive multi-slide carousel and lightbox on /gallery.',
  },
  {
    time: '2:00',
    move: 'DC Sir Executive View',
    say: 'Sign in at /login as authority@demo.ramgarh-csr.in -> lands on /dc. Slice Remaining CSR Balance vs. Company Contributions using Excel-style filters and Recharts visuals.',
  },
  {
    time: '3:15',
    move: 'Nodal Officer All-Powers',
    say: 'Sign in as nodal@demo.ramgarh-csr.in -> /admin/dashboard. Demonstrate direct + New Project (/admin/projects/new), fund ledger updates, monitoring & sanction workflow.',
  },
  {
    time: '4:15',
    move: 'IT Admin CMS',
    say: 'Open /admin/gallery as admin@demo.ramgarh-csr.in -> show multi-slide upload/reorder/replace, plus /admin/awards, /admin/news & /admin/users.',
  },
] as const;
