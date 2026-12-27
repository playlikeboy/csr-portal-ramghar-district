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
import {NEWS_CATEGORY_META} from '@/components/public/news-board';
import {ShareButton} from '@/components/public/share-button';
import {JsonLd} from '@/components/seo/json-ld';
import {ButtonLink} from '@/components/base/buttons/button';
import {PageHeader, PortalPanel, ToneChip} from '@/components/ui/common';
import {formatDate} from '@/lib/format';
import {DEFAULT_LOCALE} from '@/lib/i18n/config';
import {getStaticT} from '@/lib/i18n/server';
import {breadcrumbJsonLd, buildPageMetadata, newsArticleJsonLd} from '@/lib/seo';
import {getPublicNews, getPublicNewsById} from '@/server/services/portal-content';

export const revalidate = 300;
export const dynamicParams = true;

function formatFileSize(bytes: number | null): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export async function generateMetadata({params}: {params: Promise<{id: string}>}): Promise<Metadata> {
  const {id} = await params;
  const item = await getPublicNewsById(id);
  if (!item) return {title: 'News item not found'};
  return buildPageMetadata({
    path: `/news/${item.id}`,
    title: item.title,
    description: item.summary.slice(0, 190),
    locale: DEFAULT_LOCALE,
    ogType: 'article',
  });
}

