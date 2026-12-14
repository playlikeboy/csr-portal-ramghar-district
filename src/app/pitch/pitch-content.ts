/**
 * Content for the hidden /pitch page (presenter kit for the meeting with the Deputy Commissioner).
 * Plain data. Keep it in step with docs/11-concept-note-for-dc.md and the PDF / PPTX in public/pitch/.
 */

export const DEMO_PASSWORD = 'Ramgarh@Demo2026';
export const LIVE_DEMO_URL = 'https://ramgarh-csr-connect.campusloop.workers.dev';

export const FILES = {
  conceptNote: '/pitch/ramgarh-csr-connect-concept-note.pdf',
  deck: '/pitch/ramgarh-csr-connect-pitch.pptx',
  pitchVideo: '/pitch/ramgarh_csr_connect_pitch.mp4',
  pitchCaptions: '/pitch/ramgarh_csr_connect_pitch.vtt',
  howToVideo: '/pitch/ramgarh_csr_connect_how_to_use.mp4',
  explainerVideo: '/pitch/ramgarh-csr-connect-explainer.mp4',
  blueprint: '/pitch/ramgarh-csr-connect-blueprint.pdf',
};

export const PROBLEMS = [
  {title: 'District projects lack funds', body: 'Real needs in schools, health centres and water schemes wait in files for a funder.'},
  {title: 'CSR money is scattered', body: 'Each company picks projects in its own way. The district often learns about them late, or not at all.'},
  {title: 'Hard to track', body: 'Progress, spending and results sit in letters, Excel sheets and WhatsApp messages.'},
  {title: 'No single public record', body: 'Citizens cannot see which CSR projects exist in their block, who pays, and whether the work is done.'},
];

export const SOLUTION_STEPS = [
  'Departments put their verified needs in one project bank.',
  'Companies find projects that match their CSR goals and express interest.',
  'The district reviews, approves and publishes projects. Every decision is recorded.',
  'NGOs and agencies report progress, money spent and results, with photos and documents.',
  'The district — and the public — see everything in one place.',
];

export const FEATURES = [
  {title: 'Project bank', body: 'One list of all district needs, with cost, place, people helped and documents.'},
  {title: 'Matching with companies', body: 'Companies filter by sector, block and budget, save projects and express interest.'},
  {title: 'Approval workflow (16 stages)', body: 'From Draft, Submitted and Under review to Published, Partnership formalized, Implementation, Completed and Closed. Each step records who acted, when and why.'},
  {title: 'Monitoring', body: 'Milestones, money (committed, released, spent, verified) and impact numbers for each project.'},
  {title: 'Deep filters and analytics', body: 'Drill from district to block, panchayat and single project. Click any number to see the records behind it.'},
  {title: 'District map', body: 'All projects on a map of the six blocks. Sensitive sites are shown only at block level.'},
  {title: 'Reports', body: 'Ready reports in PDF, Excel and CSV for review meetings.'},
  {title: 'Role-based access (9 roles)', body: 'Each person sees only what their role allows. Companies see only their own records.'},
  {title: 'Audit log', body: 'Every action is saved with name, time and before/after values.'},
  {title: 'Hindi and English', body: 'A Hindi / English switch is built in. Every screen is fully translated and checked during the build.'},
];

export const MONEY = [
  {label: 'Committed', body: 'Promised by the company in the agreement'},
  {label: 'Released', body: 'Paid out by the company, as reported'},
  {label: 'Spent', body: 'Reported by the implementing agency'},
  {label: 'Verified', body: 'Checked by the district against evidence'},
];

export const WHY = [
  {title: 'Transparency', body: 'One public record of CSR work in Ramgarh.'},
  {title: 'Faster funding', body: 'Ready, verified projects are easy for companies to pick.'},
  {title: 'Less paperwork', body: 'Forms, approvals and reports are online.'},
  {title: 'Accountability', body: 'Every step and every reported rupee is on record.'},
  {title: 'Citizen trust', body: 'People can see what is being done in their area.'},
];

export const HOW_STEPS = [
  'Meet the CSR nodal officer and 2–3 pilot departments. Learn the current process.',
  'Collect the real project list and the current CSR partners.',
  "Set the portal to the district's own approval steps, forms and names.",
  'Add Hindi screens and district branding (only with permission).',
  'Set it up on the district server or cloud. Run security tests.',
  'Train officers, departments, companies and NGOs.',
  'Launch the pilot. Fix issues. Then open it to all departments.',
];

