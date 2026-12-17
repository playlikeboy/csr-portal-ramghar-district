'use client';

import {RiArrowRightUpLine, RiExternalLinkLine, RiShoppingBag3Line, RiStore2Line} from '@remixicon/react';
import {ProgressiveImage} from '@/components/ui/progressive-image';
import type {Locale} from '@/lib/i18n/config';
import {useLocale} from '@/lib/i18n/client';

const TOKRIE_BASE_URL = 'https://tokrie.in/' as const;

interface TokrieProductItem {
  readonly id: string;
  readonly imageSrc: string;
  readonly nameEn: string;
  readonly nameHi: string;
  readonly categoryEn: string;
  readonly categoryHi: string;
  readonly originEn: string;
  readonly originHi: string;
  readonly href: string;
}

interface TokrieCategoryLink {
  readonly labelEn: string;
  readonly labelHi: string;
  readonly href: string;
}

/**
 * Immutable Tokrie Ramgarh showcase catalog.
 * Locked directly in source code so portal administrators cannot alter brand banners, product imagery, or links.
 */
const TOKRIE_CATEGORIES: readonly TokrieCategoryLink[] = Object.freeze([
  {
    labelEn: 'Handicrafts & Bamboo',
    labelHi: 'हस्तशिल्प एवं बाँस',
    href: 'https://tokrie.in/categories/handicrafts-and-handmade-products',
  },
  {
    labelEn: 'Food & Groceries',
    labelHi: 'खाद्य एवं किराना',
    href: 'https://tokrie.in/categories/food-and-groceries',
  },
  {
    labelEn: 'Forest & Natural',
    labelHi: 'वन एवं प्राकृतिक उत्पाद',
    href: 'https://tokrie.in/categories/forest-and-natural-products',
  },
  {
    labelEn: 'Clothing & Textiles',
    labelHi: 'वस्त्र एवं हथकरघा',
    href: 'https://tokrie.in/categories/clothing-and-textiles',
  },
]);

const TOKRIE_PRODUCTS: readonly TokrieProductItem[] = Object.freeze([
  {
    id: 'pantry-gift-tokri',
    imageSrc: '/tokrie/pantry-gift-tokri.jpg',
    nameEn: 'Ramgarh Pantry Staples Gift Tokri',
    nameHi: 'रामगढ़ पैंट्री उपहार टोकरी',
    categoryEn: 'Food & Groceries',
    categoryHi: 'खाद्य एवं किराना',
    originEn: 'Curated local pulses, spices & grains',
    originHi: 'स्थानीय दालें, मसाले एवं अनाज संग्रह',
    href: 'https://tokrie.in/categories/food-and-groceries',
  },
  {
    id: 'bamboo-tray',
    imageSrc: '/tokrie/bamboo-tray.jpg',
    nameEn: 'Handwoven Bamboo Basket & Utility Tray',
    nameHi: 'हाथ से बुनी बाँस की टोकरी एवं ट्रे',
    categoryEn: 'Handicrafts & Handmade',
    categoryHi: 'हस्तशिल्प एवं हस्तनिर्मित',
    originEn: 'Woven by Ramgarh village artisans',
    originHi: 'रामगढ़ के ग्रामीण कारीगरों द्वारा निर्मित',
    href: 'https://tokrie.in/categories/handicrafts-and-handmade-products',
  },
  {
    id: 'cotton-gamcha',
    imageSrc: '/tokrie/cotton-gamcha.jpg',
    nameEn: 'Handloom Cotton Traditional Gamcha',
    nameHi: 'हथकरघा सूती पारंपरिक गमछा',
    categoryEn: 'Clothing & Textiles',
    categoryHi: 'वस्त्र एवं हथकरघा',
    originEn: 'Breathable woven cotton & motifs',
    originHi: 'पारंपरिक बुनाई एवं शुद्ध सूती कपड़ा',
    href: 'https://tokrie.in/categories/clothing-and-textiles',
  },
  {
    id: 'brass-diya',
    imageSrc: '/tokrie/brass-diya.jpg',
    nameEn: 'Handcrafted Five-Wick Brass Diya',
    nameHi: 'हस्तनिर्मित पीतल का पंचमुखी दीया',
    categoryEn: 'Home & Lifestyle',
    categoryHi: 'गृह एवं जीवनशैली',
    originEn: 'Traditional metalwork heritage piece',
    originHi: 'पारंपरिक धातु शिल्प कृति',
    href: 'https://tokrie.in/categories/handicrafts-and-handmade-products',
  },
  {
    id: 'mango-pickle',
    imageSrc: '/tokrie/mango-pickle.jpg',
    nameEn: 'Sun-Dried Ramgarh Mango Pickle',
    nameHi: 'धूप में पका रामगढ़ आम का अचार',
    categoryEn: 'Traditional Foods',
    categoryHi: 'पारंपरिक खाद्य',
    originEn: 'Prepared by local women SHG kitchens',
    originHi: 'स्थानीय महिला स्वयं सहायता समूहों द्वारा तैयार',
    href: 'https://tokrie.in/categories/food-and-groceries',
  },
  {
    id: 'ragi-flour',
    imageSrc: '/tokrie/ragi-flour.jpg',
    nameEn: 'Local Harvest Finger Millet (Ragi)',
    nameHi: 'स्थानीय उपज रागी (मड़ुआ) अनाज',
    categoryEn: 'Local Produce & Agri',
    categoryHi: 'स्थानीय उपज एवं कृषि',
    originEn: 'Farm-sourced produce from district growers',
    originHi: 'ज़िले के किसानों से सीधे प्राप्त उपज',
    href: 'https://tokrie.in/shop',
  },
  {
    id: 'thekua',
    imageSrc: '/tokrie/thekua.jpg',
    nameEn: 'Whole-Wheat Jaggery Traditional Thekua',
    nameHi: 'गुड़ और गेहूँ का पारंपरिक ठेकुआ',
    categoryEn: 'Traditional Snacks',
    categoryHi: 'पारंपरिक व्यंजन',
    originEn: 'Festive regional snack crafted locally',
    originHi: 'स्थानीय रसोई में बना पारंपरिक व्यंजन',
    href: 'https://tokrie.in/shop',
  },
  {
    id: 'chai-kulhad',
    imageSrc: '/tokrie/chai-kulhad.jpg',
    nameEn: 'Kiln-Fired Terracotta Chai Kulhad Set',
    nameHi: 'मिट्टी से बने कुल्हड़ चाय सेट',
    categoryEn: 'Local Pottery',
    categoryHi: 'स्थानीय कुम्हारी कला',
    originEn: 'Wheel-thrown eco-friendly clayware',
    originHi: 'कुम्हार कारीगरों द्वारा निर्मित मिट्टी के कुल्हड़',
    href: 'https://tokrie.in/categories/handicrafts-and-handmade-products',
  },
]);

