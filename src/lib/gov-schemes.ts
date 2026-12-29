export const GOV_SCHEMES_SETTING_KEY = 'gov_schemes';

export const SCHEME_LEVELS = ['CENTRAL', 'STATE', 'DISTRICT'] as const;
export type SchemeLevel = (typeof SCHEME_LEVELS)[number];

export const SCHEME_CATEGORIES = ['WOMEN', 'HEALTH', 'FARMING', 'EDUCATION', 'HOUSING', 'WORK', 'PENSION', 'ENERGY', 'OTHER'] as const;
export type SchemeCategory = (typeof SCHEME_CATEGORIES)[number];

export const SCHEME_LEVEL_LABELS: Record<SchemeLevel, {en: string; hi: string}> = {
  CENTRAL: {en: 'Central', hi: 'केंद्र'},
  STATE: {en: 'Jharkhand', hi: 'झारखंड'},
  DISTRICT: {en: 'District', hi: 'ज़िला'},
};

export const SCHEME_CATEGORY_LABELS: Record<SchemeCategory, {en: string; hi: string}> = {
  WOMEN: {en: 'Women & girls', hi: 'महिला एवं बालिका'},
  HEALTH: {en: 'Health', hi: 'स्वास्थ्य'},
  FARMING: {en: 'Farming', hi: 'खेती'},
  EDUCATION: {en: 'Education', hi: 'शिक्षा'},
  HOUSING: {en: 'Housing', hi: 'आवास'},
  WORK: {en: 'Work & skills', hi: 'रोज़गार एवं कौशल'},
  PENSION: {en: 'Pension', hi: 'पेंशन'},
  ENERGY: {en: 'Energy', hi: 'ऊर्जा'},
  OTHER: {en: 'Other', hi: 'अन्य'},
};

/** One government scheme. The saved list is in display order. An empty Hindi field falls back to English on the page. */
export interface GovScheme {
  id: string;
  nameEn: string;
  nameHi: string;
  level: SchemeLevel;
  category: SchemeCategory;
  benefitEn: string;
  benefitHi: string;
  whoEn: string;
  whoHi: string;
  applyEn: string;
  applyHi: string;
  /** The official website. Empty when there is none. */
  link: string;
  isPublished: boolean;
  /** When it was last changed, or empty for an untouched starting scheme. A save from an older copy is refused. */
  updatedAt: string;
}

const scheme = (s: Omit<GovScheme, 'isPublished' | 'updatedAt'>): GovScheme => ({...s, isPublished: true, updatedAt: ''});