export const WHO = [
  {who: 'Deputy Commissioner', role: 'Sponsor. Gives direction and approves the pilot.'},
  {who: 'District CSR nodal officer', role: 'Owns the portal day to day. Reviews, recommends and publishes projects.'},
  {who: 'Line departments', role: 'Submit project needs and verify them.'},
  {who: 'Companies (CSR teams)', role: 'Find projects, express interest and fund them under their own CSR rules.'},
  {who: 'NGOs / implementing agencies', role: 'Do the work and report progress, spending and results.'},
  {who: 'Competent authority', role: 'Approves projects for listing, with a formal order number.'},
  {who: 'Auditor', role: 'Checks records and the audit log (read-only).'},
  {who: 'Shaswat Raj', role: 'Builds, sets up, trains and maintains the portal.'},
];

export const BUILDER_ROLE = [
  {title: 'Understand', body: "Learn the district's process with the nodal officer and departments."},
  {title: 'Customise', body: 'Forms, approval steps, reports and Hindi screens.'},
  {title: 'Load real data', body: 'The current project list and partners.'},
  {title: 'Set up', body: 'On the district server or cloud, with backups and security checks.'},
  {title: 'Train', body: 'Officers, departments, companies and NGOs. Write simple user manuals.'},
  {title: 'Support and maintain', body: 'Fixes, updates and small changes after launch.'},
  {title: 'Hand over', body: 'All code, data and documents to the district.'},
];

export const TIMELINE = [
  {weeks: 'Week 1–2', work: 'Requirements and real data collection'},
  {weeks: 'Week 3–4', work: 'Customisation, Hindi screens and district branding'},
  {weeks: 'Week 5–6', work: 'Testing with departments and training'},
  {weeks: 'Week 7–8', work: 'Launch and handover'},
];

export const COSTS = [
  {
    item: 'One-time build and launch',
    amount: '₹3,50,000',
    detail:
      "Customisation to the district's process, loading real project data, Hindi, setup on district server or cloud, security testing, training for officers and departments, user manuals, 3 months free support after launch.",
  },
  {
    item: 'Yearly maintenance',
    amount: '₹1,20,000 per year (₹10,000 per month)',
    detail: 'Bug fixes, security updates, backup checks, small changes (up to 8 hours a month), help desk for officers.',
  },
  {item: 'Hosting at actual cost', amount: '₹0 on district/NIC server', detail: '₹0 if on the district/NIC server; about ₹1,500–₹4,000 per month on cloud.'},
  {item: 'New features outside scope', amount: '₹6,000 per working day', detail: 'Quoted in advance.'},
  {item: 'Suggested payment', amount: '40% · 40% · 20%', detail: '40% on work order, 40% at go-live, 20% after 30 days of stable use.'},
];

export const ASKS = [
  'Approval for a pilot with 2–3 departments.',
  'Nominate a CSR nodal officer to work with us.',
  'Share the current project list and the list of CSR partners.',
  'Advise on hosting — district/NIC server or cloud.',
];

export type DemoLogin = {
  id: string;
  role: string;
  emails: string[];
  can: string;
};

/** Verified against scripts/seed.ts and by signing in on the dev server. */
export const DEMO_LOGINS: DemoLogin[] = [
  {id: 'dc', role: 'DC Sir (Deputy Commissioner / Competent Authority)', emails: ['authority@demo.ramgarh-csr.in'], can: 'DC Executive Overview (/dc), Total Fund Remaining, Direct Receipts, Monthly Interest, Administrative Sanctions, Monitoring & Industry Register.'},
  {id: 'nodal', role: 'CSR nodal officer', emails: ['nodal@demo.ramgarh-csr.in'], can: 'Command centre, District Fund Ledger, review queue, recommend and publish projects, partners, monitoring, reports.'},
  {id: 'admin', role: 'Super admin (system administrator)', emails: ['admin@demo.ramgarh-csr.in'], can: 'Manage users, departments, blocks, settings and the contact inbox. Cannot approve projects.'},
  {id: 'auditor', role: 'Auditor (read-only)', emails: ['auditor@demo.ramgarh-csr.in'], can: 'Read every record and the audit trail. Export reports. Cannot change anything.'},
  {id: 'submitter', role: 'Department submitter', emails: ['education@demo.ramgarh-csr.in', 'health@demo.ramgarh-csr.in', 'water@demo.ramgarh-csr.in'], can: 'Create and submit project proposals with documents. Respond when changes are asked.'},
  {id: 'reviewer', role: 'Department reviewer', emails: ['education.review@demo.ramgarh-csr.in', 'health.review@demo.ramgarh-csr.in', 'water.review@demo.ramgarh-csr.in'], can: 'Check proposals from their department. Verify and recommend, or return for changes.'},
  {id: 'corporate', role: 'Corporate CSR partner', emails: ['csr@damodar.demo', 'csr@koyla.demo', 'csr@cpgc.demo'], can: 'Find and save projects, express interest, follow partnerships, progress and money.'},
  {id: 'agency', role: 'Implementing agency (NGO)', emails: ['programs@sahyog.demo', 'ops@prerna.demo'], can: 'Report progress with photos, impact numbers and money spent for assigned projects.'},
  {id: 'public', role: 'Public visitor', emails: [], can: 'No login needed. See published projects, the map, impact and public reports.'},
];

