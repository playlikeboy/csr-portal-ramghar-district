'use client';

import {useMemo, useState} from 'react';
import Link from 'next/link';
import {useSearchParams} from 'next/navigation';
import {
  RiArrowRightLine,
  RiArrowRightUpLine,
  RiAttachment2,
  RiCalendarLine,
  RiDownloadLine,
  RiExternalLinkLine,
  RiFilePdfLine,
  RiFileTextLine,
  RiImageLine,
  RiNotification3Line,
  RiRestartLine,
} from '@remixicon/react';
import {Button, ButtonLink} from '@/components/base/buttons/button';
import {Modal, ModalBody, ModalFooter, ModalHeader} from '@/components/base/modal/modal';
import {SearchField} from '@/components/base/search-field/search-field';
import {EmptyStateCard, ToneChip} from '@/components/ui/common';
import {ListPagination, usePagedList} from '@/components/ui/list-pagination';
import {formatDate} from '@/lib/format';
import {useLocale} from '@/lib/i18n/client';
import {cx} from '@/utils/cx';

export interface PublicNewsRow {
  id: string;
  title: string;
  titleHi: string | null;
  category: string;
  summary: string;
  summaryHi: string | null;
  body?: string | null;
  bodyHi?: string | null;
  publishedDate: string;
  referenceCode: string | null;
  linkUrl: string | null;
  photoSrc?: string | null;
  attachmentSrc?: string | null;
  attachmentFileName?: string | null;
  attachmentMimeType?: string | null;
  attachmentSizeBytes?: number | null;
  isPinned: boolean;
}

export const NEWS_CATEGORY_META: Record<
  string,
  {en: string; hi: string; tone: 'neutral' | 'info' | 'warning' | 'success' | 'accent'}
> = {
  ALL: {en: 'All Updates', hi: 'सभी अपडेट', tone: 'neutral'},
  ANNOUNCEMENT: {en: 'Announcement', hi: 'घोषणा', tone: 'accent'},
  UPDATE: {en: 'Update', hi: 'अपडेट', tone: 'success'},
  CIRCULAR: {en: 'Circular', hi: 'परिपत्र', tone: 'info'},
  NOTICE: {en: 'Notice', hi: 'सूचना', tone: 'warning'},
  EVENT: {en: 'Event', hi: 'कार्यक्रम', tone: 'accent'},
  PRESS_RELEASE: {en: 'Press Release', hi: 'प्रेस विज्ञप्ति', tone: 'info'},
};

const ALL_CATEGORIES = ['ALL', 'ANNOUNCEMENT', 'UPDATE', 'CIRCULAR', 'NOTICE', 'EVENT', 'PRESS_RELEASE'] as const;

function formatFileSize(bytes?: number | null): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function isPdfAttachment(item: PublicNewsRow): boolean {
  if (!item.attachmentSrc) return false;
  return (
    item.attachmentMimeType === 'application/pdf' ||
    /\.pdf(\?|$)/i.test(item.attachmentFileName ?? '') ||
    /\.pdf(\?|$)/i.test(item.attachmentSrc)
  );
}

function isImageAttachment(item: PublicNewsRow): boolean {
  if (!item.attachmentSrc) return false;
  return Boolean(item.attachmentMimeType?.startsWith('image/'));
}

