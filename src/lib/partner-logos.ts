export interface ScrapedPartnerLogo {
  id: string;
  name: string;
  logoSrc: string;
  subtitleEn: string;
  subtitleHi: string;
  href: string;
  external?: boolean;
}

/** Official Ramgarh, Jharkhand, PSU, corporate CSR & Government portal logos saved under public/partners/. */
export const SCRAPED_PARTNER_LOGOS: ScrapedPartnerLogo[] = [
  {
    id: 'ccl',
    name: 'Central Coalfields Limited (CCL)',
    logoSrc: '/partners/ccl.jpg',
    subtitleEn: 'Coal India Subsidiary · Ramgarh',
    subtitleHi: 'कोल इंडिया सहायक · रामगढ़',
    href: 'https://www.centralcoalfields.in',
    external: true,
  },
  {
    id: 'coal-india',
    name: 'Coal India Limited',
    logoSrc: '/partners/coal-india.svg',
    subtitleEn: 'Maharatna PSU CSR Partner',
    subtitleHi: 'महारत्न CSR साझेदार',
    href: 'https://www.coalindia.in',
    external: true,
  },
  {
    id: 'ntpc',
    name: 'NTPC Limited (Patratu)',
    logoSrc: '/partners/ntpc.svg',
    subtitleEn: 'Patratu Power & CSR · Ramgarh',
    subtitleHi: 'पतरातू ऊर्जा CSR · रामगढ़',
    href: '/projects?block=Patratu',
  },
  {
    id: 'tata-steel',
    name: 'Tata Steel Limited',
    logoSrc: '/partners/tata-steel.svg',
    subtitleEn: 'West Bokaro · Mandu CSR',
    subtitleHi: 'वेस्ट बोकारो · मांडू CSR',
    href: '/projects?block=Mandu',
  },
  {
    id: 'dvc',
    name: 'Damodar Valley Corporation',
    logoSrc: '/partners/dvc.svg',
    subtitleEn: 'Damodar Basin PSU',
    subtitleHi: 'दामोदर घाटी उपक्रम',
    href: 'https://www.dvc.gov.in',
    external: true,
  },
  {
    id: 'sail',
    name: 'SAIL',
    logoSrc: '/partners/sail.svg',
    subtitleEn: 'Steel Authority of India Ltd.',
    subtitleHi: 'स्टील अथॉरिटी ऑफ इंडिया',
    href: 'https://sail.co.in',
    external: true,
  },
  {
    id: 'tata-power',
    name: 'Tata Power',
    logoSrc: '/partners/tata-power.svg',
    subtitleEn: 'Power & Community CSR',
    subtitleHi: 'ऊर्जा एवं सामुदायिक CSR',
    href: 'https://www.tatapower.com',
    external: true,
  },
  {
    id: 'indianoil',
    name: 'IndianOil',
    logoSrc: '/partners/indianoil.svg',
    subtitleEn: 'Indian Oil Corporation CSR',
    subtitleHi: 'इंडियन ऑयल कॉर्पोरेशन CSR',
    href: 'https://iocl.com',
    external: true,
  },
  {
    id: 'hdfc-bank',
    name: 'HDFC Bank Parivartan',
    logoSrc: '/partners/hdfc-bank.svg',
    subtitleEn: 'Rural & Education CSR',
    subtitleHi: 'ग्रामीण एवं शिक्षा CSR',
    href: 'https://www.hdfcbank.com',
    external: true,
  },
  {
    id: 'reliance',
    name: 'Reliance Industries / Foundation',
    logoSrc: '/partners/reliance.svg',
    subtitleEn: 'National CSR Partner',
    subtitleHi: 'राष्ट्रीय CSR साझेदार',
    href: 'https://www.reliancefoundation.org',
    external: true,
  },
  {
    id: 'infosys',
    name: 'Infosys Foundation',
    logoSrc: '/partners/infosys.svg',
    subtitleEn: 'Digital Education CSR',
    subtitleHi: 'डिजिटल शिक्षा CSR',
    href: 'https://www.infosys.org/infosys-foundation.html',
    external: true,
  },
  {
    id: 'mca',
    name: 'Ministry of Corporate Affairs',
    logoSrc: '/partners/mca.svg',
    subtitleEn: 'National CSR Portal (MCA)',
    subtitleHi: 'कॉर्पोरेट कार्य मंत्रालय',
    href: 'https://www.csr.gov.in',
    external: true,
  },
  {
    id: 'digital-india',
    name: 'Digital India',
    logoSrc: '/partners/digital-india.svg',
    subtitleEn: 'MeitY Digital Initiative',
    subtitleHi: 'डिजिटल इंडिया पहल',
    href: 'https://www.digitalindia.gov.in',
    external: true,
  },
  {
    id: 'mygov',
    name: 'MyGov India',
    logoSrc: '/partners/mygov.svg',
    subtitleEn: 'Citizen Engagement Portal',
    subtitleHi: 'नागरिक सहभागिता मंच',
    href: 'https://www.mygov.in',
    external: true,
  },
  {
    id: 'make-in-india',
    name: 'Make in India',
    logoSrc: '/partners/make-in-india.png',
    subtitleEn: 'Skill & Enterprise Growth',
    subtitleHi: 'कौशल एवं उद्यम विकास',
    href: 'https://www.makeinindia.com',
    external: true,
  },
  {
    id: 'india-gov',
    name: 'Ramgarh District / NIC',
    logoSrc: '/partners/india-emblem.svg',
    subtitleEn: 'District Administration Portal',
    subtitleHi: 'रामगढ़ ज़िला आधिकारिक वेबसाइट',
    href: 'https://ramgarh.nic.in',
    external: true,
  },
];

const KEYWORD_MATCHERS: Array<{pattern: RegExp; logoSrc: string}> = [
  {pattern: /\b(ccl|coalfield)\b/i, logoSrc: '/partners/ccl.jpg'},
  {pattern: /\b(coal india|cil)\b/i, logoSrc: '/partners/coal-india.svg'},
  {pattern: /\b(ntpc|pvunl|power|chotanagpur)\b/i, logoSrc: '/partners/ntpc.svg'},
  {pattern: /\b(damodar|dvc)\b/i, logoSrc: '/partners/dvc.svg'},
  {pattern: /\btata steel\b/i, logoSrc: '/partners/tata-steel.svg'},
  {pattern: /\btata power\b/i, logoSrc: '/partners/tata-power.svg'},
  {pattern: /\b(sail|steel|steelworks)\b/i, logoSrc: '/partners/sail.svg'},
  {pattern: /\b(indian ?oil|iocl)\b/i, logoSrc: '/partners/indianoil.svg'},
  {pattern: /\bhdfc\b/i, logoSrc: '/partners/hdfc-bank.svg'},
  {pattern: /\breliance\b/i, logoSrc: '/partners/reliance.svg'},
  {pattern: /\binfosys\b/i, logoSrc: '/partners/infosys.svg'},
];

/** Matches a registered portal organization to a real logo asset when available. */
export function resolvePartnerLogo(name: string): string | null {
  for (const m of KEYWORD_MATCHERS) {
    if (m.pattern.test(name)) return m.logoSrc;
  }
  return null;
}

export function isDisplayablePartnerName(name: string): boolean {
  const cleaned = name.trim();
  if (cleaned.length < 5) return false;
  if (/^e2e\b/i.test(cleaned)) return false;
  return true;
}