export interface RoleHowTo {
  id: string;
  title: string;
  login: string;
  steps: string[];
}

/** Simple-English version of docs/user-guide/* and the in-portal guide (src/components/guide/guide-content.ts). */
export const HOW_TO: RoleHowTo[] = [
  {
    id: 'public',
    title: 'Public visitor',
    login: 'No login',
    steps: [
      'Open the home page. See what the portal is, the six blocks and the headline figures.',
      'Click Projects. Filter by sector, block, budget, readiness or stage, or search by name.',
      'Open a project. Read the need, the plan, the cost, the stage, the milestones and public documents.',
      'Click Map to see where projects are. Sensitive sites show only at block level.',
      'Click Impact and Reports to see results and download public summaries.',
      'Companies and NGOs can click Become a CSR partner to register.',
    ],
  },
  {
    id: 'submitter',
    title: 'Department submitter',
    login: 'education@demo.ramgarh-csr.in',
    steps: [
      'Sign in. You land on your department workspace.',
      'Click New proposal. Fill in the title, sector, the need, the plan, location, people helped, cost and readiness.',
      'Tick Sensitive location for schools and health centres, so the exact spot is never public.',
      'Attach the DPR and estimate. Mark each file Public, Internal or Restricted.',
      'Click Submit for review. Your department reviewer and the nodal officer are told.',
      'If changes are asked, edit the proposal and click Resubmit with changes.',
      'Follow the stage on Our projects.',
    ],
  },
  {
    id: 'reviewer',
    title: 'Department reviewer',
    login: 'education.review@demo.ramgarh-csr.in',
    steps: [
      'Sign in and open Reviews. You see proposals from your department.',
      'Open one and click Start department review.',
      'Check the need, the site, the cost and the documents.',
      'Click Verify and recommend with remarks, or Return for changes with a clear reason.',
      'Add internal comments that only officials can see.',
    ],
  },
  {
    id: 'nodal',
    title: 'CSR nodal officer',
    login: 'nodal@demo.ramgarh-csr.in',
    steps: [
      'Sign in. The Command centre shows all projects by stage, delays and money.',
      'Click any number or chart to open the projects behind it.',
      'Open the Review queue. Read the department remarks and documents.',
      'Click Recommend to competent authority, or Return for changes.',
      'After the authority approves, open the project and click Publish to project directory.',
      'Under Partners, verify companies and NGOs, follow up on interests and record partnerships.',
      'Under Monitoring, add milestones, accept or return progress updates and verify money spent.',
      'Open Reports to download PDF, Excel or CSV for meetings.',
    ],
  },
  {
    id: 'authority',
    title: 'DC Sir (Deputy Commissioner / Competent Authority)',
    login: 'authority@demo.ramgarh-csr.in',
    steps: [
      'Sign in via 1-click DC login. You land directly on the DC Executive Overview (/dc) with a 5-tab view.',
      'See Total Fund Remaining (Available for New Sanctions), Cumulative Receipts, Bank Interest Added, and Sanctions.',
      'Add Direct Corporate CSR Deposits or End-of-Month Bank Interest under Funds & Sanctions.',
      'Inspect Pre-Sanction Pendency & Post-Sanction Physical/Financial progress + site photos under Monitoring.',
      'Filter the Master Register or update Companies Act §135 net-profit obligations in Industry Overview.',
      'Onboard past 2–3 years CSR records and supporting documents under Past Years & Docs.',
    ],
  },
  {
    id: 'corporate',
    title: 'Corporate CSR partner',
    login: 'csr@damodar.demo',
    steps: [
      'Sign in. Your dashboard shows saved projects, interests and partnerships.',
      'Click Discover projects. Filter by sector, block, budget and readiness.',
      'Open a project and click Save to bookmark it.',
      'Click Express interest. Say what you want to support and an indicative amount.',
      'Track the follow-up under Our interests. Interest is not a commitment.',
      'After a partnership is recorded, follow milestones, money and impact under Monitoring.',
    ],
  },
  {
    id: 'agency',
    title: 'Implementing agency (NGO)',
    login: 'programs@sahyog.demo',
    steps: [
      'Sign in. Assigned projects shows the projects you implement.',
      'Click Progress reporting, then New update. Pick the project and milestone.',
      'Write what was done, the physical progress and the percent complete.',
      'Attach photos and certificates as evidence. Submit.',
      'Enter impact numbers against the agreed indicators.',
      'Enter money received and money spent in Financial reports. The district verifies it.',
    ],
  },
  {
    id: 'auditor',
    title: 'Auditor (read-only)',
    login: 'auditor@demo.ramgarh-csr.in',
    steps: [
      'Sign in and open the Audit trail.',
      'Filter by person, role, action, record or date. See before and after values.',
      'Open any project to see its full stage history: who, when, why and the reference.',
      'Compare money reported and money verified under Financials.',
      'Export any report as PDF, Excel or CSV for your working papers.',
    ],
  },
  {
    id: 'admin',
    title: 'Super admin (system administrator)',
    login: 'admin@demo.ramgarh-csr.in',
    steps: [
      'Sign in and open Users. Add a user with name, email, role and department or organisation.',
      'Deactivate users who leave. It works at once.',
      'Keep departments, blocks, panchayats and villages up to date.',
      'Read the contact inbox and pass messages to the right officer.',
      'Change settings such as the demo banner and the public disclaimer.',
      'The admin cannot approve or publish projects. That is by design.',
    ],
  },
];

