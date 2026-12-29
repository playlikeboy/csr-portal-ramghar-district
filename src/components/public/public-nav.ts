export interface PublicNavLink {
  href: string;
  labelEn: string;
  labelHi: string;
}

export interface PublicNavEntry extends PublicNavLink {
  children?: PublicNavLink[];
}

export const MAIN_NAV: readonly PublicNavEntry[] = [
  {href: '/', labelEn: 'Home', labelHi: 'मुख्य पृष्ठ'},
  {href: '/about', labelEn: 'About CSR', labelHi: 'CSR परिचय'},
  {href: '/schemes', labelEn: 'Schemes', labelHi: 'योजनाएँ'},
  {
    href: '/projects',
    labelEn: 'Explore CSR Data',
    labelHi: 'CSR डेटा देखें',
    children: [
      {href: '/projects', labelEn: 'Project Register', labelHi: 'परियोजना सूची'},
      {href: '/impact', labelEn: 'FY & Impact Dashboard', labelHi: 'वित्तीय एवं प्रभाव डैशबोर्ड'},
      {href: '/map', labelEn: 'District Block Map', labelHi: 'ज़िला प्रखंड नक्शा'},
      {href: '/partners', labelEn: 'CSR Partners', labelHi: 'CSR साझेदार'},
      {href: '/reports', labelEn: 'Reports & Downloads', labelHi: 'रिपोर्ट और डाउनलोड'},
      {href: '/csr-calculator', labelEn: 'CSR Calculator', labelHi: 'CSR कैलकुलेटर'},
    ],
  },
  {href: '/success-stories', labelEn: 'Success Stories', labelHi: 'सफलता की कहानियाँ'},
  {href: '/awards', labelEn: 'CSR Awards', labelHi: 'CSR पुरस्कार'},
  {href: '/news', labelEn: 'News & Updates', labelHi: 'समाचार एवं अपडेट'},
  {href: '/gallery', labelEn: 'Gallery', labelHi: 'गैलरी'},
  {href: '/contact', labelEn: 'Contact Us', labelHi: 'संपर्क करें'},
];

/** Every page the quick search lists: the menu with its groups opened up, plus footer pages. */
export const SEARCH_PAGES: readonly PublicNavLink[] = [
  ...MAIN_NAV.flatMap((entry): readonly PublicNavLink[] => entry.children ?? [entry]),
  {href: '/suggest', labelEn: 'Suggest a Need', labelHi: 'ज़रूरत बताएँ'},
  {href: '/sitemap', labelEn: 'Site Map', labelHi: 'साइट मैप'},
  {href: '/accessibility', labelEn: 'Accessibility', labelHi: 'सुगम्यता'},
  {href: '/privacy', labelEn: 'Privacy', labelHi: 'गोपनीयता'},
  {href: '/terms', labelEn: 'Terms of use', labelHi: 'उपयोग की शर्तें'},
];

export const navLabel = (item: PublicNavLink, isHi: boolean): string => (isHi ? item.labelHi : item.labelEn);