/** Shown until an officer saves the first change in /admin/schemes. Checked against government pages in December 2026. */
export const DEFAULT_GOV_SCHEMES: readonly GovScheme[] = [
  scheme({
    id: 'maiya-samman',
    nameEn: 'Mukhyamantri Maiya Samman Yojana',
    nameHi: 'मुख्यमंत्री मंईयां सम्मान योजना',
    level: 'STATE',
    category: 'WOMEN',
    benefitEn: '₹2,500 every month',
    benefitHi: 'हर महीने ₹2,500',
    whoEn: 'Women aged 18 to 50 living in Jharkhand. No income-tax payer or government employee in the family.',
    whoHi: 'झारखंड की 18 से 50 वर्ष की महिलाएँ। परिवार में कोई आयकर दाता या सरकारी कर्मचारी न हो।',
    applyEn: '',
    applyHi: '',
    link: 'https://mmmsy.jharkhand.gov.in/',
  }),
  scheme({
    id: 'ayushman-bharat',
    nameEn: 'Ayushman Bharat PM-JAY',
    nameHi: 'आयुष्मान भारत पीएम-जय',
    level: 'CENTRAL',
    category: 'HEALTH',
    benefitEn: 'Hospital treatment up to ₹5 lakh a year for a family',
    benefitHi: 'परिवार के लिए साल में ₹5 लाख तक का अस्पताल इलाज',
    whoEn: 'Families on the scheme list, and everyone aged 70 or above.',
    whoHi: 'योजना सूची में शामिल परिवार और 70 वर्ष या उससे अधिक उम्र के सभी लोग।',
    applyEn: '',
    applyHi: '',
    link: 'https://beneficiary.nha.gov.in/',
  }),
  scheme({
    id: 'pm-kisan',
    nameEn: 'PM-KISAN',
    nameHi: 'पीएम-किसान',
    level: 'CENTRAL',
    category: 'FARMING',
    benefitEn: '₹6,000 a year, paid in three parts',
    benefitHi: 'साल में ₹6,000, तीन किस्तों में',
    whoEn: 'Farmer families with farm land in their name.',
    whoHi: 'किसान परिवार जिनके नाम खेती की ज़मीन है।',
    applyEn: '',
    applyHi: '',
    link: 'https://pmkisan.gov.in/',
  }),
  scheme({
    id: 'savitribai-phule-kishori',
    nameEn: 'Savitribai Phule Kishori Samriddhi Yojana',
    nameHi: 'सावित्रीबाई फुले किशोरी समृद्धि योजना',
    level: 'STATE',
    category: 'WOMEN',
    benefitEn: '₹40,000 in steps, from Class 8 to age 18–19',
    benefitHi: 'कक्षा 8 से 18–19 वर्ष की उम्र तक चरणों में ₹40,000',
    whoEn: 'Girls studying in Class 8 to 12 in Jharkhand.',
    whoHi: 'झारखंड में कक्षा 8 से 12 में पढ़ने वाली छात्राएँ।',
    applyEn: '',
    applyHi: '',
    link: 'https://savitribaipksy.jharkhand.gov.in/',
  }),
  scheme({
    id: 'guruji-credit-card',
    nameEn: 'Guruji Student Credit Card',
    nameHi: 'गुरुजी स्टूडेंट क्रेडिट कार्ड',
    level: 'STATE',
    category: 'EDUCATION',
    benefitEn: 'Education loan up to ₹15 lakh at 4% interest',
    benefitHi: '4% ब्याज पर ₹15 लाख तक का शिक्षा ऋण',
    whoEn: 'Jharkhand students going for higher studies.',
    whoHi: 'उच्च शिक्षा लेने वाले झारखंड के विद्यार्थी।',
    applyEn: '',
    applyHi: '',
    link: 'https://gscc.jharkhand.gov.in/',
  }),
  scheme({
    id: 'pmay-gramin',
    nameEn: 'PM Awas Yojana – Gramin',
    nameHi: 'पीएम आवास योजना – ग्रामीण',
    level: 'CENTRAL',
    category: 'HOUSING',
    benefitEn: '₹1.20 lakh to build a pucca house',
    benefitHi: 'पक्का घर बनाने के लिए ₹1.20 लाख',
    whoEn: 'Rural families without a house, or living in a kutcha house.',
    whoHi: 'बेघर या कच्चे घर में रहने वाले ग्रामीण परिवार।',
    applyEn: '',
    applyHi: '',
    link: 'https://pmayg.dord.gov.in/',
  }),
  scheme({
    id: 'abua-awas',
    nameEn: 'Abua Awas Yojana',
    nameHi: 'अबुआ आवास योजना',
    level: 'STATE',
    category: 'HOUSING',
    benefitEn: 'A three-room pucca house with a kitchen',
    benefitHi: 'रसोई के साथ तीन कमरों का पक्का घर',
    whoEn: 'Jharkhand families without a pucca house.',
    whoHi: 'झारखंड के परिवार जिनके पास पक्का घर नहीं है।',
    applyEn: 'Ask the Mukhiya or the block office.',
    applyHi: 'मुखिया या प्रखंड कार्यालय से संपर्क करें।',
    link: 'https://aay.jharkhand.gov.in/',
  }),
  scheme({
    id: 'sarvajan-pension',
    nameEn: 'Sarvajan Pension Yojana',
    nameHi: 'सर्वजन पेंशन योजना',
    level: 'STATE',
    category: 'PENSION',
    benefitEn: '₹1,000 every month',
    benefitHi: 'हर महीने ₹1,000',
    whoEn: 'Older people, widows and people with disabilities.',
    whoHi: 'बुज़ुर्ग, विधवा महिलाएँ और दिव्यांग।',
    applyEn: '',
    applyHi: '',
    link: 'https://jharsewa.jharkhand.gov.in/',
  }),
  scheme({
    id: 'vb-g-ram-g',
    nameEn: 'VB-G RAM G (rural job guarantee)',
    nameHi: 'वीबी-जी राम जी (ग्रामीण रोज़गार गारंटी)',
    level: 'CENTRAL',
    category: 'WORK',
    benefitEn: '125 days of paid work a year',
    benefitHi: 'साल में 125 दिन का मज़दूरी रोज़गार',
    whoEn: 'Rural households whose adults offer to do unskilled work.',
    whoHi: 'ग्रामीण परिवार जिनके वयस्क अकुशल काम करने को तैयार हैं।',
    applyEn: '',
    applyHi: '',
    link: 'https://vbgramg.dord.gov.in/',
  }),
  scheme({
    id: 'pm-vishwakarma',
    nameEn: 'PM Vishwakarma',
    nameHi: 'पीएम विश्वकर्मा',
    level: 'CENTRAL',
    category: 'WORK',
    benefitEn: 'Training, ₹15,000 for tools, and loans up to ₹3 lakh at 5% interest',
    benefitHi: 'प्रशिक्षण, औज़ार के लिए ₹15,000 और 5% ब्याज पर ₹3 लाख तक का ऋण',
    whoEn: 'Artisans aged 18 or above in 18 traditional trades.',
    whoHi: '18 पारंपरिक कामों के 18 वर्ष या उससे अधिक उम्र के कारीगर।',
    applyEn: '',
    applyHi: '',
    link: 'https://pmvishwakarma.gov.in/',
  }),
  scheme({
    id: 'pm-matru-vandana',
    nameEn: 'PM Matru Vandana Yojana',
    nameHi: 'पीएम मातृ वंदना योजना',
    level: 'CENTRAL',
    category: 'WOMEN',
    benefitEn: '₹5,000 for the first child, ₹6,000 if the second child is a girl',
    benefitHi: 'पहले बच्चे पर ₹5,000, दूसरी संतान बेटी होने पर ₹6,000',
    whoEn: 'Pregnant women and new mothers from low-income families.',
    whoHi: 'कम आय वाले परिवारों की गर्भवती और धात्री महिलाएँ।',
    applyEn: 'Ask at the Anganwadi centre.',
    applyHi: 'आंगनवाड़ी केंद्र से संपर्क करें।',
    link: 'https://pmmvy.wcd.gov.in/',
  }),
  scheme({
    id: 'pm-surya-ghar',
    nameEn: 'PM Surya Ghar: Muft Bijli Yojana',
    nameHi: 'पीएम सूर्य घर: मुफ़्त बिजली योजना',
    level: 'CENTRAL',
    category: 'ENERGY',
    benefitEn: 'Up to ₹78,000 off a rooftop solar system',
    benefitHi: 'छत पर सोलर लगाने पर ₹78,000 तक की सहायता',
    whoEn: 'Homes with their own roof and an electricity connection.',
    whoHi: 'अपनी छत और बिजली कनेक्शन वाले घर।',
    applyEn: '',
    applyHi: '',
    link: 'https://pmsuryaghar.gov.in/',
  }),
];

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '');
const oneOf = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T =>
  allowed.includes(value as T) ? (value as T) : fallback;