export interface DemoBeat {
  time: string;
  title: string;
  say: string;
  do: string;
}

export const DEMO_SCRIPT: DemoBeat[] = [
  {
    time: '0:00',
    title: 'Open the public home page',
    do: 'Open the live demo home page. Point to the six blocks and the headline figures.',
    say: 'Sir, this is what any citizen sees. Every CSR project in the district, in one place. All data here is sample data.',
  },
  {
    time: '0:45',
    title: 'Filter the project bank',
    do: 'Click Projects. Pick Sector: Education, then a block. Show the count and total cost change.',
    say: 'A company can find a project that fits its CSR goals in seconds.',
  },
  {
    time: '1:30',
    title: 'Show the map',
    do: 'Click Map. Click one marker.',
    say: 'You can see where the work is. Schools and health centres show only at block level, for safety.',
  },
  {
    time: '2:00',
    title: 'Sign in as the nodal officer',
    do: `Sign in as nodal@demo.ramgarh-csr.in (password ${DEMO_PASSWORD}). Show the Command centre.`,
    say: 'This is the district view. Stages, delays, and money committed, released, spent and verified.',
  },
  {
    time: '3:00',
    title: 'Drill into analytics',
    do: 'Click Analytics. Click a block bar to drill down to panchayat and project.',
    say: 'Every number opens the records behind it. Nothing is hidden.',
  },
  {
    time: '3:45',
    title: 'Download a report',
    do: 'Click Reports. Download the block-wise report as PDF.',
    say: 'This is ready for your next review meeting. PDF, Excel or CSV.',
  },
  {
    time: '4:15',
    title: 'Close with the ask',
    do: 'Show the cost and the ask on this page or the last slide.',
    say: 'We can go live in 6 to 8 weeks. We ask for a pilot with 2–3 departments and a nodal officer.',
  },
];


/** Outcome section: what the district gains. */
export const OUTCOME_LEAD = "Picture the next CSR review: one screen shows every project and every rupee. Answers in seconds, not weeks.";
export const OUTCOMES: {title: string; body: string}[] = [
  {title: 'Every CSR rupee in view', body: 'Committed, released, spent and verified, on one record.'},
  {title: 'Projects funded faster', body: 'Companies pick from a ready, checked list instead of waiting for files.'},
  {title: 'No project slips quietly', body: 'Delays are flagged before they become complaints.'},
  {title: 'Meetings run on facts', body: 'Reports for the state, MCA or the public in one click.'},
  {title: 'Citizens see the work in their own block', body: 'Trust earned in plain view.'},
  {title: 'A model for other districts', body: 'Ramgarh leads, others follow.'},
];
export const OUTCOME_CLOSE = "Low risk, quick start: the portal is already built and running. A small pilot proves it, and the district owns all code and data. Without one record, CSR money keeps going where it is easiest, not where it is needed most.";
