'use client';

import {useEffect, useMemo, useRef, useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {
  RiAddCircleLine,
  RiAttachment2,
  RiDeleteBinLine,
  RiEditLine,
  RiExternalLinkLine,
  RiFilePdfLine,
  RiImageAddLine,
  RiPushpinLine,
  RiUploadCloud2Line,
} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {Checkbox} from '@/components/base/checkbox/checkbox';
import {Input} from '@/components/base/input/input';
import {Select, SelectItem} from '@/components/base/select/select';
import {Textarea} from '@/components/base/textarea/textarea';
import {
  CmsEditorBar,
  CmsFilterPill,
  CmsStat,
  CmsToolbar,
  ConfirmDeleteDialog,
  HindiFields,
} from '@/components/admin/cms-ui';
import {useActionRunner} from '@/components/monitoring/use-action-runner';
import {ListPagination, usePagedList} from '@/components/ui/list-pagination';
import {AlertBanner, EmptyStateCard, ToneChip} from '@/components/ui/common';
import {formatDate} from '@/lib/format';
import {deleteNewsItemAction} from '@/server/actions/content';
import type {NewsCategory} from '@/server/db/schema';

export interface AdminNewsRow {
  id: string;
  title: string;
  titleHi: string | null;
  category: string;
  summary: string;
  summaryHi: string | null;
  body: string | null;
  bodyHi: string | null;
  publishedDate: string;
  referenceCode: string | null;
  linkUrl: string | null;
  imageUrl: string | null;
  photoSrc: string | null;
  attachmentUrl: string | null;
  attachmentSrc: string | null;
  attachmentFileName: string | null;
  attachmentMimeType: string | null;
  attachmentSizeBytes: number | null;
  isPinned: boolean;
  isPublished: boolean;
  isDemo: boolean;
}

const NEWS_TYPES: Array<{id: NewsCategory; label: string}> = [
  {id: 'ANNOUNCEMENT', label: 'Announcement'},
  {id: 'UPDATE', label: 'Update'},
  {id: 'CIRCULAR', label: 'Circular'},
  {id: 'NOTICE', label: 'Notice'},
  {id: 'EVENT', label: 'Event'},
  {id: 'PRESS_RELEASE', label: 'Press Release'},
];

type NewsFilter = 'ALL' | 'PUBLISHED' | 'DRAFT' | 'PINNED';

function formatFileSize(bytes: number | null): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function NewsManager({items}: {items: AdminNewsRow[]}) {
  const router = useRouter();
  const {run, isPending: isDeleting, error: deleteError} = useActionRunner();
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminNewsRow | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<NewsFilter>('ALL');

  const todayIso = new Date().toISOString().slice(0, 10);
  const [title, setTitle] = useState('');
  const [titleHi, setTitleHi] = useState('');
  const [category, setCategory] = useState<NewsCategory>('ANNOUNCEMENT');
  const [publishedDate, setPublishedDate] = useState(todayIso);
  const [referenceCode, setReferenceCode] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [summary, setSummary] = useState('');
  const [summaryHi, setSummaryHi] = useState('');
  const [body, setBody] = useState('');
  const [bodyHi, setBodyHi] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [isPublished, setIsPublished] = useState(true);

  const photoInputRef = useRef<HTMLInputElement>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState('');
  const [existingPhotoSrc, setExistingPhotoSrc] = useState<string | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);

  const attInputRef = useRef<HTMLInputElement>(null);
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  const [attachmentUrl, setAttachmentUrl] = useState('');
  const [existingAttSrc, setExistingAttSrc] = useState<string | null>(null);
  const [existingAttName, setExistingAttName] = useState<string | null>(null);
  const [existingAttSize, setExistingAttSize] = useState<number | null>(null);
  const [removeAttachment, setRemoveAttachment] = useState(false);

  useEffect(() => {
    return () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview);
    };
  }, [photoPreview]);

  const stats = useMemo(
    () => ({
      total: items.length,
      published: items.filter((i) => i.isPublished).length,
      draft: items.filter((i) => !i.isPublished).length,
      pinned: items.filter((i) => i.isPinned).length,
    }),
    [items],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (filter === 'PUBLISHED' && !item.isPublished) return false;
      if (filter === 'DRAFT' && item.isPublished) return false;
      if (filter === 'PINNED' && !item.isPinned) return false;
      if (!q) return true;
      const hay = `${item.title} ${item.summary} ${item.referenceCode ?? ''} ${item.category}`.toLowerCase();
      return hay.includes(q);
    });
  }, [items, search, filter]);
  const paged = usePagedList(filtered, 10);

  const reset = () => {
    setEditingId(null);
    setTitle('');
    setTitleHi('');
    setCategory('ANNOUNCEMENT');
    setPublishedDate(todayIso);
    setReferenceCode('');
    setLinkUrl('');
    setSummary('');
    setSummaryHi('');
    setBody('');
    setBodyHi('');
    setIsPinned(false);
    setIsPublished(true);
    setPhotoFile(null);
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoPreview(null);
    setImageUrl('');
    setExistingPhotoSrc(null);
    setRemovePhoto(false);
    setAttachmentFile(null);
    setAttachmentUrl('');
    setExistingAttSrc(null);
    setExistingAttName(null);
    setExistingAttSize(null);
    setRemoveAttachment(false);
    setSaveError(null);
    if (photoInputRef.current) photoInputRef.current.value = '';
    if (attInputRef.current) attInputRef.current.value = '';
  };

  const closeEditor = () => {
    reset();
    setEditorOpen(false);
  };

  const startCreate = () => {
    reset();
    setEditorOpen(true);
    setSaveSuccess(null);
  };

  const startEdit = (row: AdminNewsRow) => {
    setEditingId(row.id);
    setTitle(row.title);
    setTitleHi(row.titleHi ?? '');
    setCategory((NEWS_TYPES.some((t) => t.id === row.category) ? row.category : 'UPDATE') as NewsCategory);
    setPublishedDate(row.publishedDate);
    setReferenceCode(row.referenceCode ?? '');
    setLinkUrl(row.linkUrl ?? '');
    setSummary(row.summary);
    setSummaryHi(row.summaryHi ?? '');
    setBody(row.body ?? '');
    setBodyHi(row.bodyHi ?? '');
    setIsPinned(row.isPinned);
    setIsPublished(row.isPublished);
    setPhotoFile(null);
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoPreview(null);
    setImageUrl(row.imageUrl ?? '');
    setExistingPhotoSrc(row.photoSrc);
    setRemovePhoto(false);
    setAttachmentFile(null);
    setAttachmentUrl(row.attachmentUrl ?? '');
    setExistingAttSrc(row.attachmentSrc);
    setExistingAttName(row.attachmentFileName);
    setExistingAttSize(row.attachmentSizeBytes);
    setRemoveAttachment(false);
    setSaveError(null);
    setSaveSuccess(null);
    if (photoInputRef.current) photoInputRef.current.value = '';
    if (attInputRef.current) attInputRef.current.value = '';
    setEditorOpen(true);
  };

  const handlePhotoChange = (file: File | null) => {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoFile(file);
    setRemovePhoto(false);
    setPhotoPreview(file ? URL.createObjectURL(file) : null);
  };

  async function handleSave() {
    setSaveError(null);
    setSaveSuccess(null);
    setIsSaving(true);
    try {
      const fd = new FormData();
      if (editingId) fd.set('id', editingId);
      fd.set('title', title);
      if (titleHi.trim()) fd.set('titleHi', titleHi);
      fd.set('category', category);
      fd.set('publishedDate', publishedDate);
      if (referenceCode.trim()) fd.set('referenceCode', referenceCode);
      if (linkUrl.trim()) fd.set('linkUrl', linkUrl);
      fd.set('summary', summary);
      if (summaryHi.trim()) fd.set('summaryHi', summaryHi);
      if (body.trim()) fd.set('body', body);
      if (bodyHi.trim()) fd.set('bodyHi', bodyHi);
      fd.set('isPinned', String(isPinned));
      fd.set('isPublished', String(isPublished));
      fd.set('removePhoto', String(removePhoto));
      fd.set('removeAttachment', String(removeAttachment));
      if (!photoFile && !removePhoto) fd.set('imageUrl', imageUrl.trim());
      if (!attachmentFile && !removeAttachment) fd.set('attachmentUrl', attachmentUrl.trim());
      if (photoFile) fd.set('photo', photoFile);
      if (attachmentFile) fd.set('attachment', attachmentFile);

      const res = await fetch('/api/news', {
        method: editingId ? 'PATCH' : 'POST',
        body: fd,
      });
      const json = (await res.json()) as {ok: boolean; error?: string};
      if (!res.ok || !json.ok) {
        setSaveError(json.error ?? 'Failed to save news update.');
        return;
      }
      setSaveSuccess(editingId ? 'News update saved.' : 'News update published.');
      closeEditor();
      router.refresh();
    } catch {
      setSaveError('Network error while saving news update.');
    } finally {
      setIsSaving(false);
    }
  }

  const shownPhoto = photoPreview ?? (!removePhoto ? existingPhotoSrc || (imageUrl.trim().startsWith('/') || imageUrl.trim().startsWith('https://') ? imageUrl.trim() : null) : null);
  const categoryLabel = (id: string) => NEWS_TYPES.find((t) => t.id === id)?.label ?? id.replaceAll('_', ' ');

  if (editorOpen) {
    return (
      <div className="flex min-w-0 flex-col gap-4">
        {saveError || deleteError ? <AlertBanner tone="danger" title={saveError || deleteError || 'Error'} /> : null}
        <CmsEditorBar
          title={editingId ? 'Edit news item' : 'Publish a news item'}
          description="Add the headline, summary and any photo or PDF that should appear on /news."
          onBack={closeEditor}
        >
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <Button variant="ghost" onClick={closeEditor} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button
              variant="primary"
              leadingIcon={editingId ? RiEditLine : RiAddCircleLine}
              disabled={isSaving || !title.trim() || !publishedDate || !summary.trim()}
              onClick={handleSave}
              className="w-full sm:w-auto"
            >
              {isSaving ? 'Saving…' : editingId ? 'Save update' : 'Publish update'}
            </Button>
          </div>
        </CmsEditorBar>

        <div className="flex min-w-0 flex-col gap-4 border border-border-button-default bg-background-primary-default p-3 sm:p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input label="Headline" value={title} onChange={setTitle} isRequired />
            <Select
              label="Category"
              selectedKey={category}
              onSelectionChange={(k: string | number | null) => k !== null && setCategory(String(k) as NewsCategory)}
            >
              {NEWS_TYPES.map((c) => (
                <SelectItem key={c.id} id={c.id}>
                  {c.label}
                </SelectItem>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input label="Published date" type="date" value={publishedDate} onChange={setPublishedDate} isRequired />
            <Input label="Circular / reference no." value={referenceCode} onChange={setReferenceCode} placeholder="DC-RGH/CSR/2026/..." />
            <Input label="Related page or link" value={linkUrl} onChange={setLinkUrl} placeholder="/projects or https://..." />
          </div>
          <Textarea label="Short summary" value={summary} onChange={setSummary} rows={3} isRequired />
          <Textarea
            label="Full details"
            placeholder="Write the complete announcement, agenda, or circular text..."
            value={body}
            onChange={setBody}
            rows={6}
          />
          <HindiFields>
            <Input label="Headline (Hindi)" value={titleHi} onChange={setTitleHi} />
            <Textarea label="Short summary (Hindi)" value={summaryHi} onChange={setSummaryHi} rows={2} />
            <Textarea label="Full details (Hindi)" value={bodyHi} onChange={setBodyHi} rows={4} />
          </HindiFields>

          <div className="grid grid-cols-1 gap-4 border-t border-separator-border pt-4 lg:grid-cols-2">
            <div className="flex min-w-0 flex-col gap-3 border border-border-button-default bg-background-secondary-default p-3 sm:p-4">
              <div className="flex items-center gap-2">
                <RiImageAddLine className="size-4 shrink-0 text-portal-active" aria-hidden="true" />
                <span className="text-body-2-semibold text-text-primary">Cover photo (optional)</span>
              </div>
              <label className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 border border-border-button-default bg-background-primary-default px-3 py-2 text-caption-1-semibold text-text-primary hover:border-portal-active sm:w-fit sm:justify-start">
                <RiUploadCloud2Line className="size-4 text-portal-active" aria-hidden="true" />
                <span>{photoFile ? 'Replace photo' : 'Upload photo'}</span>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(e) => handlePhotoChange(e.target.files?.[0] ?? null)}
                />
              </label>
              <Input
                label="Or photo URL"
                value={imageUrl}
                onChange={(v) => {
                  setImageUrl(v);
                  if (v.trim()) setRemovePhoto(false);
                }}
                placeholder="/illustrations/city/paper-plane.svg"
              />
              {shownPhoto ? (
                <div className="flex min-w-0 flex-wrap items-center gap-3 border border-separator-border bg-background-primary-default p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={shownPhoto} alt="Preview" className="h-16 w-24 shrink-0 object-cover" />
                  <button
                    type="button"
                    onClick={() => {
                      setPhotoFile(null);
                      if (photoPreview) URL.revokeObjectURL(photoPreview);
                      setPhotoPreview(null);
                      setImageUrl('');
                      setRemovePhoto(true);
                      if (photoInputRef.current) photoInputRef.current.value = '';
                    }}
                    className="cursor-pointer text-caption-1-semibold text-text-error-primary hover:underline"
                  >
                    Remove photo
                  </button>
                </div>
              ) : null}
            </div>

            <div className="flex min-w-0 flex-col gap-3 border border-border-button-default bg-background-secondary-default p-3 sm:p-4">
              <div className="flex items-center gap-2">
                <RiFilePdfLine className="size-4 shrink-0 text-portal-active" aria-hidden="true" />
                <span className="text-body-2-semibold text-text-primary">PDF or document (optional)</span>
              </div>
              <label className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 border border-border-button-default bg-background-primary-default px-3 py-2 text-caption-1-semibold text-text-primary hover:border-portal-active sm:w-fit sm:justify-start">
                <RiAttachment2 className="size-4 text-portal-active" aria-hidden="true" />
                <span>{attachmentFile ? 'Replace file' : 'Attach PDF / DOCX / XLSX'}</span>
                <input
                  ref={attInputRef}
                  type="file"
                  accept="application/pdf,.pdf,.docx,.xlsx,.csv,image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0] ?? null;
                    setAttachmentFile(f);
                    if (f) setRemoveAttachment(false);
                  }}
                />
              </label>
              <Input
                label="Or attachment URL"
                value={attachmentUrl}
                onChange={(v) => {
                  setAttachmentUrl(v);
                  if (v.trim()) setRemoveAttachment(false);
                }}
                placeholder="https://.../circular.pdf"
              />
              {!removeAttachment && (attachmentFile || existingAttSrc) ? (
                <div className="flex min-w-0 flex-wrap items-center justify-between gap-2 border border-separator-border bg-background-primary-default px-3 py-2">
                  <span className="min-w-0 truncate text-caption-1-medium text-text-primary">
                    {attachmentFile ? attachmentFile.name : existingAttName || 'Attached file'}
                    {existingAttSize && !attachmentFile ? ` (${formatFileSize(existingAttSize)})` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setAttachmentFile(null);
                      setAttachmentUrl('');
                      setRemoveAttachment(true);
                      if (attInputRef.current) attInputRef.current.value = '';
                    }}
                    className="cursor-pointer text-caption-1-semibold text-text-error-primary hover:underline"
                  >
                    Remove
                  </button>
                </div>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <Checkbox isSelected={isPinned} onChange={setIsPinned}>
              Pin to top
            </Checkbox>
            <Checkbox isSelected={isPublished} onChange={setIsPublished}>
              Published on /news
            </Checkbox>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {saveError || deleteError ? <AlertBanner tone="danger" title={saveError || deleteError || 'Error'} /> : null}
      {saveSuccess ? <AlertBanner tone="success" title={saveSuccess} /> : null}

      <div className="grid min-w-0 grid-cols-2 gap-2 lg:grid-cols-4">
        <CmsStat label="Updates" value={stats.total} />
        <CmsStat label="Published" value={stats.published} />
        <CmsStat label="Pinned" value={stats.pinned} />
        <CmsStat label="Drafts" value={stats.draft} />
      </div>

      <CmsToolbar
        search={search}
        onSearch={setSearch}
        searchPlaceholder="Search news by title, summary or reference"
        filters={
          <>
            <CmsFilterPill active={filter === 'ALL'} label={`All (${stats.total})`} onClick={() => setFilter('ALL')} />
            <CmsFilterPill active={filter === 'PUBLISHED'} label={`Published (${stats.published})`} onClick={() => setFilter('PUBLISHED')} />
            <CmsFilterPill active={filter === 'PINNED'} label={`Pinned (${stats.pinned})`} onClick={() => setFilter('PINNED')} />
            <CmsFilterPill active={filter === 'DRAFT'} label={`Drafts (${stats.draft})`} onClick={() => setFilter('DRAFT')} />
          </>
        }
        action={
          <Button variant="primary" leadingIcon={RiAddCircleLine} onClick={startCreate} className="w-full sm:w-auto">
            Add update
          </Button>
        }
      />

      {filtered.length === 0 ? (
        <EmptyStateCard
          title={items.length === 0 ? 'No updates yet' : 'No updates match this search'}
          description={items.length === 0 ? 'Publish an announcement, circular or notice for the public news page.' : 'Clear search or choose another filter.'}
          action={
            items.length === 0 ? (
              <Button variant="primary" leadingIcon={RiAddCircleLine} onClick={startCreate}>
                Add update
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="flex min-w-0 flex-col gap-3">
          {paged.items.map((item) => (
            <article
              key={item.id}
              className="flex min-w-0 flex-col gap-3 border border-border-button-default bg-background-primary-default p-3 transition-colors hover:border-portal-active sm:flex-row sm:items-start sm:p-4"
            >
              {item.photoSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.photoSrc} alt="" className="h-32 w-full shrink-0 border border-separator-border object-cover sm:h-16 sm:w-24" />
              ) : null}
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  {item.isPinned ? <RiPushpinLine className="size-4 shrink-0 text-portal-active" aria-hidden="true" /> : null}
                  <h3 className="min-w-0 break-words text-body-medium font-semibold text-text-primary">{item.title}</h3>
                  <ToneChip tone="info" label={categoryLabel(item.category)} />
                  <ToneChip tone={item.isPublished ? 'success' : 'warning'} label={item.isPublished ? 'Published' : 'Draft'} />
                  {item.attachmentSrc ? (
                    <ToneChip
                      tone="accent"
                      label={
                        (item.attachmentFileName || 'Attachment').length > 28
                          ? `${(item.attachmentFileName || 'Attachment').slice(0, 25)}…`
                          : item.attachmentFileName || 'Attachment'
                      }
                    />
                  ) : null}
                </div>
                <p className="break-words text-caption-1-regular text-text-tertiary">
                  {formatDate(item.publishedDate)}
                  {item.referenceCode ? ` · ${item.referenceCode}` : ''}
                </p>
                <p className="line-clamp-2 break-words text-body-2-regular text-text-secondary">{item.summary}</p>
              </div>
              <div className="flex w-full shrink-0 flex-wrap items-center gap-1.5 sm:w-auto">
                {item.isPublished ? (
                  <Link
                    href={`/news/${item.id}`}
                    className="inline-flex h-8 items-center gap-1 border border-border-button-default bg-background-secondary-default px-2.5 text-caption-1-semibold text-portal-active hover:border-portal-active"
                  >
                    View
                    <RiExternalLinkLine className="size-3.5" aria-hidden="true" />
                  </Link>
                ) : null}
                <Button size="small" variant="secondary" leadingIcon={RiEditLine} onClick={() => startEdit(item)}>
                  Edit
                </Button>
                <Button
                  size="small"
                  variant="danger"
                  iconOnly
                  aria-label={`Delete ${item.title}`}
                  leadingIcon={RiDeleteBinLine}
                  disabled={isDeleting}
                  onClick={() => setDeleteTarget(item)}
                />
              </div>
            </article>
          ))}
        </div>
      )}
      {filtered.length > 0 ? (
        <div className="min-w-0 overflow-x-auto">
          <ListPagination
            page={paged.page}
            totalPages={paged.totalPages}
            total={paged.total}
            pageSize={paged.pageSize}
            onChange={paged.setPage}
          />
        </div>
      ) : null}

      <ConfirmDeleteDialog
        open={deleteTarget !== null}
        title="Delete this news item?"
        description={deleteTarget ? `“${deleteTarget.title}” will be removed from /news.` : ''}
        pending={isDeleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          const id = deleteTarget.id;
          void run(() => deleteNewsItemAction({id}), {
            onSuccess: () => {
              setDeleteTarget(null);
              router.refresh();
            },
          });
        }}
      />
    </div>
  );
}
