'use client';

import {RiArrowRightUpLine, RiExternalLinkLine, RiShoppingBag3Line, RiStore2Line} from '@remixicon/react';
import type {Locale} from '@/lib/i18n/config';
import {useLocale} from '@/lib/i18n/client';

const TOKRIE_BASE_URL = 'https://tokrie.in/' as const;

interface TokrieCategoryLink {
  readonly labelEn: string;
  readonly labelHi: string;
  readonly href: string;
}

/**
 * Immutable Tokrie Ramgarh showcase links.
 * Locked directly in source code so portal administrators cannot alter brand banners or links.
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

/**
 * Full-width immutable showcase banner for Tokrie Ramgarh (https://tokrie.in/).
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
      </div>
    </section>
  );
}