/** Only a full https address is ever turned into a link. */
export function isOfficialLink(value: string): boolean {
  if (!value.startsWith('https://')) return false;
  try {
    return new URL(value).hostname.includes('.');
  } catch {
    return false;
  }
}

/** Reads the saved list. Nothing saved yet gives the starting list; a saved empty list stays empty. */
export function parseGovSchemes(value: unknown): GovScheme[] {
  if (!Array.isArray(value)) return [...DEFAULT_GOV_SCHEMES];
  return value.flatMap((raw): GovScheme[] => {
    if (!raw || typeof raw !== 'object') return [];
    const row = raw as Record<string, unknown>;
    const id = text(row.id);
    const nameEn = text(row.nameEn);
    if (!id || !nameEn) return [];
    const link = text(row.link);
    return [
      {
        id,
        nameEn,
        nameHi: text(row.nameHi),
        level: oneOf(row.level, SCHEME_LEVELS, 'STATE'),
        category: oneOf(row.category, SCHEME_CATEGORIES, 'OTHER'),
        benefitEn: text(row.benefitEn),
        benefitHi: text(row.benefitHi),
        whoEn: text(row.whoEn),
        whoHi: text(row.whoHi),
        applyEn: text(row.applyEn),
        applyHi: text(row.applyHi),
        link: isOfficialLink(link) ? link : '',
        isPublished: row.isPublished !== false,
        updatedAt: text(row.updatedAt),
      },
    ];
  });
}

/** Moves one scheme up or down by one place. */
export function moveScheme(list: readonly GovScheme[], id: string, step: -1 | 1): GovScheme[] {
  const from = list.findIndex((s) => s.id === id);
  const to = from + step;
  if (from < 0 || to < 0 || to >= list.length) return [...list];
  const without = list.filter((s) => s.id !== id);
  return [...without.slice(0, to), list[from], ...without.slice(to)];
}