/**
 * Full-width immutable showcase for Tokrie Ramgarh (https://tokrie.in/).
 * Banner artwork, product cards, and editorial copy are locked in code and cannot be edited via admin panels.
 */
export function TokrieShowcase({locale: propLocale}: {locale: Locale}) {
  const ctxLocale = useLocale();
  const isHi = (ctxLocale || propLocale) === 'hi';

  return (
    <section
      id="tokrie-ramgarh"
      aria-labelledby="tokrie-showcase-title"
      className="border-t border-separator-border bg-portal-surface-tint py-10"
    >
      <div className="mx-auto flex w-full max-w-[1280px] flex-col gap-6 px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-button-default pb-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex size-8 items-center justify-center bg-portal-navy text-portal-navy-foreground">
              <RiStore2Line className="size-4" aria-hidden="true" />
            </span>
            <div className="flex flex-col">
              <span className="text-caption-1-semibold uppercase tracking-wider text-portal-active">
                {isHi ? 'रामगढ़ का अपना लोकल बाज़ार' : 'District Marketplace · Made in Ramgarh'}
              </span>
              <h2 id="tokrie-showcase-title" className="text-title-2-semibold text-text-primary">
                {isHi ? 'टोकरी रामगढ़ — स्थानीय उत्पाद प्राप्त करें' : 'Tokrie Ramgarh — Get Authentic Local Products'}
              </h2>
            </div>
          </div>

          <a
            href={TOKRIE_BASE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 border border-portal-active bg-background-primary-default px-3.5 py-2 text-body-2-semibold text-portal-active outline-none transition-colors hover:bg-portal-active hover:text-portal-navy-foreground focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          >
            <span>tokrie.in</span>
            <RiExternalLinkLine className="size-4" aria-hidden="true" />
          </a>
        </div>

        {/* Promotional Hero Banner */}
        <div className="grid grid-cols-1 border border-border-button-default bg-background-primary-default lg:grid-cols-12">
          <div className="relative min-h-[260px] overflow-hidden bg-background-secondary-default sm:min-h-[320px] lg:col-span-7">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/tokrie/hero-bazaar.jpg"
              alt={isHi ? 'टोकरी रामगढ़ स्थानीय उत्पाद बैनर' : 'Tokrie Ramgarh local marketplace products banner'}
              className="size-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 flex items-center gap-3.5 border-t border-white/15 bg-portal-navy/95 px-4 py-3 text-portal-navy-foreground sm:px-5">
              <div className="flex size-12 shrink-0 items-center justify-center border border-separator-border bg-portal-logo-surface p-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/tokrie/tokrie-logo.png" alt="Tokrie Ramgarh" className="size-full object-contain" />
              </div>
              <div className="flex min-w-0 flex-col">
                <span className="text-body-semibold text-portal-navy-foreground">
                  {isHi ? 'Ramgarh की Tokrie · रामगढ़ का अपना लोकल बाज़ार' : 'Tokrie Ramgarh · Made in Ramgarh. Found on Tokrie.'}
                </span>
                <span className="truncate text-caption-1-regular text-portal-navy-foreground/80">
                  {isHi
                    ? 'रामगढ़ ज़िले के सभी 6 प्रखंडों के कारीगरों, किसानों और महिला समूहों के उत्पाद'
                    : 'Direct from local artisans, SHGs, weavers, and farmers across all 6 blocks of Ramgarh'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-5 bg-portal-navy p-5 text-portal-navy-foreground sm:p-7 lg:col-span-5">
            <div className="flex flex-col gap-3">
              <span className="w-fit border border-white/25 bg-white/10 px-2.5 py-1 text-caption-1-semibold uppercase tracking-wider text-portal-navy-foreground">
                {isHi ? 'वोकल फॉर लोकल · ज़िला आजीविका' : 'Vocal for Local · District Livelihoods'}
              </span>
              <h3 className="text-title-2-semibold text-portal-navy-foreground">
                {isHi
                  ? 'रामगढ़ के कारीगरों, किसानों और उद्यमियों से सीधे जुड़ें'
                  : 'Discover the Taste and Treasures of Ramgarh District'}
              </h3>
              <p className="text-body-regular text-portal-navy-foreground/85">
                {isHi
                  ? 'खाद्य सामग्री, बाजरा, पारंपरिक व्यंजन, बाँस हस्तशिल्प, हथकरघा वस्त्र और वन उपज सीधे टोकरी पोर्टल से मँगवाएँ।'
                  : 'Explore foods, native millets, pickles, bamboo crafts, handloom weaves, brassware, and earthen pottery crafted across Ramgarh.'}
              </p>

              <div className="flex flex-wrap gap-2 pt-1">
                {TOKRIE_CATEGORIES.map((cat) => (
                  <a
                    key={cat.href}
                    href={cat.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 border border-white/20 bg-white/10 px-2.5 py-1 text-caption-1-medium text-portal-navy-foreground transition-colors hover:border-portal-active hover:bg-portal-active"
                  >
                    <span>{isHi ? cat.labelHi : cat.labelEn}</span>
                  </a>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 border-t border-white/15 pt-4">
              <a
                href="https://tokrie.in/shop"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-portal-active px-4 py-2.5 text-body-2-semibold text-portal-navy-foreground outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-border-focus-ring"
              >
                <RiShoppingBag3Line className="size-4" aria-hidden="true" />
                <span>{isHi ? 'टोकरी पर उत्पाद खरीदें' : 'Get Ramgarh Products'}</span>
                <RiArrowRightUpLine className="size-4" aria-hidden="true" />
              </a>
              <a
                href="https://tokrie.in/sellers"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 border border-white/30 bg-white/10 px-3.5 py-2.5 text-body-2-medium text-portal-navy-foreground outline-none transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-border-focus-ring"
              >
                <span>{isHi ? 'स्थानीय विक्रेता देखें' : 'Local Sellers'}</span>
                <RiExternalLinkLine className="size-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        {/* 8-Card Locked Product Showcase Grid */}
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-body-semibold uppercase tracking-wide text-text-primary">
              {isHi ? 'टोकरी से चुनिंदा रामगढ़ उत्पाद' : 'Featured Ramgarh Products on Tokrie'}
            </h3>
            <a
              href={TOKRIE_BASE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-caption-1-semibold text-portal-active hover:underline"
            >
              <span>{isHi ? 'पूरा कैटलॉग देखें (tokrie.in)' : 'Browse full bazaar on tokrie.in'}</span>
              <RiArrowRightUpLine className="size-3.5" aria-hidden="true" />
            </a>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {TOKRIE_PRODUCTS.map((item) => (
              <a
                key={item.id}
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex flex-col border border-border-button-default bg-background-primary-default outline-none transition-all duration-200 hover:-translate-y-0.5 hover:border-portal-active hover:shadow-sm focus-visible:ring-2 focus-visible:ring-border-focus-ring"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden border-b border-separator-border bg-background-secondary-default">
                  <ProgressiveImage
                    src={item.imageSrc}
                    alt={isHi ? item.nameHi : item.nameEn}
                    loading="lazy"
                    className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.04]"
                  />
                  <span className="absolute start-0 top-0 border-e border-b border-border-button-default bg-background-primary-default/95 px-2 py-0.5 text-caption-1-semibold text-text-primary">
                    {isHi ? item.categoryHi : item.categoryEn}
                  </span>
                </div>
                <div className="flex flex-1 flex-col justify-between gap-2 p-3.5">
                  <div className="flex flex-col gap-1">
                    <h4 className="text-body-semibold text-text-primary group-hover:text-portal-active">
                      {isHi ? item.nameHi : item.nameEn}
                    </h4>
                    <p className="text-caption-1-regular text-text-secondary">
                      {isHi ? item.originHi : item.originEn}
                    </p>
                  </div>
                  <div className="flex items-center justify-between border-t border-separator-border pt-2 text-caption-1-semibold text-portal-active">
                    <span>{isHi ? 'टोकरी पर देखें' : 'View on Tokrie'}</span>
                    <RiArrowRightUpLine className="size-3.5" aria-hidden="true" />
                  </div>
                </div>
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
