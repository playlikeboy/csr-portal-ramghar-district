/**
 * English dictionary — the source of truth for every translated string.
 * `hi.ts` must have exactly the same shape (TypeScript enforces it via `Dict`).
 *
 * Writing style: plain English, short sentences, everyday words (about Class 8 reading level).
 * Values are plain strings only (no functions or JSX) so a dictionary can cross the server/client boundary.
 * Use `{name}` placeholders and fill them with `fmt()` from './config'.
 * Inline links are split into `before` / `link` / `after` parts.
 */
import {enExplore, enTax} from './explore.en';
import {enSeo, enPwa} from './seo.en';

export const en = {
  /** Shared taxonomy labels (sectors, stages, funding, filters). */
  tax: enTax,
  /** Home, projects, project detail, map and impact pages. */
  explore: enExplore,

  /** Search titles/descriptions and quotable answers (seo.*.ts). */
  seo: enSeo,
  /** Install-app button text. */
  pwa: enPwa,

  meta: {
    siteTitle: 'Ramgarh CSR Connect — District CSR Partnership & Impact Portal',
    siteDescription:
      'A proposed district website for Ramgarh, Jharkhand. It links checked local needs with company CSR support, and tracks work and results.',
  },

  lang: {
    groupLabel: 'Language',
    en: 'English',
    hi: 'हिन्दी',
    /** Shown in the workspace menu: always written in the *other* language so people can find it. */
    switchToOther: 'हिन्दी में देखें',
  },

  common: {
    home: 'Home',
    brand: 'Ramgarh CSR Connect',
    updatedNote: 'Last updated {date}. This is a draft for the proposed portal. The district administration must review it before it is used.',
    updatedDate: 'December 2026',
    illustrativeDemoData: 'illustrative demo data',
  },

  header: {
    mainNavLabel: 'Main navigation',
    subheading: 'District CSR Partnership Portal',
    nav: {
      projects: 'Projects',
      map: 'Map',
      impact: 'Impact',
      partners: 'Partners',
      reports: 'Reports',
      about: 'About',
    },
    howToUse: 'How to use this portal',
    myWorkspace: 'My workspace',
    signIn: 'Sign in',
    becomePartner: 'Become a CSR partner',
  },

  footer: {
    tagline: 'One District. One Platform. Working Together. Results You Can Measure.',
    taglineOther: 'एक ज़िला · एक मंच · साझा विकास · मापने योग्य प्रभाव',
    explore: {
      title: 'Explore',
      projects: 'Project list',
      map: 'District map',
      impact: 'Impact dashboard',
      partners: 'Verified partners',
      reports: 'Reports & downloads',
    },
    initiative: {
      title: 'About the project',
      about: 'About the portal',
      concept: 'Concept note & data flow',
      national: 'CSR in India',
      guide: 'Portal guide',
      contact: 'Contact the CSR Cell',
    },
    policies: {
      title: 'Policies',
      privacy: 'Privacy policy',
      terms: 'Terms of use',
      accessibility: 'Accessibility',
      disclaimer: 'Disclaimer',
    },
    official: {
      title: 'Official websites',
      csrPortal: 'National CSR Portal (MCA)',
      mca: 'Ministry of Corporate Affairs',
      district: 'Ramgarh district website',
      jharkhand: 'Government of Jharkhand',
    },
    defaultDisclaimer:
      'Ramgarh CSR Connect is a proposed platform. It is being discussed with the Office of the Deputy Commissioner, Ramgarh. It is not an official Government of Jharkhand system. It does not mean any endorsement, approval or promise of funds.',
    devNote:
      'Development demo. The data on this site is for demonstration only and is not an official district record.',
    legal:
      'This portal only helps people find projects and work together. It does not receive, hold or pay out CSR money. It cannot make any company spend CSR funds. Each company is responsible for its own CSR rules, board approvals and legal duties under the Companies Act, 2013. CSR and DMFT records are kept separate.',
  },

  demoStrip: {
    ariaLabel: 'Demonstration notice',
    title: 'Demo version',
    full: 'Figures marked “Illustrative Demo Data” are not checked district records. This is a proposed platform, not an official Government of Jharkhand system.',
    short: 'Sample data, not checked records. Not an official government system.',
  },

  workspace: {
    accountSection: 'Account',
    notifications: 'Notifications',
    guide: 'Guide & help',
    publicPortal: 'Public portal',
    signOut: 'Sign out',
    departmentLabel: '{name} department',
    /** Workspace names shown under the brand. Keyed by the English label used in code. */
    labels: {
      'District CSR Cell': 'District CSR Cell',
      'DC Executive Office': 'DC Executive Office',
      'Department workspace': 'Department workspace',
      'Company workspace': 'Company workspace',
      'Agency workspace': 'Agency workspace',
      'District administration': 'District administration',
    },
    /** Navigation section titles from src/lib/nav.ts, keyed by their English text. */
    sections: {
      Overview: 'Overview',
      'Executive View': 'Executive View',
      Others: 'Others',
      'Project bank': 'Project bank',
      Partners: 'Partners',
      Monitoring: 'Monitoring',
      Administration: 'Administration',
      Department: 'Department',
      'Company workspace': 'Company workspace',
      'Agency workspace': 'Agency workspace',
    },
    /** Navigation item labels from src/lib/nav.ts, keyed by their English text. */
    items: {
      Overview: 'Overview',
      'Funds & Sanctions': 'Funds & Sanctions',
      'Master Register': 'Master Register',
      'Past Years & Docs': 'Past Years & Docs',
      'Full District Cell': 'Full District Cell',
      'Command centre': 'Command centre',
      'DC Executive View': 'DC Executive View',
      'District Fund Ledger': 'District Fund Ledger',
      'District map': 'District map',
      Analytics: 'Analytics',
      'All projects': 'All projects',
      'Review queue': 'Review queue',
      Corporates: 'Companies',
      'Implementing agencies': 'Implementing agencies',
      'Partner interests': 'Partner interests',
      Partnerships: 'Partnerships',
      'Progress & milestones': 'Progress & milestones',
      Financials: 'Financials',
      Impact: 'Impact',
      Reports: 'Reports',
      Users: 'Users',
      Departments: 'Departments',
      'Blocks & geography': 'Blocks & geography',
      'Contact inbox': 'Contact inbox',
      'Gallery manager': 'Gallery manager',
      'District awards': 'District awards',
      'News & updates': 'News & updates',
      'Audit trail': 'Audit trail',
      Settings: 'Settings',
      Dashboard: 'Dashboard',
      'Our projects': 'Our projects',
      'New proposal': 'New proposal',
      Reviews: 'Reviews',
      Monitoring: 'Monitoring',
      Profile: 'Profile',
      'Discover projects': 'Find projects',
      'Saved projects': 'Saved projects',
      'Our interests': 'Our interests',
      Documents: 'Documents',
      'Company profile': 'Company profile',
      'Assigned projects': 'Assigned projects',
      'Progress reporting': 'Progress reports',
      'Impact reporting': 'Impact reports',
      'Financial reports': 'Financial reports',
      'Organization profile': 'Organization profile',
    },
    roles: {
      PUBLIC: 'Public visitor',
      CORPORATE_USER: 'Corporate CSR user',
      IMPLEMENTING_AGENCY_USER: 'Implementing agency user',
      DEPARTMENT_SUBMITTER: 'Department submitter',
      DEPARTMENT_REVIEWER: 'Department reviewer',
      DISTRICT_CSR_NODAL_OFFICER: 'District CSR nodal officer',
      COMPETENT_AUTHORITY: 'Competent authority',
      SYSTEM_ADMIN: 'System administrator',
      AUDITOR_READ_ONLY: 'Auditor (read-only)',
    },
  },

  orgTypes: {
    CORPORATE: 'Company',
    PSU: 'Public sector undertaking',
    FOUNDATION: 'Corporate foundation',
    NGO: 'NGO',
    TRUST: 'Trust',
    SECTION_8_COMPANY: 'Section 8 company',
    OTHER: 'Organization',
  },

  pages: {
    about: {
      metaTitle: 'About the initiative',
      title: 'About Ramgarh CSR Connect',
      crumb: 'About',
      description: 'One district website. It turns checked local needs into written CSR partnerships and results you can measure.',
      sections: [
        {
          heading: 'Why the district needs this platform',
          paragraphs: [
            'Ramgarh has many industries and mines. Many companies here must spend on CSR under Section 135 of the Companies Act, 2013. But local needs are spread across many departments, files and meetings.',
            'Companies find it hard to get checked projects that are ready for funding. Departments find it hard to reach the right partners. And once work starts, it is hard to follow the results.',
            'Ramgarh CSR Connect puts all of this in one place: one project bank, one review process and one place to follow progress. It follows the Jharkhand CSR Policy and works alongside the National CSR Portal.',
          ],
          bullets: [],
        },
        {
          heading: 'Our principles',
          paragraphs: [],
          bullets: [
            {label: 'A person decides at every step', description: 'The software only records decisions. It never makes them.'},
            {label: 'Every figure is explained', description: 'Estimated, committed, released, reported and verified amounts are never mixed up.'},
            {label: 'Privacy comes first', description: 'No names of beneficiaries. Sensitive places are shown only at block level.'},
            {label: 'No money moves through the portal', description: 'The portal helps people work together and keeps records. Funding stays between the partners.'},
            {label: 'Open by default', description: 'Approved projects, progress and results are public, and anyone can download them.'},
          ],
        },
      ],
      whoTitle: 'Who does what',
      roles: [
        {title: 'Line departments', text: 'Find and write down local needs, with cost, location and how people will benefit. Report progress once work starts.'},
        {title: 'District CSR Cell', text: 'Checks proposals, arranges verification, helps partners talk to each other and reviews progress reports.'},
        {title: 'Competent authority', text: 'Records the decision to list a project, with an order number. Nothing is published without it.'},
        {title: 'Companies', text: 'Find checked needs that match their CSR policy and show interest. Any promise of funds stays under their own board approval.'},
        {title: 'Implementing agencies', text: 'Do the work on the ground. Report milestones, spending and results, with proof.'},
        {title: 'Citizens', text: 'See what is planned and what is done in their block. Every figure is explained.'},
      ],
      ctaConcept: 'How data moves through the portal',
      ctaNational: 'CSR in India',
      ctaProjects: 'Explore projects',
    },

    accessibility: {
      metaTitle: 'Accessibility statement',
      title: 'Accessibility statement',
      crumb: 'Accessibility',
      description: 'We want everyone to be able to use this portal. This includes people who use screen readers, a keyboard or a slow internet connection.',
      sections: [
        {
          heading: 'Standard we follow',
          paragraphs: ['The portal aims to meet WCAG 2.1 level AA and the Guidelines for Indian Government Websites (GIGW).'],
          bullets: [],
        },
        {
          heading: 'What we have done',
          paragraphs: [],
          bullets: [
            {label: 'Works with a keyboard', description: 'You can reach and use every control with the keyboard. You can always see where you are.'},
            {label: 'Charts come with tables', description: 'Every chart on the impact dashboard has a data table next to it. You can download all the data.'},
            {label: 'Easy-to-read text', description: 'Text has strong contrast. Pages fit small screens, and you can zoom text up to 200%.'},
            {label: 'Hindi support', description: 'You can read the portal in Hindi. Use the “English | हिन्दी” switch at the top of the page.'},
            {label: 'Plain language', description: 'Every figure has a short explanation. Where a technical word is needed, we explain it.'},
          ],
        },
        {
          heading: 'What does not work fully yet',
          paragraphs: [
            'The interactive map is a visual aid. The same information is in the project list and the block cards. Some uploaded PDF files may not be fully accessible.',
          ],
          bullets: [],
        },
      ],
      report: {
        heading: 'Tell us about a problem',
        before: 'If something is hard to use, ',
        link: 'tell the District CSR Cell',
        after: '. Say which page it is and what the problem is.',
      },
    },

    disclaimer: {
      metaTitle: 'Disclaimer',
      title: 'Disclaimer',
      crumb: 'Disclaimer',
      sections: [
        {
          heading: 'What this portal is',
          paragraphs: [
            'Ramgarh CSR Connect is a proposed district platform. It has been prepared for the Office of the Deputy Commissioner, Ramgarh, to consider. Until it is formally adopted, it is not an official position, order or endorsement of the district administration or the Government of Jharkhand.',
          ],
          bullets: [],
        },
        {
          heading: 'Demo data',
          paragraphs: [
            'Records labelled “Illustrative Demo Data — Not a Verified District Record” are made up. The names of organizations in these records are invented. Map positions and block areas are only approximate. Do not use them for any official purpose.',
          ],
          bullets: [],
        },
        {
          heading: 'Link with national systems',
          paragraphs: [
            'Companies are still responsible for their own CSR legal duties and filings with the Ministry of Corporate Affairs. This portal adds to the National CSR Portal and other legal systems. It does not replace them.',
          ],
          bullets: [],
        },
        {
          heading: 'Links to other websites',
          paragraphs: ['Links to other websites are given to help you. The district is not responsible for what they say or whether they work.'],
          bullets: [],
        },
      ],
    },

    privacy: {
      metaTitle: 'Privacy notice',
      title: 'Privacy notice',
      crumb: 'Privacy',
      description: 'What this portal collects, why it collects it, and who can see it.',
      sections: [
        {
          heading: 'What we collect',
          paragraphs: [],
          bullets: [
            {label: 'Account details', description: 'For registered users: name, work email, phone (optional), job title and organization.'},
            {label: 'Organization details', description: 'Registration numbers, CSR contact person, sectors of interest and documents sent for verification.'},
            {label: 'Activity records', description: 'Actions such as sending, reviewing, deciding and uploading are saved in an audit trail. This keeps everyone accountable.'},
            {label: 'Contact messages', description: 'Name, email and message sent through the contact form.'},
          ],
        },
        {
          heading: 'What we never publish',
          paragraphs: [
            'The public website shows only total numbers of beneficiaries. It never shows their names or personal details.',
            'Exact locations of schools, health centres and other sensitive places are shown only at block level. Internal review notes, restricted documents and officials’ contact details can be seen only by people whose role allows it.',
          ],
          bullets: [],
        },
        {
          heading: 'Who can see your data',
          paragraphs: [
            'What you can see depends on your role. District officials see what their job needs. Companies and agencies see only their own organization’s records and public project information. Auditors can read but not change anything. System administrators manage accounts but cannot approve projects.',
          ],
          bullets: [],
        },
        {
          heading: 'How long we keep data, and your rights',
          paragraphs: [
            'We keep records as long as needed for public accountability and audit. If information about you or your organization is wrong, you can ask the District CSR Cell to correct it. Use the contact page.',
          ],
          bullets: [],
        },
        {
          heading: 'Cookies',
          paragraphs: [
            'We use only essential cookies. One keeps you safely signed in. Another remembers your language choice. We do not use advertising or third-party tracking cookies.',
          ],
          bullets: [],
        },
      ],
    },

    terms: {
      metaTitle: 'Terms of use',
      title: 'Terms of use',
      crumb: 'Terms',
      description: 'The rules for offering and using this portal.',
      sections: [
        {
          heading: 'Purpose',
          paragraphs: [
            'Ramgarh CSR Connect helps people work together and keeps things open. It helps departments publish checked needs. It helps companies and agencies find them. It also records partnerships, progress and results.',
          ],
          bullets: [],
        },
        {
          heading: 'No money, no promises',
          paragraphs: [],
          bullets: [
            {label: 'The portal does not collect, hold or send money.', description: 'All CSR funds go directly, under each company’s own CSR policy and board approval.'},
            {label: 'Showing interest is not a promise.', description: 'A partnership record is made only when the District CSR Cell records a signed agreement.'},
            {label: 'Approval for listing is not a CSR partnership.', description: 'It only means the district agrees the need is real and ready to show to possible partners.'},
            {label: 'Verification is not endorsement.', description: 'It only confirms identity and registration documents.'},
          ],
        },
        {
          heading: 'Your duties',
          paragraphs: [
            'Give correct information. Keep your password secret. Upload only documents you are allowed to share. Never upload personal data about beneficiaries. Accounts that misuse the portal may be suspended.',
          ],
          bullets: [],
        },
        {
          heading: 'How accurate the information is',
          paragraphs: [
            'Figures are shown as they were reported. Where it says so, the district team has also checked them. Each figure has a short explanation. Demo data is clearly labelled. Do not quote it as an official district record.',
          ],
          bullets: [],
        },
      ],
    },

    national: {
      metaTitle: 'CSR in India',
      title: 'CSR in India: the national picture',
      crumb: 'National context',
      description: 'How a district platform fits with India’s CSR law and the National CSR Portal.',
      sections: [
        {
          heading: 'The law',
          paragraphs: [
            'Section 135 of the Companies Act, 2013 says that some companies must spend money on Corporate Social Responsibility (CSR). They spend it under a CSR policy approved by their board.',
            'The kinds of work allowed as CSR are listed in Schedule VII of the Act. The detailed rules are in the Companies (Corporate Social Responsibility Policy) Rules, 2014, as amended.',
            'Companies report their CSR spending to the Ministry of Corporate Affairs (MCA) in their legal filings.',
          ],
          bullets: [],
        },
        {
          heading: 'What a district platform adds',
          paragraphs: [],
          bullets: [
            {label: 'Before spending: checked needs', description: 'A list of costed projects checked by departments, for companies to choose from. The national portal does not have this.'},
            {label: 'During the work: progress', description: 'Milestones, proof and reviewed spending, while the work is happening — not after the year ends.'},
            {label: 'After the work: local results', description: 'Measures with starting values, targets, methods and sources, at block and panchayat level.'},
            {label: 'Coordination', description: 'Stops two funders paying for the same need. Sends CSR support to blocks and sectors that get less help.'},
          ],
        },
        {
          heading: 'How it lines up',
          paragraphs: [
            'Sectors on this portal match the Schedule VII categories. So companies can report projects supported here in the same way in their own MCA filings. The portal follows the Jharkhand CSR Policy. It does not replace any legal system or filing.',
          ],
          bullets: [],
        },
      ],
      portal: {
        heading: 'The National CSR Portal',
        before: 'The Ministry of Corporate Affairs publishes the CSR data that companies file on the ',
        link: 'National CSR Portal (csr.gov.in)',
        after: '. You can view it by financial year, state, sector and company. It shows what was spent — after the fact, as filed by companies.',
        noFigures: 'This page does not quote any national figures on purpose. Please read the latest numbers on the National CSR Portal. It is the official source.',
      },
      resourcesTitle: 'Official websites',
      resourceCsr: 'National CSR Portal',
      resourceMca: 'Ministry of Corporate Affairs',
      resourceDistrict: 'Ramgarh district website',
      externalNote: 'Other websites open in a new tab. Their owners are responsible for what they say.',
    },

    concept: {
      metaTitle: 'Concept note — how data flows',
      title: 'Concept note: putting data in and getting answers out',
      description:
        'How Ramgarh CSR Connect turns scattered files into one living record. It is easy to fill in for people who know the ground. It is easy to search for people who need answers.',
      crumb: 'Concept note',
      tryIt: 'Try it: explore projects',
      problemBadge: 'The problem today',
      problem:
        'Needs sit in department files. Companies ask for project lists by letter. Progress comes in spreadsheets of different formats. The same figure means different things in different reports.',
      approachBadge: 'Our approach',
      approach: 'One record for each project. It is entered once, where the work starts. It is reviewed in the same place and used everywhere — list, map, dashboards and reports.',
      resultBadge: 'The result',
      result: 'Every question below is answered by filtering the same data. No new data request, no typing things again, no totals that do not match.',
      feedEyebrow: 'Putting data in',
      feedTitle: 'Entered once, by the people who know',
      feedDescription: 'Each role sees only the form it needs. There is help at every step, and nothing has to be typed twice.',
      feed: [
        {who: 'Department submitter', what: 'Project proposal', how: 'A guided 6-step form. Drafts save on their own. Sector templates and checks help as you type. Cost, location, beneficiaries and method are all in one place.', effort: 'About 15 minutes'},
        {who: 'Department reviewer', what: 'Checking', how: 'A checklist to confirm the site, the estimate and who owns the land. To ask for changes, send it back with a comment instead of a new file.', effort: 'One screen'},
        {who: 'Competent authority', what: 'Decision', how: 'Approve, reject or send back, with an order number. The decision and the reason are saved in the history.', effort: 'One click + order number'},
        {who: 'Company', what: 'Showing interest', how: 'Filter projects, compare them side by side, and use one form to show interest and the planned scope.', effort: 'Under 5 minutes'},
        {who: 'Implementing agency', what: 'Progress & spending', how: 'Milestone updates with photos and bills. Spending is split into clear types. Results are recorded with the period and source.', effort: 'Monthly, about 10 minutes'},
      ],
      feedNote: 'Time estimates are design targets for the guided forms. They are not measured averages.',
      retrieveEyebrow: 'Getting answers out',
      retrieveTitle: 'Any question, a few clicks away',
      retrieveDescription: 'Filters are saved in the web address. So you can bookmark, share or download any answer.',
      asks: '{who} asks',
      tryButton: 'Try it',
      retrieve: [
        {who: 'Citizen', q: 'What is planned in my block?', how: 'Home → block card → filtered project list, or the map. Two clicks.'},
        {who: 'Company CSR head', q: 'Which ready education projects cost under ₹50 lakh?', how: 'Use the project list filters: sector + readiness + maximum cost. Share the link or download a CSV file.'},
        {who: 'Deputy Commissioner', q: 'Where are we behind schedule?', how: 'Dashboard → late projects by block and department, with reasons and missed milestones.'},
        {who: 'Auditor', q: 'Who approved this, and when?', how: 'Project history and audit log: every step, with who did it, their role, the time and the order number.'},
        {who: 'State review', q: 'Sector-wise summary for this year', how: 'Reports page: PDF to read, Excel or CSV to analyse. Made fresh each time.'},
      ],
      flowEyebrow: 'One record, many views',
      flowTitle: 'How data flows',
      flow: [
        {t: 'Source', d: 'Departments, agencies and companies enter data in their workspace.'},
        {t: 'Review', d: 'The district team checks it. Every change is saved and can be traced.'},
        {t: 'Single record', d: 'One project record with its status history, milestones, money and results.'},
        {t: 'Views', d: 'Project list, map, dashboards, PDF/Excel/CSV reports and notifications.'},
      ],
      nowLine: 'Right now the public list has {projects} projects across {blocks} blocks{demo}.',
      demoSuffix: ' (illustrative demo data)',
      targetsEyebrow: 'Proposed targets',
      targetsTitle: 'How we would measure success',
      targetsDescription: 'These are targets we propose. They are not results.',
      targetsBannerTitle: 'Targets, not achievements',
      targetsBannerText: 'Each target will be measured from portal data after launch and shown on the dashboards.',
      colMeasure: 'Measure',
      colTarget: 'Target',
      colNote: 'Note',
      targetBadge: 'Target: {value}',
      targets: [
        {metric: 'Time from a department proposal to public listing', target: 'Under 30 days', note: 'Target for adoption. To be measured after launch.'},
        {metric: 'Published projects with full cost, location and beneficiary method', target: '100%', note: 'Required fields make sure of this.'},
        {metric: 'Active projects with a progress report in the last 45 days', target: '90%', note: 'Target. Tracked on the admin dashboard.'},
        {metric: 'Reported spending checked within 30 days', target: '80%', note: 'Target. Tracked on the impact dashboard.'},
      ],
    },

    contact: {
      metaTitle: 'Contact the District CSR Cell',
      title: 'Contact the District CSR Cell',
      crumb: 'Contact',
      description: 'Ask about a project or a partnership, or tell us about a wrong figure or an accessibility problem. Messages go to the District CSR Cell, DC Office, Ramgarh.',
      beforeTitle: 'Before you write',
      registerBefore: 'Is your company ready to look at a project? ',
      registerLink: 'Register your organization',
      registerAfter: ' and show interest directly. It is the fastest way to talk with the district team.',
      correction: 'To correct a figure, give the project reference (for example RGH-CSR-2026-0001) and where the correct value comes from.',
      officialTitle: 'Official channels',
      officialBefore: 'Office of the Deputy Commissioner, Ramgarh, Jharkhand. For official letters, use the contact details on the ',
      officialLink: 'district website',
      officialAfter: '.',
      notGrievance: 'This form does not replace the grievance or RTI process.',
    },

    partners: {
      metaTitle: 'Partners',
      title: 'Partners',
      crumb: 'Partners',
      description: 'Organizations checked by the District CSR Cell. Checking confirms their identity and registration papers only. It is not an endorsement or a rating.',
      register: 'Register your organization',
      csrPartners: 'CSR partners',
      agencies: 'Implementing agencies',
      emptyTitle: 'No verified {group} yet',
      emptyText: 'Organizations appear here after the District CSR Cell finishes its checks.',
      verifiedOn: 'verified {date}',
      projectsCount: 'Projects ({n})',
      allProjects: 'All {n} projects →',
      noPartnerships: 'No partnerships recorded yet.',
      website: 'Website',
    },

    reports: {
      metaTitle: 'Reports & open data',
      title: 'Reports & open data',
      crumb: 'Reports',
      description: 'Download public summaries. Use PDF to read, or Excel and CSV to do your own analysis. Files are made fresh from the public project list each time.',
      demoBanner: 'Downloads now contain illustrative demo data. Every page of the file carries this label.',
      list: [
        {key: 'portfolio', title: 'Public project list', description: 'Every published project, with sector, block, stage, readiness, estimated cost and number of people it aims to help.'},
        {key: 'block', title: 'Summary by block', description: 'Projects, estimated cost and beneficiaries for each of Ramgarh’s six blocks.'},
        {key: 'sector', title: 'Summary by sector', description: 'Projects and cost for each focus sector, in line with Schedule VII.'},
        {key: 'annual', title: 'Yearly summary', description: 'Year-by-year counts of published, partnered and completed projects.'},
      ],
      includedTitle: 'What is included — and what is not',
      included: 'Included',
      includedText: 'Projects approved and published to the public list, at every later stage. Only fields that are safe to make public.',
      notIncluded: 'Not included',
      notIncludedText: 'Draft or rejected proposals, internal review notes, exact locations of sensitive places and restricted documents.',
      filtered: 'Filtered downloads',
      filteredText: 'On the project list, “Download this list” gives you exactly the projects that match your filters.',
      nationalNote: 'For national CSR spending data filed by companies, use the National CSR Portal of the Ministry of Corporate Affairs (csr.gov.in).',
    },
  },

  contactForm: {
    subjects: {
      GENERAL: 'General question',
      PARTNERSHIP: 'CSR partnership question',
      DATA_CORRECTION: 'Report a wrong figure',
      ACCESSIBILITY: 'Accessibility problem',
    },
    sentFallback: 'Message sent.',
    sentText: 'We usually reply within five working days. For urgent matters, contact the DC Office directly.',
    name: 'Your name',
    email: 'Email address',
    organization: 'Organization',
    topic: 'Topic',
    message: 'Message',
    messageHelp: 'Please do not include personal details about beneficiaries.',
    send: 'Send message',
  },

  auth: {
    frameSignIn: 'Sign in',
    login: {
      metaTitle: 'Sign in',
      subtitle: 'District CSR Partnership, Project Discovery & Impact Monitoring Portal',
      headline: 'One District. One Platform. Measurable Impact.',
      intro:
        'Departments publish checked local needs. Companies find projects that match their CSR goals. The district brings partners together and tracks every milestone, in the open.',
      roleTitle: 'What you can do depends on your role',
      roleText:
        'The district team creates accounts for district officials and department staff. Companies and implementing agencies can register themselves. Partner features open after the district checks your organization.',
      back: '← Back to the public portal',
      demoAccounts: [
        {email: 'nodal@demo.ramgarh-csr.in', label: 'District CSR nodal officer', description: 'Runs reviews, partners and monitoring.'},
        {email: 'authority@demo.ramgarh-csr.in', label: 'Competent authority', description: 'Records decisions to list projects.'},
        {email: 'education@demo.ramgarh-csr.in', label: 'Department submitter', description: 'Education department — proposes projects.'},
        {email: 'education.review@demo.ramgarh-csr.in', label: 'Department reviewer', description: 'Education department — checks proposals.'},
        {email: 'csr@damodar.demo', label: 'Corporate CSR user', description: 'A made-up company looking for projects.'},
        {email: 'programs@sahyog.demo', label: 'Implementing agency', description: 'A made-up NGO reporting progress.'},
        {email: 'auditor@demo.ramgarh-csr.in', label: 'Auditor (read-only)', description: 'Reads records and the audit trail.'},
        {email: 'admin@demo.ramgarh-csr.in', label: 'System administrator', description: 'Users and master data. No approvals.'},
      ],
    },
    loginForm: {
      heading: 'Sign in',
      subheading: 'For district officials, department staff, companies and implementing agencies.',
      missing: 'Enter your email address and password.',
      tooMany: 'Too many tries. Wait a minute and try again.',
      wrong: 'The email or password is wrong, or the account is not active.',
      email: 'Email address',
      password: 'Password',
      submit: 'Sign in',
      forgot: 'Forgot password?',
      register: 'Register your organization',
      demoTitle: 'Try it as a demo user',
      demoBadge: 'Demo version only',
      demoText:
        'Each card signs you in as a made-up user with that role. You can try the full process from start to end. These accounts exist only in the demo database.',
      signInAs: 'Sign in as {role}',
    },
    register: {
      metaTitle: 'Register your organization',
      heading: 'Register your organization',
      intro:
        'For companies that spend on CSR, and for implementing agencies (NGOs, trusts, Section 8 companies). The district team creates accounts for district and department officials.',
      stepsLabel: 'What happens after you register',
      steps: [
        {label: 'Register', description: 'Takes about 3 minutes'},
        {label: 'Complete your profile', description: 'CIN / registration, CSR policy'},
        {label: 'District check', description: 'Usually a few working days'},
        {label: 'Show interest', description: 'In any published project'},
      ],
      registeringAs: 'You are registering as',
      kindCorporate: 'A company / CSR funder',
      kindCorporateText: 'Find projects and show interest in supporting them.',
      kindAgency: 'An implementing agency',
      kindAgencyText: 'Carry out CSR projects and report progress for partnerships.',
      orgHeading: 'Organization',
      legalName: 'Legal name',
      type: 'Type',
      cin: 'CIN',
      regNumber: 'Registration number',
      regHelp: 'You can add this later. It is needed before we can verify you.',
      website: 'Website',
      sectors: 'Sectors of interest',
      sectorsHelp: 'Used to suggest matching projects.',
      accountHeading: 'Your account',
      name: 'Your name',
      designation: 'Job title',
      workEmail: 'Work email',
      phone: 'Phone',
      password: 'Password',
      passwordHelp: 'At least 10 characters, with letters and numbers.',
      confirmPassword: 'Confirm password',
      termsGroup: 'Terms',
      acceptTerms: 'I accept the terms of use',
      termsTextBefore:
        'I confirm the details are correct and I am allowed to register this organization. I understand that registering and showing interest are not promises, and that verification is not an endorsement. See the ',
      termsLink: 'terms',
      termsAnd: ' and ',
      privacyLink: 'privacy notice',
      termsTextAfter: '.',
      submit: 'Create account',
      already: 'Already registered?',
      signIn: 'Sign in',
      types: {
        CORPORATE: 'Company',
        PSU: 'Public sector undertaking',
        FOUNDATION_CORPORATE: 'Corporate foundation',
        NGO: 'NGO / society',
        TRUST: 'Trust',
        SECTION_8_COMPANY: 'Section 8 company',
        FOUNDATION: 'Foundation',
        OTHER: 'Other',
      },
    },
    forgot: {
      heading: 'Reset your password',
      intro: 'Enter the email address you sign in with. We will send you a link to choose a new password.',
      email: 'Email address',
      submit: 'Send reset link',
      back: 'Back to sign in',
      missing: 'Enter your email address.',
      tooMany: 'Too many requests. Wait a few minutes and try again.',
      doneHeading: 'Check your email',
      doneTitle: 'If an account exists for that email, we have sent a reset link.',
      doneText:
        'The link works for 30 minutes. If email is not set up on this server yet, no email will arrive. In that case, ask the district administrator to reset your password.',
    },
    reset: {
      invalidHeading: 'This reset link does not work',
      invalidTitle: 'The link is missing, has expired or was already used.',
      requestNew: 'Ask for a new link',
      heading: 'Choose a new password',
      intro: 'At least 10 characters, with letters and numbers.',
      weak: 'Use at least 10 characters, with letters and numbers.',
      mismatch: 'The passwords do not match.',
      expired: 'The link has expired or was already used. Ask for a new one.',
      newPassword: 'New password',
      confirm: 'Confirm new password',
      submit: 'Set new password',
    },
    denied: {
      metaTitle: 'Access denied',
      title: 'You cannot open this page',
      text: 'Your role does not include this area. If you think this is a mistake, contact the District CSR Cell.',
      workspace: 'Go to my workspace',
      publicPortal: 'Public portal',
    },
  },
};

/** The shape every locale dictionary must have. */
export type Dict = typeof en;
