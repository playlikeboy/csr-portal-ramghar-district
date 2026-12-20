'use client';

import {useEffect, useRef, useState} from 'react';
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
import {useActionRunner} from '@/components/monitoring/use-action-runner';
import {AlertBanner, EmptyStateCard, SurfaceCard, ToneChip} from '@/components/ui/common';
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

function formatFileSize(bytes: number | null): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function NewsManager({items}: {items: AdminNewsRow[]}) {
  const router = useRouter();
  const {run, isPending: isDeleting, error: deleteError} = useActionRunner();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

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

  // Photo state
  const photoInputRef = useRef<HTMLInputElement>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState('');
  const [existingPhotoSrc, setExistingPhotoSrc] = useState<string | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);

  // Attachment state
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
    window.scrollTo({top: 0, behavior: 'smooth'});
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
      reset();
      router.refresh();
    } catch {
      setSaveError('Network error while saving news update.');
    } finally {
      setIsSaving(false);
    }
  }

  const shownPhoto = photoPreview ?? (!removePhoto ? existingPhotoSrc || (imageUrl.trim().startsWith('/') || imageUrl.trim().startsWith('https://') ? imageUrl.trim() : null) : null);

  return (
    <div className="flex flex-col gap-6">
      {saveError || deleteError ? <AlertBanner tone="danger" title={saveError || deleteError || 'Error'} /> : null}
      {saveSuccess ? <AlertBanner tone="success" title={saveSuccess} /> : null}

      <SurfaceCard title={editingId ? 'Edit News / Announcement / Circular' : 'Publish News, Announcement, Update or Circular'}>
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Input label="Headline (English)" value={title} onChange={setTitle} isRequired />
            <Input label="Headline (Hindi, optional)" value={titleHi} onChange={setTitleHi} />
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

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Input label="Published Date" type="date" value={publishedDate} onChange={setPublishedDate} isRequired />
            <Input label="Circular / Ref No. (optional)" value={referenceCode} onChange={setReferenceCode} placeholder="DC-RGH/CSR/2026/..." />
            <Input label="Related Page / Link (optional)" value={linkUrl} onChange={setLinkUrl} placeholder="/projects or https://..." />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Textarea label="Short Summary (English)" value={summary} onChange={setSummary} rows={2} isRequired />
            <Textarea label="Short Summary (Hindi, optional)" value={summaryHi} onChange={setSummaryHi} rows={2} />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Textarea
              label="Full Details / Notice Body (English, optional)"
              placeholder="Write the complete announcement, agenda, eligibility criteria, or circular text shown in the Details view..."
              value={body}
              onChange={setBody}
              rows={4}
            />
            <Textarea
              label="Full Details / Notice Body (Hindi, optional)"
              placeholder="पूर्ण विवरण, कार्यसूची या परिपत्र पाठ..."
              value={bodyHi}
              onChange={setBodyHi}
              rows={4}
            />
          </div>

          {/* Media & Attachments Grid */}
          <div className="grid grid-cols-1 gap-4 border-t border-separator-border pt-4 lg:grid-cols-2">
            {/* Cover Photo Upload */}
            <div className="flex flex-col gap-3 border border-border-button-default bg-background-secondary-default p-4">
              <div className="flex items-center gap-2">
                <RiImageAddLine className="size-4 text-portal-active" aria-hidden="true" />
                <span className="text-body-2-semibold text-text-primary">Cover Photo (Optional)</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 border border-border-button-default bg-background-primary-default px-3 py-1.5 text-caption-1-semibold text-text-primary hover:border-portal-active">
                  <RiUploadCloud2Line className="size-4 text-portal-active" aria-hidden="true" />
                  <span>{photoFile ? 'Replace Photo' : 'Upload Photo (JPG/PNG/WEBP)'}</span>
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={(e) => handlePhotoChange(e.target.files?.[0] ?? null)}
                  />
                </label>
                {photoFile ? (
                  <span className="truncate text-caption-1-regular text-text-secondary">
                    {photoFile.name} ({formatFileSize(photoFile.size)})
                  </span>
                ) : null}
              </div>

              <Input
                label="Or Photo URL (/gallery/... or https://...)"
                value={imageUrl}
                onChange={(v) => {
                  setImageUrl(v);
                  if (v.trim()) setRemovePhoto(false);
                }}
                placeholder="/gallery/ramgarh-aamotsav-fair.jpg"
              />

              {shownPhoto ? (
                <div className="flex items-center gap-3 border border-separator-border bg-background-primary-default p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={shownPhoto} alt="Preview" className="h-14 w-22 shrink-0 object-cover" />
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="truncate text-caption-1-medium text-text-primary">
                      {photoFile ? photoFile.name : 'Current cover photo'}
                    </span>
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
                      className="w-fit cursor-pointer text-caption-1-semibold text-text-error-primary hover:underline"
                    >
                      Remove photo
                    </button>
                  </div>
                </div>
              ) : null}
            </div>

            {/* PDF / Document Attachment Upload */}
            <div className="flex flex-col gap-3 border border-border-button-default bg-background-secondary-default p-4">
              <div className="flex items-center gap-2">
                <RiFilePdfLine className="size-4 text-portal-active" aria-hidden="true" />
                <span className="text-body-2-semibold text-text-primary">PDF / Document Attachment (Optional)</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 border border-border-button-default bg-background-primary-default px-3 py-1.5 text-caption-1-semibold text-text-primary hover:border-portal-active">
                  <RiAttachment2 className="size-4 text-portal-active" aria-hidden="true" />
                  <span>{attachmentFile ? 'Replace File' : 'Attach PDF / DOCX / XLSX / CSV'}</span>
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
                {attachmentFile ? (
                  <span className="truncate text-caption-1-regular text-text-secondary">
                    {attachmentFile.name} ({formatFileSize(attachmentFile.size)})
                  </span>
                ) : null}
              </div>

              <Input
                label="Or Attachment URL (/... or https://...)"
                value={attachmentUrl}
                onChange={(v) => {
                  setAttachmentUrl(v);
                  if (v.trim()) setRemoveAttachment(false);
                }}
                placeholder="https://.../circular.pdf"
              />

              {(!removeAttachment && (attachmentFile || existingAttSrc)) ? (
                <div className="flex flex-wrap items-center justify-between gap-2 border border-separator-border bg-background-primary-default px-3 py-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <RiFilePdfLine className="size-4 shrink-0 text-portal-active" aria-hidden="true" />
                    <span className="truncate text-caption-1-medium text-text-primary">
                      {attachmentFile ? attachmentFile.name : existingAttName || 'Attached file'}
                      {existingAttSize && !attachmentFile ? ` (${formatFileSize(existingAttSize)})` : ''}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    {existingAttSrc && !attachmentFile ? (
                      <a
                        href={existingAttSrc}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-caption-1-semibold text-portal-active hover:underline"
                      >
                        Open
                      </a>
                    ) : null}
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
                </div>
              ) : null}
              <p className="text-caption-1-regular text-text-tertiary">
                PDF attachments preview inline on /news and /news/[id]. Maximum file size: 15 MB.
              </p>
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

          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              leadingIcon={editingId ? RiEditLine : RiAddCircleLine}
              disabled={isSaving || !title.trim() || !publishedDate || !summary.trim()}
              onClick={handleSave}
            >
              {isSaving ? 'Saving…' : editingId ? 'Save Update' : 'Publish Update'}
            </Button>
            {editingId ? (
              <Button variant="ghost" onClick={reset}>
                Cancel edit
              </Button>
            ) : null}
          </div>
        </div>
      </SurfaceCard>

      <SurfaceCard title={`News, Announcements & Updates (${items.length})`}>
        {items.length === 0 ? (
          <EmptyStateCard title="No updates published yet" description="Publish announcements, updates, circulars, notices, or events above." />
        ) : (
          <div className="flex flex-col gap-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-start justify-between gap-3 border border-border-button-default bg-background-secondary-default p-4 transition-colors hover:border-portal-active"
              >
                <div className="flex min-w-0 flex-1 flex-col items-start gap-3 sm:flex-row">
                  {item.photoSrc ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.photoSrc}
                      alt={item.title}
                      className="h-36 w-full shrink-0 border border-separator-border object-cover sm:h-16 sm:w-24"
                    />
                  ) : null}
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {item.isPinned ? <RiPushpinLine className="size-4 shrink-0 text-portal-active" aria-hidden="true" /> : null}
                      <strong className="text-body-medium font-semibold text-text-primary">{item.title}</strong>
                      <ToneChip tone="info" label={item.category.replace('_', ' ')} />
                      <ToneChip tone={item.isPublished ? 'success' : 'warning'} label={item.isPublished ? 'Published' : 'Draft'} />
                      {item.attachmentSrc ? <ToneChip tone="accent" label={item.attachmentFileName || 'Attachment'} /> : null}
                      {item.body ? <ToneChip tone="neutral" label="Full Details" /> : null}
                    </div>
                    <div className="text-caption-1-regular text-text-tertiary">
                      {formatDate(item.publishedDate)}
                      {item.referenceCode ? ` · ${item.referenceCode}` : ''}
                    </div>
                    <p className="line-clamp-2 text-body-2-regular text-text-secondary">{item.summary}</p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {item.isPublished ? (
                    <Link
                      href={`/news/${item.id}`}
                      className="inline-flex h-8 items-center gap-1 border border-border-button-default bg-background-primary-default px-2.5 text-caption-1-semibold text-portal-active hover:border-portal-active"
                    >
                      <span>View</span>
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
                    onClick={() => run(() => deleteNewsItemAction({id: item.id}), {onSuccess: () => router.refresh()})}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </SurfaceCard>
    </div>
  );
}