export function NewsBoard({items}: {items: PublicNewsRow[]}) {
  const locale = useLocale();
  const isHi = locale === 'hi';
  const sp = useSearchParams();
  const rawCat = sp.get('category')?.trim().toUpperCase() ?? '';
  const initialCat = (ALL_CATEGORIES as readonly string[]).includes(rawCat) ? rawCat : 'ALL';
  const [activeCat, setActiveCat] = useState<string>(initialCat);
  const [query, setQuery] = useState('');
  const [withMediaOnly, setWithMediaOnly] = useState(false);
  const [activeItem, setActiveItem] = useState<PublicNewsRow | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      if (activeCat !== 'ALL' && item.category !== activeCat) return false;
      if (withMediaOnly && !item.photoSrc && !item.attachmentSrc) return false;
      if (q) {
        const hay = `${item.title} ${item.titleHi ?? ''} ${item.summary} ${item.summaryHi ?? ''} ${item.body ?? ''} ${item.bodyHi ?? ''} ${item.referenceCode ?? ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, activeCat, query, withMediaOnly]);
  const paged = usePagedList(filtered, 8);

  const activeTitle = activeItem ? (isHi && activeItem.titleHi ? activeItem.titleHi : activeItem.title) : '';
  const activeSummary = activeItem ? (isHi && activeItem.summaryHi ? activeItem.summaryHi : activeItem.summary) : '';
  const activeBody = activeItem ? (isHi && activeItem.bodyHi ? activeItem.bodyHi : activeItem.body) : null;
  const activeCatMeta = activeItem ? (NEWS_CATEGORY_META[activeItem.category] ?? NEWS_CATEGORY_META.UPDATE) : null;
  const downloadHref =
    activeItem?.attachmentSrc && activeItem.attachmentSrc.startsWith('/api/news/')
      ? `${activeItem.attachmentSrc}${activeItem.attachmentSrc.includes('?') ? '&' : '?'}download=1`
      : activeItem?.attachmentSrc;

  return (
    <div className="flex flex-col gap-5">
      {/* Search & Category Filters */}
      <div className="flex flex-col gap-3 border border-border-button-default bg-background-primary-default p-4 shadow-2xs">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0 flex-1 sm:max-w-md">
            <SearchField
              label={isHi ? 'समाचार खोजें' : 'Search News & Circulars'}
              placeholder={isHi ? 'शीर्षक, परिपत्र संख्या या विवरण...' : 'Headline, circular ref no., or keyword...'}
              value={query}
              onChange={setQuery}
              onClear={() => setQuery('')}
              shape="rounded"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              aria-pressed={withMediaOnly}
              onClick={() => setWithMediaOnly((v) => !v)}
              className={cx(
                'inline-flex cursor-pointer items-center gap-1.5 border px-3 py-2 text-caption-1-semibold transition-colors',
                withMediaOnly
                  ? 'border-portal-active bg-portal-active text-portal-navy-foreground'
                  : 'border-border-button-default bg-background-secondary-default text-text-secondary hover:border-portal-active hover:text-text-primary',
              )}
            >
              <RiAttachment2 className="size-3.5" aria-hidden="true" />
              <span>{isHi ? 'फ़ोटो / PDF सहित' : 'With Photo / PDF'}</span>
            </button>
            {(query || activeCat !== 'ALL' || withMediaOnly) ? (
              <Button
                variant="secondary"
                size="small"
                leadingIcon={RiRestartLine}
                onClick={() => {
                  setQuery('');
                  setActiveCat('ALL');
                  setWithMediaOnly(false);
                }}
              >
                {isHi ? 'रीसेट' : 'Reset'}
              </Button>
            ) : null}
          </div>
        </div>

        <nav
          aria-label={isHi ? 'समाचार श्रेणी फ़िल्टर' : 'Filter by update category'}
          className="flex flex-wrap items-center gap-2 border-t border-separator-border pt-3"
        >
          {ALL_CATEGORIES.map((cat) => {
            const meta = NEWS_CATEGORY_META[cat] ?? NEWS_CATEGORY_META.UPDATE;
            const count = cat === 'ALL' ? items.length : items.filter((i) => i.category === cat).length;
            const selected = activeCat === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={selected}
                onClick={() => setActiveCat(cat)}
                className={cx(
                  'cursor-pointer border px-3 py-1.5 text-caption-1-semibold transition-all',
                  selected
                    ? 'border-portal-active bg-portal-active text-portal-navy-foreground'
                    : 'border-border-button-default bg-background-secondary-default text-text-secondary hover:border-portal-active hover:text-text-primary',
                )}
              >
                {isHi ? meta.hi : meta.en} ({count})
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bulletin List */}
      <div className="overflow-hidden border border-border-button-default bg-portal-surface-tint">
        <div className="flex flex-wrap items-center justify-between gap-2 bg-portal-panel-header px-5 py-3 text-portal-panel-header-text">
          <div className="flex items-center gap-2">
            <RiNotification3Line className="size-4.5 shrink-0" aria-hidden="true" />
            <h2 className="text-body-medium font-semibold">
              {isHi ? 'नवीनतम घोषणाएँ, परिपत्र एवं सूचना पट्ट' : 'Announcements, Circulars, Notices & District Bulletin'}
            </h2>
          </div>
          <span className="text-caption-1-medium opacity-90 tabular-nums">
            {filtered.length} {isHi ? 'सूचनाएँ' : filtered.length === 1 ? 'item' : 'items'}
          </span>
        </div>

        <div className="p-4 sm:p-5">
          {filtered.length === 0 ? (
            <EmptyStateCard
              title={isHi ? 'इस श्रेणी में कोई सूचना उपलब्ध नहीं है' : 'No updates match your current filter'}
              description={
                isHi
                  ? 'ज़िला CSR प्रकोष्ठ द्वारा जारी नई सूचनाएँ यहाँ दिखाई देंगी।'
                  : 'Try resetting filters or check back for new announcements published by the District CSR Cell.'
              }
            />
          ) : (
            <ul className="flex flex-col gap-3.5">
              {paged.items.map((item) => {
                const title = isHi && item.titleHi ? item.titleHi : item.title;
                const summary = isHi && item.summaryHi ? item.summaryHi : item.summary;
                const catMeta = NEWS_CATEGORY_META[item.category] ?? NEWS_CATEGORY_META.UPDATE;
                const isExternal = Boolean(item.linkUrl && /^https?:\/\//i.test(item.linkUrl));
                const isInternal = Boolean(item.linkUrl && item.linkUrl.startsWith('/'));
                const hasPdf = isPdfAttachment(item);

                return (
                  <li key={item.id}>
                    <article className="group flex flex-col gap-4 border border-border-button-default bg-background-primary-default p-4 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-portal-active hover:shadow-sm sm:flex-row sm:p-5">
                      {item.photoSrc ? (
                        <button
                          type="button"
                          onClick={() => setActiveItem(item)}
                          aria-label={`${isHi ? 'विवरण देखें' : 'Read details'}: ${title}`}
                          className="relative aspect-[16/10] w-full shrink-0 cursor-pointer overflow-hidden border border-separator-border bg-background-secondary-default sm:h-32 sm:w-48"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={item.photoSrc}
                            alt={title}
                            loading="lazy"
                            className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        </button>
                      ) : null}

                      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <ToneChip tone={catMeta.tone} label={isHi ? catMeta.hi : catMeta.en} />
                            {item.isPinned ? <ToneChip tone="warning" label={isHi ? 'प्रमुख' : 'Pinned'} /> : null}
                            {item.photoSrc ? (
                              <span className="inline-flex items-center gap-1 border border-separator-border bg-background-secondary-default px-2 py-0.5 text-[11px] font-medium text-text-secondary">
                                <RiImageLine className="size-3 text-portal-active" aria-hidden="true" />
                                <span>{isHi ? 'फ़ोटो' : 'Photo'}</span>
                              </span>
                            ) : null}
                            {item.attachmentSrc ? (
                              <span className="inline-flex items-center gap-1 border border-separator-border bg-portal-surface-tint px-2 py-0.5 text-[11px] font-semibold text-portal-active">
                                {hasPdf ? <RiFilePdfLine className="size-3" aria-hidden="true" /> : <RiAttachment2 className="size-3" aria-hidden="true" />}
                                <span className="max-w-[160px] truncate">
                                  {item.attachmentFileName || (hasPdf ? 'PDF' : isHi ? 'संलग्नक' : 'Attachment')}
                                </span>
                                {item.attachmentSizeBytes ? (
                                  <span className="font-mono font-normal text-text-tertiary">
                                    · {formatFileSize(item.attachmentSizeBytes)}
                                  </span>
                                ) : null}
                              </span>
                            ) : null}
                          </div>
                          <div className="flex flex-wrap items-center gap-3 text-caption-1-regular text-text-tertiary">
                            {item.referenceCode ? <span className="font-mono">{item.referenceCode}</span> : null}
                            <span className="inline-flex items-center gap-1 tabular-nums">
                              <RiCalendarLine className="size-3.5" aria-hidden="true" />
                              <span>{formatDate(item.publishedDate)}</span>
                            </span>
                          </div>
                        </div>

                        <h3 className="text-title-3-semibold text-text-primary transition-colors group-hover:text-portal-active">
                          <button
                            type="button"
                            onClick={() => setActiveItem(item)}
                            className="cursor-pointer text-start hover:underline"
                          >
                            {title}
                          </button>
                        </h3>
                        <p className="text-body-2-regular text-text-secondary">{summary}</p>

                        <div className="mt-auto flex flex-wrap items-center gap-2 border-t border-separator-border pt-3">
                          <Button
                            size="xs"
                            variant="primary"
                            leadingIcon={RiFileTextLine}
                            onClick={() => setActiveItem(item)}
                          >
                            {isHi ? 'पूरा विवरण पढ़ें' : 'Read Details'}
                          </Button>

                          <Link
                            href={`/news/${item.id}`}
                            className="inline-flex h-7 items-center gap-1 border border-border-button-default bg-background-secondary-default px-2.5 text-caption-1-semibold text-text-primary hover:border-portal-active hover:text-portal-active"
                          >
                            <span>{isHi ? 'पूर्ण पृष्ठ खोलें' : 'Open Page'}</span>
                            <RiArrowRightLine className="size-3.5" aria-hidden="true" />
                          </Link>

                          {item.attachmentSrc ? (
                            <a
                              href={item.attachmentSrc}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex h-7 items-center gap-1 border border-portal-active bg-portal-surface-tint px-2.5 text-caption-1-semibold text-portal-active hover:bg-portal-active hover:text-portal-navy-foreground"
                            >
                              {hasPdf ? <RiFilePdfLine className="size-3.5" aria-hidden="true" /> : <RiDownloadLine className="size-3.5" aria-hidden="true" />}
                              <span>{hasPdf ? (isHi ? 'PDF देखें' : 'View PDF') : (isHi ? 'संलग्नक डाउनलोड' : 'Attachment')}</span>
                            </a>
                          ) : null}

                          {item.linkUrl && (isExternal || isInternal) ? (
                            isExternal ? (
                              <a
                                href={item.linkUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2 text-caption-1-semibold text-portal-active hover:underline"
                              >
                                <span>{isHi ? 'संबंधित लिंक' : 'Related Link'}</span>
                                <RiExternalLinkLine className="size-3.5" aria-hidden="true" />
                              </a>
                            ) : (
                              <Link
                                href={item.linkUrl}
                                className="inline-flex items-center gap-1 px-2 text-caption-1-semibold text-portal-active hover:underline"
                              >
                                <span>{isHi ? 'संबंधित अनुभाग' : 'Related Section'}</span>
                                <RiArrowRightUpLine className="size-3.5" aria-hidden="true" />
                              </Link>
                            )
                          ) : null}
                        </div>
                      </div>
                    </article>
                  </li>
                );
              })}
            </ul>
          )}
          {filtered.length > 0 ? (
            <ListPagination
              page={paged.page}
              totalPages={paged.totalPages}
              total={paged.total}
              pageSize={paged.pageSize}
              onChange={paged.setPage}
              isHi={isHi}
            />
          ) : null}
        </div>
      </div>

      {/* Interactive News Detail Modal (with Cover Photo & Inline PDF Preview) */}
      <Modal
        isOpen={activeItem !== null}
        onOpenChange={(open: boolean) => !open && setActiveItem(null)}
        size="xl"
        isDismissable
      >
        {activeItem && activeCatMeta ? (
          <>
            <ModalHeader
              title={activeTitle}
              description={
                [
                  isHi ? activeCatMeta.hi : activeCatMeta.en,
                  formatDate(activeItem.publishedDate),
                  activeItem.referenceCode,
                ]
                  .filter(Boolean)
                  .join(' · ')
              }
            />
            <ModalBody>
              <div className="flex flex-col gap-4">
                {activeItem.photoSrc ? (
                  <div className="overflow-hidden border border-border-button-default bg-background-secondary-default">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={activeItem.photoSrc} alt={activeTitle} className="max-h-[40dvh] w-full object-contain" />
                  </div>
                ) : null}

                <div className="flex flex-wrap items-center gap-2">
                  <ToneChip tone={activeCatMeta.tone} label={isHi ? activeCatMeta.hi : activeCatMeta.en} />
                  {activeItem.isPinned ? <ToneChip tone="warning" label={isHi ? 'प्रमुख' : 'Pinned'} /> : null}
                </div>

                <p className="border-s-2 border-portal-active bg-portal-surface-tint px-4 py-3 text-body-medium text-text-primary">
                  {activeSummary}
                </p>

                {activeBody ? (
                  <div className="whitespace-pre-line text-body-regular leading-relaxed text-text-secondary">
                    {activeBody}
                  </div>
                ) : null}

                {activeItem.attachmentSrc ? (
                  <div className="flex flex-col gap-2 border border-border-button-default bg-background-secondary-default p-3.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        {isPdfAttachment(activeItem) ? (
                          <RiFilePdfLine className="size-5 shrink-0 text-portal-active" aria-hidden="true" />
                        ) : (
                          <RiAttachment2 className="size-5 shrink-0 text-portal-active" aria-hidden="true" />
                        )}
                        <div className="min-w-0">
                          <span className="block truncate text-body-2-semibold text-text-primary">
                            {activeItem.attachmentFileName || (isHi ? 'संलग्न दस्तावेज़' : 'Attached Document')}
                          </span>
                          {activeItem.attachmentSizeBytes ? (
                            <span className="font-mono text-caption-1-regular text-text-tertiary">
                              {formatFileSize(activeItem.attachmentSizeBytes)}
                            </span>
                          ) : null}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <a
                          href={activeItem.attachmentSrc}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 border border-border-button-default bg-background-primary-default px-2.5 py-1 text-caption-1-semibold text-text-primary hover:border-portal-active"
                        >
                          <RiExternalLinkLine className="size-3.5" aria-hidden="true" />
                          <span>{isHi ? 'नए टैब में खोलें' : 'Open'}</span>
                        </a>
                        {downloadHref ? (
                          <a
                            href={downloadHref}
                            download={activeItem.attachmentFileName ?? undefined}
                            className="inline-flex items-center gap-1 bg-portal-active px-2.5 py-1 text-caption-1-semibold text-portal-navy-foreground hover:opacity-90"
                          >
                            <RiDownloadLine className="size-3.5" aria-hidden="true" />
                            <span>{isHi ? 'डाउनलोड' : 'Download'}</span>
                          </a>
                        ) : null}
                      </div>
                    </div>

                    {isPdfAttachment(activeItem) ? (
                      <iframe
                        src={activeItem.attachmentSrc}
                        title={activeItem.attachmentFileName || activeTitle}
                        className="mt-1 h-[360px] w-full border border-separator-border bg-white"
                      />
                    ) : isImageAttachment(activeItem) ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={activeItem.attachmentSrc}
                        alt={activeItem.attachmentFileName || activeTitle}
                        className="mt-1 max-h-[360px] w-full border border-separator-border object-contain"
                      />
                    ) : null}
                  </div>
                ) : null}
              </div>
            </ModalBody>
            <ModalFooter>
              <div className="flex w-full flex-wrap items-center justify-between gap-2">
                <ButtonLink href={`/news/${activeItem.id}`} variant="secondary" size="small" trailingIcon={RiArrowRightLine}>
                  {isHi ? 'पूर्ण पृष्ठ / लिंक शेयर करें' : 'Open Permalink Page'}
                </ButtonLink>
                <div className="flex items-center gap-2">
                  {activeItem.linkUrl && (/^https?:\/\//i.test(activeItem.linkUrl) ? (
                    <a
                      href={activeItem.linkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-8 items-center gap-1.5 bg-portal-active px-3 text-body-2-semibold text-portal-navy-foreground hover:opacity-90"
                    >
                      <span>{isHi ? 'संबंधित लिंक' : 'Open Link'}</span>
                      <RiExternalLinkLine className="size-3.5" aria-hidden="true" />
                    </a>
                  ) : activeItem.linkUrl.startsWith('/') ? (
                    <ButtonLink href={activeItem.linkUrl} variant="primary" size="small" trailingIcon={RiArrowRightUpLine}>
                      {isHi ? 'संबंधित अनुभाग' : 'Go to Section'}
                    </ButtonLink>
                  ) : null)}
                  <Button variant="ghost" size="small" onClick={() => setActiveItem(null)}>
                    {isHi ? 'बंद करें' : 'Close'}
                  </Button>
                </div>
              </div>
            </ModalFooter>
          </>
        ) : null}
      </Modal>
    </div>
  );
}
