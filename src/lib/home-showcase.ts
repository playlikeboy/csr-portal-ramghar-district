import {SCRAPED_PARTNER_LOGOS, type ScrapedPartnerLogo} from '@/lib/partner-logos';

export const PARTNER_PORTALS_SETTING_KEY = 'home_partner_portals';
export const TOKRIE_SHOWCASE_SETTING_KEY = 'home_tokrie_showcase';

export interface PartnerPortalItem {
  id: string;
  name: string;
  logoSrc: string;
  logoStorageKey: string | null;
  logoMimeType: string | null;
  subtitleEn: string;
  subtitleHi: string;
  href: string;
  external: boolean;
  isPublished: boolean;
  sortOrder: number;
}

export interface TokrieCategoryLink {
  id: string;
  labelEn: string;
  labelHi: string;
  href: string;
}

export interface TokrieShowcaseContent {
  enabled: boolean;
  eyebrowEn: string;
  eyebrowHi: string;
  titleEn: string;
  titleHi: string;
  siteUrl: string;
  siteLabel: string;
  heroSrc: string;
  heroStorageKey: string | null;
  heroMimeType: string | null;
  logoSrc: string;
  logoStorageKey: string | null;
  logoMimeType: string | null;
  overlayTitleEn: string;
  overlayTitleHi: string;
  overlayLeadEn: string;
  overlayLeadHi: string;
  badgeEn: string;
  badgeHi: string;
  headingEn: string;
  headingHi: string;
  bodyEn: string;
  bodyHi: string;
  shopHref: string;
  shopLabelEn: string;
  shopLabelHi: string;
  sellersHref: string;
  sellersLabelEn: string;
  sellersLabelHi: string;
  categories: TokrieCategoryLink[];
}

export function defaultPartnerPortals(): PartnerPortalItem[] {
  return SCRAPED_PARTNER_LOGOS.map((item, index) => fromScraped(item, index));
}

function fromScraped(item: ScrapedPartnerLogo, index: number): PartnerPortalItem {
  return {
    id: item.id,
    name: item.name,
    logoSrc: item.logoSrc,
    logoStorageKey: null,
    logoMimeType: null,
    subtitleEn: item.subtitleEn,
    subtitleHi: item.subtitleHi,
    href: item.href,
    external: Boolean(item.external),
    isPublished: true,
    sortOrder: index + 1,
  };
}

export const DEFAULT_TOKRIE_SHOWCASE: TokrieShowcaseContent = {
  enabled: true,
  eyebrowEn: 'District Marketplace · Made in Ramgarh',
  eyebrowHi: 'रामगढ़ का अपना लोकल बाज़ार',
  titleEn: 'Ramgarh की Tokrie — Get Authentic Local Products',
  titleHi: 'रामगढ़ की टोकरी — स्थानीय उत्पाद प्राप्त करें',
  siteUrl: 'https://tokrie.in/',
  siteLabel: 'tokrie.in',
  heroSrc: '/tokrie/hero-bazaar.jpg',
  heroStorageKey: null,
  heroMimeType: null,
  logoSrc: '/tokrie/tokrie-logo.png',
  logoStorageKey: null,
  logoMimeType: null,
  overlayTitleEn: 'Ramgarh की Tokrie · Made in Ramgarh. Found on Tokrie.',
  overlayTitleHi: 'Ramgarh की Tokrie · रामगढ़ का अपना लोकल बाज़ार',
  overlayLeadEn: 'Direct from local artisans, SHGs, weavers, and farmers across all 6 blocks of Ramgarh',
  overlayLeadHi: 'रामगढ़ ज़िले के सभी 6 प्रखंडों के कारीगरों, किसानों और महिला समूहों के उत्पाद',
  badgeEn: 'Vocal for Local · District Livelihoods',
  badgeHi: 'वोकल फॉर लोकल · ज़िला आजीविका',
  headingEn: 'Discover the Taste and Treasures of Ramgarh District',
  headingHi: 'रामगढ़ के कारीगरों, किसानों और उद्यमियों से सीधे जुड़ें',
  bodyEn: 'Explore foods, native millets, pickles, bamboo crafts, handloom weaves, brassware, and earthen pottery crafted across Ramgarh.',
  bodyHi: 'खाद्य सामग्री, बाजरा, पारंपरिक व्यंजन, बाँस हस्तशिल्प, हथकरघा वस्त्र और वन उपज सीधे टोकरी पोर्टल से मँगवाएँ।',
  shopHref: 'https://tokrie.in/shop',
  shopLabelEn: 'Get Ramgarh Products',
  shopLabelHi: 'टोकरी पर उत्पाद खरीदें',
  sellersHref: 'https://tokrie.in/sellers',
  sellersLabelEn: 'Local Sellers',
  sellersLabelHi: 'स्थानीय विक्रेता देखें',
  categories: [
    {id: 'handicrafts', labelEn: 'Handicrafts & Bamboo', labelHi: 'हस्तशिल्प एवं बाँस', href: 'https://tokrie.in/categories/handicrafts-and-handmade-products'},
    {id: 'food', labelEn: 'Food & Groceries', labelHi: 'खाद्य एवं किराना', href: 'https://tokrie.in/categories/food-and-groceries'},
    {id: 'forest', labelEn: 'Forest & Natural', labelHi: 'वन एवं प्राकृतिक उत्पाद', href: 'https://tokrie.in/categories/forest-and-natural-products'},
    {id: 'clothing', labelEn: 'Clothing & Textiles', labelHi: 'वस्त्र एवं हथकरघा', href: 'https://tokrie.in/categories/clothing-and-textiles'},
  ],
};

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asBool(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function asNullableString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value : null;
}

