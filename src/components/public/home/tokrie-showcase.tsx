'use client';

import type {ReactNode} from 'react';
import {RiArrowRightUpLine, RiExternalLinkLine, RiShoppingBag3Line, RiStore2Line} from '@remixicon/react';
import type {Locale} from '@/lib/i18n/config';
import {useLocale} from '@/lib/i18n/client';
import {isExternalHref, type TokrieShowcaseContent} from '@/lib/home-showcase';

function ShowcaseLink({
  href,
  className,
  children,
}: {
  href: string;
  className: string;
  children: ReactNode;
}) {
  const external = isExternalHref(href);
  return (
    <a
      href={href}
      {...(external ? {target: '_blank', rel: 'noopener noreferrer'} : {})}
      className={className}
    >
      {children}
    </a>
  );
}

export function TokrieShowcase({
  locale: propLocale,
  content,
}: {
  locale: Locale;
  content: TokrieShowcaseContent;
}) {
  const ctxLocale = useLocale();
  const isHi = (ctxLocale || propLocale) === 'hi';
  if (!content.enabled) return null;

  return (
    <section
      id="tokrie-ramgarh"
      aria-labelledby="tokrie-showcase-title"
      className="border-t border-separator-border bg-portal-surface-tint py-10"
    >
      <div className="reveal-on-scroll mx-auto flex w-full max-w-[1280px] flex-col gap-6 px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-button-default pb-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex size-8 items-center justify-center bg-portal-navy text-portal-navy-foreground">
              <RiStore2Line className="size-4" aria-hidden="true" />
            </span>
            <div className="flex flex-col">
              <span className="text-caption-1-semibold uppercase tracking-wider text-portal-active">
                {isHi ? content.eyebrowHi : content.eyebrowEn}
              </span>
              <h2 id="tokrie-showcase-title" className="text-title-2-semibold text-text-primary">
                {isHi ? content.titleHi : content.titleEn}
              </h2>
            </div>
          </div>

          <ShowcaseLink
            href={content.siteUrl}
            className="inline-flex items-center gap-1.5 border border-portal-active bg-background-primary-default px-3.5 py-2 text-body-2-semibold text-portal-active outline-none transition-colors hover:bg-portal-active hover:text-portal-navy-foreground focus-visible:ring-2 focus-visible:ring-border-focus-ring"
          >
            <span>{content.siteLabel}</span>
            <RiExternalLinkLine className="size-4" aria-hidden="true" />
          </ShowcaseLink>
        </div>

        <div className="grid grid-cols-1 border border-border-button-default bg-background-primary-default lg:grid-cols-12">
          <div className="relative min-h-[260px] overflow-hidden bg-background-secondary-default sm:min-h-[320px] lg:col-span-7">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={content.heroSrc}
              alt={isHi ? content.overlayTitleHi : content.overlayTitleEn}
              className="size-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 flex items-center gap-3.5 border-t border-white/15 bg-portal-navy/95 px-4 py-3 text-portal-navy-foreground sm:px-5">
              <div className="flex size-12 shrink-0 items-center justify-center border border-separator-border bg-portal-logo-surface p-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={content.logoSrc} alt="" className="size-full object-contain" />
              </div>
              <div className="flex min-w-0 flex-col">
                <span className="text-body-semibold text-portal-navy-foreground">
                  {isHi ? content.overlayTitleHi : content.overlayTitleEn}
                </span>
                <span className="truncate text-caption-1-regular text-portal-navy-foreground/80">
                  {isHi ? content.overlayLeadHi : content.overlayLeadEn}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-5 bg-portal-navy p-5 text-portal-navy-foreground sm:p-7 lg:col-span-5">
            <div className="flex flex-col gap-3">
              <span className="w-fit border border-white/25 bg-white/10 px-2.5 py-1 text-caption-1-semibold uppercase tracking-wider text-portal-navy-foreground">
                {isHi ? content.badgeHi : content.badgeEn}
              </span>
              <h3 className="text-title-2-semibold text-portal-navy-foreground">
                {isHi ? content.headingHi : content.headingEn}
              </h3>
              <p className="text-body-regular text-portal-navy-foreground/85">
                {isHi ? content.bodyHi : content.bodyEn}
              </p>

              <div className="flex flex-wrap gap-2 pt-1">
                {content.categories.map((cat) => (
                  <ShowcaseLink
                    key={cat.id}
                    href={cat.href}
                    className="inline-flex items-center gap-1 border border-white/20 bg-white/10 px-2.5 py-1 text-caption-1-medium text-portal-navy-foreground transition-colors hover:border-portal-active hover:bg-portal-active"
                  >
                    <span>{isHi ? cat.labelHi : cat.labelEn}</span>
                  </ShowcaseLink>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 border-t border-white/15 pt-4">
              <ShowcaseLink
                href={content.shopHref}
                className="inline-flex items-center gap-2 bg-portal-active px-4 py-2.5 text-body-2-semibold text-portal-navy-foreground outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-border-focus-ring"
              >
                <RiShoppingBag3Line className="size-4" aria-hidden="true" />
                <span>{isHi ? content.shopLabelHi : content.shopLabelEn}</span>
                <RiArrowRightUpLine className="size-4" aria-hidden="true" />
              </ShowcaseLink>
              <ShowcaseLink
                href={content.sellersHref}
                className="inline-flex items-center gap-1.5 border border-white/30 bg-white/10 px-3.5 py-2.5 text-body-2-medium text-portal-navy-foreground outline-none transition-colors hover:bg-white/20 focus-visible:ring-2 focus-visible:ring-border-focus-ring"
              >
                <span>{isHi ? content.sellersLabelHi : content.sellersLabelEn}</span>
                <RiExternalLinkLine className="size-3.5" aria-hidden="true" />
              </ShowcaseLink>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