export default async function NewsDetailPage({params}: {params: Promise<{id: string}>}) {
  const {id} = await params;
  const [item, allNews] = await Promise.all([getPublicNewsById(id), getPublicNews()]);
  if (!item) notFound();

  const t = getStaticT(DEFAULT_LOCALE);
  const catMeta = NEWS_CATEGORY_META[item.category] ?? NEWS_CATEGORY_META.UPDATE;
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
            {name: 'News & Updates', path: '/news'},
            {name: item.title},
          ]),
          newsArticleJsonLd({
            id: item.id,
            title: item.title,
            description: item.summary,
            datePublished: item.publishedDate,
            inLanguage: 'en-IN',
          }),
        ]}
      />

      <PageHeader
        eyebrow={
          <div className="flex flex-wrap items-center gap-2 pb-1">
            <ToneChip tone={catMeta.tone} label={catMeta.en} />
            {item.isPinned ? <ToneChip tone="warning" label="Pinned" /> : null}
            {item.referenceCode ? <span className="font-mono text-caption-1-medium text-text-tertiary">{item.referenceCode}</span> : null}
          </div>
        }
        title={item.title}
        description={`Published ${formatDate(item.publishedDate)}${item.referenceCode ? ` · Ref: ${item.referenceCode}` : ''}`}
        breadcrumbs={[
          {label: t.common.home, href: '/'},
          {label: 'News & Updates', href: '/news'},
          {label: item.referenceCode || catMeta.en},
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <ShareButton />
            <ButtonLink href="/news" variant="secondary" size="small" leadingIcon={RiArrowLeftLine}>
              All News
            </ButtonLink>
          </div>
        }
      />

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <article className="flex flex-col gap-5 lg:col-span-8">
          {item.photoSrc ? (
            <div className="overflow-hidden border border-border-button-default bg-background-secondary-default">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.photoSrc} alt={item.title} className="max-h-[480px] w-full object-cover" />
            </div>
          ) : null}

          <PortalPanel title="Summary & Full Details">
            <div className="flex flex-col gap-4">
              <p className="border-s-2 border-portal-active bg-portal-surface-tint px-4 py-3 text-body-medium text-text-primary">
                {item.summary}
              </p>

              {item.body ? (
                <div className="whitespace-pre-line text-body-regular leading-relaxed text-text-secondary">
                  {item.body}
                </div>
              ) : null}

              {item.titleHi || item.summaryHi || item.bodyHi ? (
                <div className="mt-2 flex flex-col gap-2 border-t border-separator-border pt-4">
                  <span className="text-caption-1-semibold uppercase tracking-wide text-text-tertiary">हिन्दी संस्करण / Hindi Version</span>
                  {item.titleHi ? <h3 className="text-headline-medium font-semibold text-text-primary">{item.titleHi}</h3> : null}
                  {item.summaryHi ? <p className="text-body-2-medium text-text-secondary">{item.summaryHi}</p> : null}
                  {item.bodyHi ? (
                    <div className="whitespace-pre-line text-body-2-regular leading-relaxed text-text-secondary">{item.bodyHi}</div>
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
                      <span>Open Related Link</span>
                      <RiExternalLinkLine className="size-4" aria-hidden="true" />
                    </a>
                  ) : (
                    <ButtonLink href={item.linkUrl} variant="primary" size="small" trailingIcon={RiArrowRightUpLine}>
                      Go to Related Section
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
                  <span>{item.attachmentFileName || 'Attached Document'}</span>
                </span>
              }
              subtitle={item.attachmentSizeBytes ? `Size: ${formatFileSize(item.attachmentSizeBytes)}` : undefined}
              action={
                <div className="flex items-center gap-2">
                  <a
                    href={item.attachmentSrc}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 border border-white/30 bg-white/10 px-2.5 py-1 text-caption-1-semibold text-white hover:bg-white/20"
                  >
                    <RiExternalLinkLine className="size-3.5" aria-hidden="true" />
                    <span>Open</span>
                  </a>
                  {downloadHref ? (
                    <a
                      href={downloadHref}
                      download={item.attachmentFileName ?? undefined}
                      className="inline-flex items-center gap-1 bg-portal-active px-2.5 py-1 text-caption-1-semibold text-white hover:opacity-90"
                    >
                      <RiDownloadLine className="size-3.5" aria-hidden="true" />
                      <span>Download</span>
                    </a>
                  ) : null}
                </div>
              }
            >
              {isPdf ? (
                <iframe
                  src={item.attachmentSrc}
                  title={item.attachmentFileName || item.title}
                  className="h-[580px] w-full border border-separator-border bg-white"
                />
              ) : isImageAtt ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.attachmentSrc}
                  alt={item.attachmentFileName || item.title}
                  className="max-h-[560px] w-full object-contain"
                />
              ) : (
                <p className="text-body-2-regular text-text-secondary">
                  Use the Open or Download button above to inspect this attached document.
                </p>
              )}
            </PortalPanel>
          ) : null}
        </article>

        <aside className="flex flex-col gap-4 lg:col-span-4">
          <PortalPanel title="Notice Metadata" padding="sm">
            <dl className="divide-y divide-separator-border text-body-2-regular">
              <div className="flex justify-between gap-3 py-2">
                <dt className="text-text-tertiary">Category</dt>
                <dd className="font-medium text-text-primary">{catMeta.en}</dd>
              </div>
              <div className="flex justify-between gap-3 py-2">
                <dt className="text-text-tertiary">Published</dt>
                <dd className="font-mono text-text-primary">{formatDate(item.publishedDate)}</dd>
              </div>
              {item.referenceCode ? (
                <div className="flex justify-between gap-3 py-2">
                  <dt className="text-text-tertiary">Reference</dt>
                  <dd className="font-mono text-text-primary">{item.referenceCode}</dd>
                </div>
              ) : null}
            </dl>
          </PortalPanel>

          <PortalPanel title="More News & Updates" padding="sm">
            {recent.length === 0 ? (
              <p className="p-2 text-body-2-regular text-text-secondary">No other updates published yet.</p>
            ) : (
              <ul className="divide-y divide-separator-border">
                {recent.map((r) => (
                  <li key={r.id} className="py-2.5 first:pt-1 last:pb-1">
                    <Link href={`/news/${r.id}`} className="group flex flex-col gap-1">
                      <span className="line-clamp-2 text-body-2-semibold text-text-primary group-hover:text-portal-active group-hover:underline">
                        {r.title}
                      </span>
                      <span className="inline-flex items-center gap-1 text-caption-1-regular text-text-tertiary tabular-nums">
                        <RiCalendarLine className="size-3" aria-hidden="true" />
                        <span>{formatDate(r.publishedDate)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </PortalPanel>
        </aside>
      </div>
    </Band>
  );
}
