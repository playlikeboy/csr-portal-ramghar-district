import type {Metadata} from 'next';
import Link from 'next/link';
import {notFound} from 'next/navigation';
import {
  RiArrowLeftLine,
  RiArrowRightUpLine,
  RiAttachment2,
  RiCalendarLine,
  RiDownloadLine,
  RiExternalLinkLine,
  RiFilePdfLine,
} from '@remixicon/react';
import {Band} from '@/components/public/blocks';
import {ShareButton} from '@/components/public/share-button';
import {JsonLd} from '@/components/seo/json-ld';
import {ButtonLink} from '@/components/base/buttons/button';
import {PageHeader, PortalPanel, ToneChip} from '@/components/ui/common';
import {formatDate} from '@/lib/format';
import {getLocale, getT} from '@/lib/i18n/server';
import {NEWS_CATEGORY_META} from '@/lib/news-categories';
import {breadcrumbJsonLd, buildPageMetadata, newsArticleJsonLd} from '@/lib/seo';
import {getPublicNews, getPublicNewsById, type PublicNewsRecord} from '@/server/services/portal-content';

type NewsText = Pick<PublicNewsRecord, 'title' | 'summary' | 'body'>;

/** The article in English and in Hindi. Hindi is null when the item has none. */
function newsVersions(item: PublicNewsRecord): {en: NewsText; hi: NewsText | null} {
  const hasHindi = Boolean(item.titleHi || item.summaryHi || item.bodyHi);
  return {
    en: {title: item.title, summary: item.summary, body: item.body},
    hi: hasHindi ? {title: item.titleHi || item.title, summary: item.summaryHi || item.summary, body: item.bodyHi} : null,
  };
}

function formatFileSize(bytes: number | null): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export async function generateMetadata({params}: {params: Promise<{id: string}>}): Promise<Metadata> {
  const {id} = await params;
  const [item, locale] = await Promise.all([getPublicNewsById(id), getLocale()]);
  if (!item) return {title: locale === 'hi' ? 'समाचार नहीं मिला' : 'News item not found'};
  const versions = newsVersions(item);
  const text = (locale === 'hi' && versions.hi) || versions.en;
  return buildPageMetadata({
    path: `/news/${item.id}`,
    title: text.title,
    description: text.summary.slice(0, 190),
    locale,
    ogType: 'article',
  });
}