export function parsePartnerPortals(value: unknown): PartnerPortalItem[] {
  if (!Array.isArray(value)) return defaultPartnerPortals();
  const items = value
    .map((raw, index) => {
      if (!raw || typeof raw !== 'object') return null;
      const row = raw as Record<string, unknown>;
      const id = asString(row.id).trim();
      const name = asString(row.name).trim();
      if (!id || !name) return null;
      const logoStorageKey = asNullableString(row.logoStorageKey);
      return {
        id,
        name,
        logoSrc: logoStorageKey ? `/api/home-assets/partner/${encodeURIComponent(id)}` : asString(row.logoSrc, '/logo.png'),
        logoStorageKey,
        logoMimeType: asNullableString(row.logoMimeType),
        subtitleEn: asString(row.subtitleEn),
        subtitleHi: asString(row.subtitleHi),
        href: asString(row.href, '/partners'),
        external: asBool(row.external, false),
        isPublished: asBool(row.isPublished, true),
        sortOrder: typeof row.sortOrder === 'number' ? row.sortOrder : index + 1,
      } satisfies PartnerPortalItem;
    })
    .filter((item): item is PartnerPortalItem => Boolean(item))
    .sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name));
  return items;
}

export function parseTokrieShowcase(value: unknown): TokrieShowcaseContent {
  if (!value || typeof value !== 'object') return DEFAULT_TOKRIE_SHOWCASE;
  const row = value as Record<string, unknown>;
  const fallback = DEFAULT_TOKRIE_SHOWCASE;
  const heroStorageKey = asNullableString(row.heroStorageKey);
  const logoStorageKey = asNullableString(row.logoStorageKey);
  const categories = Array.isArray(row.categories)
    ? row.categories
        .map((raw, index) => {
          if (!raw || typeof raw !== 'object') return null;
          const cat = raw as Record<string, unknown>;
          const labelEn = asString(cat.labelEn).trim();
          const href = asString(cat.href).trim();
          if (!labelEn || !href) return null;
          return {
            id: asString(cat.id, `cat-${index + 1}`),
            labelEn,
            labelHi: asString(cat.labelHi, labelEn),
            href,
          } satisfies TokrieCategoryLink;
        })
        .filter((item): item is TokrieCategoryLink => Boolean(item))
    : fallback.categories;

  return {
    enabled: asBool(row.enabled, true),
    eyebrowEn: asString(row.eyebrowEn, fallback.eyebrowEn),
    eyebrowHi: asString(row.eyebrowHi, fallback.eyebrowHi),
    titleEn: asString(row.titleEn, fallback.titleEn),
    titleHi: asString(row.titleHi, fallback.titleHi),
    siteUrl: asString(row.siteUrl, fallback.siteUrl),
    siteLabel: asString(row.siteLabel, fallback.siteLabel),
    heroSrc: heroStorageKey ? '/api/home-assets/tokrie/hero' : asString(row.heroSrc, fallback.heroSrc),
    heroStorageKey,
    heroMimeType: asNullableString(row.heroMimeType),
    logoSrc: logoStorageKey ? '/api/home-assets/tokrie/logo' : asString(row.logoSrc, fallback.logoSrc),
    logoStorageKey,
    logoMimeType: asNullableString(row.logoMimeType),
    overlayTitleEn: asString(row.overlayTitleEn, fallback.overlayTitleEn),
    overlayTitleHi: asString(row.overlayTitleHi, fallback.overlayTitleHi),
    overlayLeadEn: asString(row.overlayLeadEn, fallback.overlayLeadEn),
    overlayLeadHi: asString(row.overlayLeadHi, fallback.overlayLeadHi),
    badgeEn: asString(row.badgeEn, fallback.badgeEn),
    badgeHi: asString(row.badgeHi, fallback.badgeHi),
    headingEn: asString(row.headingEn, fallback.headingEn),
    headingHi: asString(row.headingHi, fallback.headingHi),
    bodyEn: asString(row.bodyEn, fallback.bodyEn),
    bodyHi: asString(row.bodyHi, fallback.bodyHi),
    shopHref: asString(row.shopHref, fallback.shopHref),
    shopLabelEn: asString(row.shopLabelEn, fallback.shopLabelEn),
    shopLabelHi: asString(row.shopLabelHi, fallback.shopLabelHi),
    sellersHref: asString(row.sellersHref, fallback.sellersHref),
    sellersLabelEn: asString(row.sellersLabelEn, fallback.sellersLabelEn),
    sellersLabelHi: asString(row.sellersLabelHi, fallback.sellersLabelHi),
    categories,
  };
}

export function isExternalHref(href: string): boolean {
  return /^https?:\/\//i.test(href);
}
