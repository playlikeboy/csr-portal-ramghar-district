/**
 * Search titles/descriptions, quotable answers and install-app text (English).
 * `seo.hi.ts` must have the same shape.
 * Titles get " · Ramgarh CSR Connect" added by the root layout (except `home.title`, used as-is).
 */
export const enSeo = {
  home: {
    title: 'Ramgarh CSR Connect — District CSR Partnership & Impact Portal',
    description:
      'Official district CSR portal connecting development priorities, corporate CSR partners, and implementing agencies across all six blocks of Ramgarh, Jharkhand.',
  },
  projects: {
    title: 'CSR projects in Ramgarh district',
    description:
      'Browse CSR projects in Ramgarh district by block, sector, stage, and funding status.',
  },
  map: {
    title: 'Map of CSR projects in Ramgarh district',
    description: 'Explore CSR projects on a map of Ramgarh district across Ramgarh, Patratu, Gola, Mandu, Chitarpur and Dulmi blocks.',
  },
  impact: {
    title: 'CSR impact and funding in Ramgarh district',
    description: 'Track CSR commitments, disbursements, reported spending, verified expenditure, and project outcomes in Ramgarh district.',
  },
  partners: {
    title: 'CSR partners and implementing agencies',
    description: 'Verified corporate CSR partners and implementing agencies supporting projects in Ramgarh district.',
  },
  reports: {
    title: 'CSR reports and open data for Ramgarh',
    description: 'Download district CSR project registers and summaries by block, sector, and year as PDF, Excel, or CSV.',
  },
  about: {
    title: 'About the Ramgarh district CSR portal',
    description:
      'Overview of Ramgarh CSR Connect, statutory alignment under Section 135 of the Companies Act, 2013, and district CSR coordination.',
  },
  concept: {
    title: 'How the CSR portal works',
    description: 'Workflow connecting district departments, corporate CSR partners, implementing agencies, and monitoring.',
  },
  national: {
    title: 'CSR in India: Section 135 and the National CSR Portal',
    description: 'Alignment of Ramgarh CSR Connect with Section 135, Schedule VII of the Companies Act, 2013 and csr.gov.in.',
  },
  csrCalculator: {
    title: 'CSR calculator: Section 135, two per cent rule',
    description: 'Enter your company’s profit and see the minimum CSR it must spend this year under Section 135 of the Companies Act, 2013.',
  },
  suggest: {
    title: 'Suggest a development need in Ramgarh',
    description: 'Tell the District CSR Cell what your village or ward in Ramgarh needs. Pick your block, pick the kind of need, and send.',
  },
  contact: {
    title: 'Contact District CSR Cell, Ramgarh',
    description: 'Write to the District CSR Cell, Ramgarh about projects, partnerships, wrong figures, accessibility, or a grievance.',
  },
  gallery: {
    title: 'Photo gallery of Ramgarh district CSR work',
    description: 'Browse photographs of Ramgarh district landmarks, CSR project sites, events, and community initiatives.',
  },
  news: {
    title: 'Ramgarh district CSR news and notices',
    description: 'Circulars, public notices, events, and updates from the Ramgarh District CSR Cell.',
  },
  awards: {
    title: 'Ramgarh District CSR Awards',
    description: 'Citations for CSR contributions and community outcomes in Ramgarh district.',
  },
  successStories: {
    title: 'CSR success stories from Ramgarh district',
    description: 'Completed and ongoing CSR work, awards, field photos, and district updates from Ramgarh.',
  },
  schemes: {
    title: 'Government schemes for Ramgarh district',
    description: 'Central and Jharkhand government schemes for the people of Ramgarh: what each one gives, who can apply, and the official website.',
  },
  sitemap: {
    title: 'Site map of Ramgarh CSR Connect',
    description: 'Directory of public Ramgarh CSR Connect pages, including projects, blocks, and sectors.',
  },
  accessibility: {
    title: 'Accessibility statement',
    description: 'Accessibility commitments and support contacts for Ramgarh CSR Connect.',
  },
  privacy: {
    title: 'Privacy notice',
    description: 'Information collected and published on Ramgarh CSR Connect.',
  },
  terms: {
    title: 'Terms of use',
    description: 'Usage guidelines and statutory compliance terms for Ramgarh CSR Connect.',
  },
  disclaimer: {
    title: 'Terms & notices',
    description: 'Portal usage terms for Ramgarh CSR Connect.',
  },
  project: {
    description: '{title}: a {sector} CSR project in {place}, Ramgarh district, Jharkhand. Estimated cost {cost}. Stage: {stage}.',
    demoSuffix: '',
  },
  projectListName: 'CSR projects in Ramgarh district',

  /** Quotable summary definition (40–60 words). */
  definition:
    'Ramgarh CSR Connect is the district CSR portal for Ramgarh, Jharkhand. Government departments list verified local development needs as projects. Companies identify matching initiatives under Section 135 and Schedule VII to support them, while stakeholders track project progress, expenditure, and outcomes across all six blocks in one transparent register.',
  definitionTitle: 'What is Ramgarh CSR Connect?',
  qa: [
    {
      q: 'What is CSR?',
      a: [
        'CSR means Corporate Social Responsibility under Section 135 and Schedule VII of the Companies Act, 2013.',
      ],
    },
    {
      q: 'How does a company fund a project?',
      a: [
        'Approved district projects are listed on the portal. Interested companies express interest, formalize agreements with the district and implementing agencies, and fund works in compliance with their CSR policy.',
      ],
    },
    {
      q: 'How is CSR money tracked?',
      a: [
        'Projects track committed amounts, funds released, reported spending, verified expenditure, physical milestones, and outcome indicators separately.',
      ],
    },
  ],
  sourcesLabel: 'Sources:',
  sourceAct: 'Companies Act, 2013 — Section 135 and Schedule VII (Ministry of Corporate Affairs)',
  sourcePortal: 'National CSR Portal (csr.gov.in)',
  dataUpdated: 'Last updated {date}.',
  projectUpdated: 'Last updated {date}.',
};

/** Install-app (PWA) and offline-page text. */
export const enPwa = {
  install: 'Install app',
  installHint: 'Add Ramgarh CSR Connect to your home screen or desktop.',
  dismiss: 'Not now',
  iosTitle: 'Install on iPhone or iPad',
  iosSteps: 'In Safari, tap Share, then “Add to Home Screen”.',
  close: 'Close',
  offlineMetaTitle: 'Offline',
  offlineTitle: 'You are offline',
  offlineText: 'Check your internet connection and try again.',
  retry: 'Try again',
  home: 'Home page',
  offlineDemo: 'Ramgarh CSR Connect — District CSR Portal, Jharkhand.',
};