export default async function NewsDetailPage({params}: {params: Promise<{id: string}>}) {
  const {id} = await params;
  const [item, allNews, locale, t] = await Promise.all([getPublicNewsById(id), getPublicNews(), getLocale(), getT()]);
  if (!item) notFound();

  const isHi = locale === 'hi';
  const versions = newsVersions(item);
  const isShowingHindi = isHi && versions.hi !== null;
  const text = (isHi && versions.hi) || versions.en;
  const other = isShowingHindi ? versions.en : versions.hi;
  const newsTitle = isHi ? 'समाचार एवं अपडेट' : 'News & Updates';
  const catMeta = NEWS_CATEGORY_META[item.category] ?? NEWS_CATEGORY_META.UPDATE;
  const category = isHi ? catMeta.hi : catMeta.en;
  const recent = allNews.filter((n) => n.id !== item.id).slice(0, 5);
  const isPdf = Boolean(
    item.attachmentSrc &&
      (item.attachmentMimeType === 'application/pdf' ||
        /\.pdf(\?|$)/i.test(item.attachmentFileName ?? '') ||
        /\.pdf(\?|$)/i.test(item.attachmentSrc)),
  );
  const isImageAtt = Boolean(item.attachmentSrc && item.attachmentMimeType?.startsWith('image/'));
  const downloadHref =
    item.attachmentSrc && item.attachmentSrc.startsWith('/api/news/')
      ? `${item.attachmentSrc}${item.attachmentSrc.includes('?') ? '&' : '?'}download=1`
      : item.attachmentSrc;
  const isExternalLink = Boolean(item.linkUrl && /^https?:\/\//i.test(item.linkUrl));
  const isInternalLink = Boolean(item.linkUrl && item.linkUrl.startsWith('/'));

  return (
    <Band>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            {name: t.common.home, path: '/'},
            {name: newsTitle, path: '/news'},
            {name: text.title},
          ]),
          newsArticleJsonLd({
            id: item.id,
            title: text.title,
            description: text.summary,
            datePublished: item.publishedDate,
            inLanguage: isShowingHindi ? 'hi-IN' : 'en-IN',
          }),
        ]}
      />

      <PageHeader
        eyebrow={
          <div className="flex flex-wrap items-center gap-2 pb-1">
            <ToneChip tone={catMeta.tone} label={category} />
            {item.isPinned ? <ToneChip tone="warning" label={isHi ? 'पिन किया हुआ' : 'Pinned'} /> : null}
            {item.referenceCode ? <span className="font-mono text-caption-1-medium text-text-tertiary">{item.referenceCode}</span> : null}
          </div>
        }
        title={text.title}
        description={`${isHi ? 'प्रकाशित' : 'Published'} ${formatDate(item.publishedDate)}${item.referenceCode ? ` · ${isHi ? 'संदर्भ' : 'Ref'}: ${item.referenceCode}` : ''}`}
        breadcrumbs={[
          {label: t.common.home, href: '/'},
          {label: newsTitle, href: '/news'},
          {label: item.referenceCode || category},
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <ShareButton />
            <ButtonLink href="/news" variant="secondary" size="small" leadingIcon={RiArrowLeftLine}>
              {isHi ? 'सभी समाचार' : 'All News'}
            </ButtonLink>
          </div>
        }
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <article className="flex flex-col gap-5 lg:col-span-8">
          {item.photoSrc ? (
            <div className="overflow-hidden border border-border-button-default bg-background-secondary-default">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.photoSrc} alt={text.title} className="max-h-[480px] w-full object-cover" />
            </div>
          ) : null}

          <PortalPanel title={isHi ? 'सारांश और पूरा विवरण' : 'Summary & Full Details'}>
            <div className="flex flex-col gap-4">
              <p className="border-s-2 border-portal-active bg-portal-surface-tint px-4 py-3 text-body-medium text-text-primary">
                {text.summary}
              </p>

              {text.body ? (
                <div className="whitespace-pre-line text-body-regular leading-relaxed text-text-secondary">
                  {text.body}
                </div>
              ) : null}

              {other ? (
                <div lang={isShowingHindi ? 'en' : 'hi'} className="mt-2 flex flex-col gap-2 border-t border-separator-border pt-4">
                  <span className="text-caption-1-semibold uppercase tracking-wide text-text-tertiary">
                    {isShowingHindi ? 'English version' : 'हिन्दी संस्करण'}
                  </span>
                  <h3 className="text-headline-medium font-semibold text-text-primary">{other.title}</h3>
                  <p className="text-body-2-medium text-text-secondary">{other.summary}</p>
                  {other.body ? (
                    <div className="whitespace-pre-line text-body-2-regular leading-relaxed text-text-secondary">{other.body}</div>
                  ) : null}
                </div>
              ) : null}

              {item.linkUrl && (isExternalLink || isInternalLink) ? (
                <div className="border-t border-separator-border pt-3">
                  {isExternalLink ? (
                    <a
                      href={item.linkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 bg-portal-active px-4 py-2 text-body-2-semibold text-portal-navy-foreground hover:opacity-90"
                    >
                      <span>{isHi ? 'संबंधित लिंक खोलें' : 'Open Related Link'}</span>
                      <RiExternalLinkLine className="size-4" aria-hidden="true" />
                    </a>
                  ) : (
                    <ButtonLink href={item.linkUrl} variant="primary" size="small" trailingIcon={RiArrowRightUpLine}>
                      {isHi ? 'संबंधित पेज पर जाएँ' : 'Go to Related Section'}
                    </ButtonLink>
                  )}
                </div>
              ) : null}
            </div>
          </PortalPanel>

          {item.attachmentSrc ? (
            <PortalPanel
              title={
                <span className="inline-flex items-center gap-2">
                  {isPdf ? <RiFilePdfLine className="size-4.5" aria-hidden="true" /> : <RiAttachment2 className="size-4.5" aria-hidden="true" />}
                  <span>{item.attachmentFileName || (isHi ? 'संलग्न दस्तावेज़' : 'Attached Document')}</span>
                </span>
              }
              subtitle={item.attachmentSizeBytes ? `${isHi ? 'आकार' : 'Size'}: ${formatFileSize(item.attachmentSizeBytes)}` : undefined}
              action={
                <div className="flex items-center gap-2">
                  <a
                    href={item.attachmentSrc}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 border border-white/30 bg-white/10 px-2.5 py-1 text-caption-1-semibold text-white hover:bg-white/20"
                  >
                    <RiExternalLinkLine className="size-3.5" aria-hidden="true" />
                    <span>{isHi ? 'खोलें' : 'Open'}</span>
                  </a>
                  {downloadHref ? (
                    <a
                      href={downloadHref}
                      download={item.attachmentFileName ?? undefined}
                      className="inline-flex items-center gap-1 bg-portal-active px-2.5 py-1 text-caption-1-semibold text-white hover:opacity-90"
                    >
                      <RiDownloadLine className="size-3.5" aria-hidden="true" />
                      <span>{isHi ? 'डाउनलोड' : 'Download'}</span>
                    </a>
                  ) : null}
                </div>
              }
            >
              {isPdf ? (
                <iframe
                  src={item.attachmentSrc}
                  title={item.attachmentFileName || text.title}
                  className="h-[580px] w-full border border-separator-border bg-white"
                />
              ) : isImageAtt ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.attachmentSrc}
                  alt={item.attachmentFileName || text.title}
                  className="max-h-[560px] w-full object-contain"
                />
              ) : (
                <p className="text-body-2-regular text-text-secondary">
                  {isHi ? 'दस्तावेज़ देखने के लिए ऊपर दिए बटन से खोलें या डाउनलोड करें।' : 'Use the Open or Download button above to inspect this attached document.'}
                </p>
              )}
            </PortalPanel>
          ) : null}
        </article>

        <aside className="flex flex-col gap-4 lg:col-span-4">
          <PortalPanel title={isHi ? 'सूचना का विवरण' : 'Notice details'} padding="sm">
            <dl className="divide-y divide-separator-border text-body-2-regular">
              <div className="flex justify-between gap-3 py-2">
                <dt className="text-text-tertiary">{isHi ? 'श्रेणी' : 'Category'}</dt>
                <dd className="font-medium text-text-primary">{category}</dd>
              </div>
              <div className="flex justify-between gap-3 py-2">
                <dt className="text-text-tertiary">{isHi ? 'प्रकाशित' : 'Published'}</dt>
                <dd className="font-mono text-text-primary">{formatDate(item.publishedDate)}</dd>
              </div>
              {item.referenceCode ? (
                <div className="flex justify-between gap-3 py-2">
                  <dt className="text-text-tertiary">{isHi ? 'संदर्भ' : 'Reference'}</dt>
                  <dd className="font-mono text-text-primary">{item.referenceCode}</dd>
                </div>
              ) : null}
            </dl>
          </PortalPanel>

          {recent.length > 0 ? (
            <PortalPanel title={isHi ? 'और समाचार' : 'More News & Updates'} padding="sm">
              <ul className="divide-y divide-separator-border">
                {recent.map((r) => (
                  <li key={r.id} className="py-2.5 first:pt-1 last:pb-1">
                    <Link href={`/news/${r.id}`} className="group flex flex-col gap-1">
                      <span className="line-clamp-2 text-body-2-semibold text-text-primary group-hover:text-portal-active group-hover:underline">
                        {(isHi && r.titleHi) || r.title}
                      </span>
                      <span className="inline-flex items-center gap-1 text-caption-1-regular text-text-tertiary tabular-nums">
                        <RiCalendarLine className="size-3" aria-hidden="true" />
                        <span>{formatDate(r.publishedDate)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </PortalPanel>
          ) : null}
        </aside>
      </div>
    </Band>
  );
}
