/**
 * Search titles/descriptions, quotable answers and install-app text (English).
 * `seo.hi.ts` must have the same shape. Plain English, about Class 8 reading level.
 * Titles get " · Ramgarh CSR Connect" added by the root layout (except `home.title`, used as-is).
 */
export const enSeo = {
  home: {
    title: 'Ramgarh CSR Connect — Proposed district CSR platform',
    description:
      'A proposed district platform connecting development needs, corporate CSR partners and implementing agencies across Ramgarh, Jharkhand. Demonstration website with illustrative records; not an official government portal.',
  },
  projects: {
    title: 'CSR projects in Ramgarh district',
    description:
      'Browse CSR projects in Ramgarh district by block, sector and stage. Each project shows the local need, estimated cost and progress. Sample data for a proposed portal.',
  },
  map: {
    title: 'Map of CSR projects in Ramgarh district',
    description: 'See CSR projects on a map of Ramgarh district, Jharkhand, block by block: Ramgarh, Patratu, Gola, Mandu, Chitarpur and Dulmi.',
  },
  impact: {
    title: 'CSR impact and funding in Ramgarh district',
    description: 'How CSR funding in Ramgarh district is committed, released, spent and verified, and what results projects report. Every figure is explained.',
  },
  partners: {
    title: 'CSR partners and implementing agencies',
    description: 'Companies and implementing agencies verified on the Ramgarh CSR Connect demo portal, and the projects they support in Ramgarh district.',
  },
  reports: {
    title: 'CSR reports and open data for Ramgarh',
    description: 'Download public CSR project lists and summaries for Ramgarh district by block, sector and year as PDF, Excel or CSV.',
  },
  about: {
    title: 'About the Ramgarh district CSR portal',
    description:
      'What Ramgarh CSR Connect is, what CSR means under Section 135 of the Companies Act, how a company funds a local project and how CSR money is tracked.',
  },
  concept: {
    title: 'Concept note: how the CSR portal works',
    description: 'How departments, the District CSR Cell, companies and agencies put data into the Ramgarh CSR portal, and how anyone gets answers out.',
  },
  national: {
    title: 'CSR in India: Section 135 and the National CSR Portal',
    description: 'How a district CSR portal for Ramgarh fits with Section 135, Schedule VII of the Companies Act, 2013 and the National CSR Portal (csr.gov.in).',
  },
  contact: {
    title: 'Contact about CSR in Ramgarh district',
    description: 'Send a question about CSR projects or partnerships in Ramgarh district through the demo portal’s contact form.',
  },
  accessibility: {
    title: 'Accessibility statement',
    description: 'How Ramgarh CSR Connect tries to work for everyone, what does not work fully yet and how to report a problem.',
  },
  privacy: {
    title: 'Privacy notice',
    description: 'What data the Ramgarh CSR Connect demo portal collects, what it never publishes, and your rights.',
  },
  terms: {
    title: 'Terms of use',
    description: 'Rules for using the Ramgarh CSR Connect demo portal. No money moves through the portal and no funding is promised.',
  },
  disclaimer: {
    title: 'Disclaimer',
    description: 'Ramgarh CSR Connect is a proposed demo portal with sample data. It is not an official Government of Jharkhand website.',
  },
  guide: {
    title: 'How to use the Ramgarh CSR portal',
    description: 'Step-by-step guide to Ramgarh CSR Connect for visitors, companies, implementing agencies, departments and district officials.',
  },
  /** Project detail pages. */
  project: {
    description: '{title}: a {sector} CSR project in {place}, Ramgarh district, Jharkhand. Estimated cost {cost}. Stage: {stage}.',
    demoSuffix: ' Sample data.',
  },
  projectListName: 'CSR projects in Ramgarh district',

  /** Quotable definition (home and About). 40–60 words. */
  definition:
    'Ramgarh CSR Connect is a proposed district portal for Ramgarh, Jharkhand. Government departments list checked local needs as projects. Companies can find these projects and fund them with their CSR (Corporate Social Responsibility) money. Everyone can then follow the work, the spending and the results in one place. It is a demo with sample data, not an official government website.',
  definitionTitle: 'What is Ramgarh CSR Connect?',
  qa: [
    {
      q: 'What is CSR?',
      a: [
        'CSR means Corporate Social Responsibility. Under Section 135 of the Companies Act, 2013, a company must spend on CSR if, in the previous financial year, it had a net worth of ₹500 crore or more, a turnover of ₹1,000 crore or more, or a net profit of ₹5 crore or more.',
        'Such a company must spend at least 2% of its average net profit of the last three years on CSR, under a CSR policy approved by its board. The kinds of work allowed, such as education, health, drinking water and rural development, are listed in Schedule VII of the Act.',
      ],
    },
    {
      q: 'How does a company fund a project?',
      a: [
        'A department lists a local need. The District CSR Cell checks it and a competent officer approves it for listing. A company finds the project on this portal and shows interest. The company, the district and an implementing agency then agree the work in writing. The money goes directly between the partners — never through the portal.',
      ],
    },
    {
      q: 'How is CSR money tracked?',
      a: [
        'Each project keeps four separate amounts: money promised by the company, money released, money the agency says it spent, and spending checked by the district. Milestones and results are reported with proof and reviewed. These amounts are never added together.',
      ],
    },
  ],
  sourcesLabel: 'Sources:',
  sourceAct: 'Companies Act, 2013 — Section 135 and Schedule VII (Ministry of Corporate Affairs)',
  sourcePortal: 'National CSR Portal (csr.gov.in)',
  dataUpdated: 'Project data last updated {date}.',
  projectUpdated: 'Last updated {date}.',
};

/** Install-app (PWA) and offline-page text. */
export const enPwa = {
  install: 'Install app',
  installHint: 'Add Ramgarh CSR Connect to your home screen or desktop. It opens like an app.',
  dismiss: 'Not now',
  iosTitle: 'Install on iPhone or iPad',
  iosSteps: 'In Safari, tap Share, then “Add to Home Screen”.',
  close: 'Close',
  offlineMetaTitle: 'Offline',
  offlineTitle: 'You are offline',
  offlineText: 'This page needs the internet. Check your connection and try again. Pages you opened before may still work.',
  retry: 'Try again',
  home: 'Home page',
  offlineDemo: 'Ramgarh CSR Connect is a proposed demo portal with sample data. It is not an official government website.',
};

