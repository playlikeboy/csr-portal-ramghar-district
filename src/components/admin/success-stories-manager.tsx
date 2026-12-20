'use client';

import {useEffect, useRef, useState} from 'react';
import Link from 'next/link';
import {useRouter} from 'next/navigation';
import {
  RiAddCircleLine,
  RiDeleteBinLine,
  RiEditLine,
  RiExternalLinkLine,
  RiEyeLine,
  RiEyeOffLine,
  RiGalleryLine,
  RiImageAddLine,
  RiStarFill,
  RiUploadCloud2Line,
} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {Checkbox} from '@/components/base/checkbox/checkbox';
import {Input} from '@/components/base/input/input';
import {Select, SelectItem} from '@/components/base/select/select';
import {Textarea} from '@/components/base/textarea/textarea';
import {useActionRunner} from '@/components/monitoring/use-action-runner';
import {AlertBanner, EmptyStateCard, SurfaceCard, ToneChip} from '@/components/ui/common';
import {deleteSuccessStoryAction, toggleHomeSuccessStoriesSectionAction} from '@/server/actions/content';
import type {StoryCategory} from '@/server/db/schema';

export interface AdminStoryPhoto {
  id: string;
  src: string;
  caption: string | null;
}

export interface AdminSuccessStoryRow {
  id: string;
  title: string;
  titleHi: string | null;
  category: string;
  summary: string;
  summaryHi: string | null;
  storyBody: string | null;
  storyBodyHi: string | null;
  blockName: string | null;
  partnerName: string | null;
  impactMetric: string | null;
  impactMetricHi: string | null;
  outcomeYear: string | null;
  projectSlug: string | null;
  imageUrl: string | null;
  coverSrc: string | null;
  resolvedPhotos: AdminStoryPhoto[];
  showOnHome: boolean;
  isFeatured: boolean;
  sortOrder: number;
  isPublished: boolean;
  isDemo: boolean;
}

const STORY_TYPES: Array<{id: StoryCategory; label: string}> = [
  {id: 'PROJECT', label: 'CSR Project'},
  {id: 'EDUCATION', label: 'Education'},
  {id: 'HEALTH', label: 'Healthcare & Nutrition'},
  {id: 'WATER', label: 'Water & Sanitation'},
  {id: 'ENVIRONMENT', label: 'Environment'},
  {id: 'LIVELIHOOD', label: 'Livelihood & Skills'},
  {id: 'COMMUNITY', label: 'Community Initiative'},
  {id: 'PARTNERSHIP', label: 'Partnership'},
  {id: 'OTHER', label: 'Other Story'},
];

const BLOCKS = ['Ramgarh', 'Mandu', 'Patratu', 'Chitarpur', 'Dulmi', 'Gola'];

export function SuccessStoriesManager({
  items,
  homeSectionEnabled: initialHomeEnabled,
}: {
  items: AdminSuccessStoryRow[];
  homeSectionEnabled: boolean;
}) {
  const router = useRouter();
  const {run, isPending: isActing, error: actionError} = useActionRunner();
  const [homeEnabled, setHomeEnabled] = useState(initialHomeEnabled);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [titleHi, setTitleHi] = useState('');
  const [category, setCategory] = useState<StoryCategory>('PROJECT');
  const [blockName, setBlockName] = useState('__none__');
  const [partnerName, setPartnerName] = useState('');
  const [outcomeYear, setOutcomeYear] = useState('2025-26');
  const [projectSlug, setProjectSlug] = useState('');
  const [impactMetric, setImpactMetric] = useState('');
  const [impactMetricHi, setImpactMetricHi] = useState('');
  const [summary, setSummary] = useState('');
  const [summaryHi, setSummaryHi] = useState('');
  const [storyBody, setStoryBody] = useState('');
  const [storyBodyHi, setStoryBodyHi] = useState('');
  const [sortOrder, setSortOrder] = useState('1');
  const [showOnHome, setShowOnHome] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPublished, setIsPublished] = useState(true);

  // Cover photo state
  const coverInputRef = useRef<HTMLInputElement>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState('');
  const [existingCoverSrc, setExistingCoverSrc] = useState<string | null>(null);
  const [removeCover, setRemoveCover] = useState(false);

  // Extra photos (multi-photo per story)
  const extraInputRef = useRef<HTMLInputElement>(null);
  const [extraFiles, setExtraFiles] = useState<File[]>([]);
  const [extraPhotoUrls, setExtraPhotoUrls] = useState('');
  const [existingPhotos, setExistingPhotos] = useState<AdminStoryPhoto[]>([]);
  const [removedPhotoIds, setRemovedPhotoIds] = useState<string[]>([]);

  useEffect(() => {
    return () => {
      if (coverPreview) URL.revokeObjectURL(coverPreview);
    };
  }, [coverPreview]);

  const reset = () => {
    setEditingId(null);
    setTitle('');
    setTitleHi('');
    setCategory('PROJECT');
    setBlockName('__none__');
    setPartnerName('');
    setOutcomeYear('2025-26');
    setProjectSlug('');
    setImpactMetric('');
    setImpactMetricHi('');
    setSummary('');
    setSummaryHi('');
    setStoryBody('');
    setStoryBodyHi('');
    setSortOrder('1');
    setShowOnHome(true);
    setIsFeatured(false);
    setIsPublished(true);
    setCoverFile(null);
    if (coverPreview) URL.revokeObjectURL(coverPreview);
    setCoverPreview(null);
    setImageUrl('');
    setExistingCoverSrc(null);
    setRemoveCover(false);
    setExtraFiles([]);
    setExtraPhotoUrls('');
    setExistingPhotos([]);
    setRemovedPhotoIds([]);
    setSaveError(null);
    if (coverInputRef.current) coverInputRef.current.value = '';
    if (extraInputRef.current) extraInputRef.current.value = '';
  };

  const startEdit = (row: AdminSuccessStoryRow) => {
    setEditingId(row.id);
    setTitle(row.title);
    setTitleHi(row.titleHi ?? '');
    setCategory((STORY_TYPES.some((t) => t.id === row.category) ? row.category : 'PROJECT') as StoryCategory);
    setBlockName(row.blockName || '__none__');
    setPartnerName(row.partnerName ?? '');
    setOutcomeYear(row.outcomeYear ?? '');
    setProjectSlug(row.projectSlug ?? '');
    setImpactMetric(row.impactMetric ?? '');
    setImpactMetricHi(row.impactMetricHi ?? '');
    setSummary(row.summary);
    setSummaryHi(row.summaryHi ?? '');
    setStoryBody(row.storyBody ?? '');
    setStoryBodyHi(row.storyBodyHi ?? '');
    setSortOrder(String(row.sortOrder));
    setShowOnHome(row.showOnHome);
    setIsFeatured(row.isFeatured);
    setIsPublished(row.isPublished);
    setCoverFile(null);
    if (coverPreview) URL.revokeObjectURL(coverPreview);
    setCoverPreview(null);
    setImageUrl(row.imageUrl ?? '');
    setExistingCoverSrc(row.coverSrc);
    setRemoveCover(false);
    setExtraFiles([]);
    setExtraPhotoUrls('');
    setExistingPhotos(row.resolvedPhotos);
    setRemovedPhotoIds([]);
    setSaveError(null);
    setSaveSuccess(null);
    if (coverInputRef.current) coverInputRef.current.value = '';
    if (extraInputRef.current) extraInputRef.current.value = '';
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  async function handleToggleHomeSection(next: boolean) {
    setHomeEnabled(next);
    await run(() => toggleHomeSuccessStoriesSectionAction({enabled: next}), {
      onSuccess: () => router.refresh(),
    });
  }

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
      if (blockName !== '__none__') fd.set('blockName', blockName);
      if (partnerName.trim()) fd.set('partnerName', partnerName);
      if (outcomeYear.trim()) fd.set('outcomeYear', outcomeYear);
      if (projectSlug.trim()) fd.set('projectSlug', projectSlug);
      if (impactMetric.trim()) fd.set('impactMetric', impactMetric);
      if (impactMetricHi.trim()) fd.set('impactMetricHi', impactMetricHi);
      fd.set('summary', summary);
      if (summaryHi.trim()) fd.set('summaryHi', summaryHi);
      if (storyBody.trim()) fd.set('storyBody', storyBody);
      if (storyBodyHi.trim()) fd.set('storyBodyHi', storyBodyHi);
      fd.set('sortOrder', sortOrder || '10');
      fd.set('showOnHome', String(showOnHome));
      fd.set('isFeatured', String(isFeatured));
      fd.set('isPublished', String(isPublished));
      fd.set('removeCover', String(removeCover));
      if (!coverFile && !removeCover) fd.set('imageUrl', imageUrl.trim());
      if (coverFile) fd.set('coverPhoto', coverFile);
      for (const f of extraFiles) fd.append('extraPhotos', f);
      if (extraPhotoUrls.trim()) fd.set('extraPhotoUrls', extraPhotoUrls);
      if (removedPhotoIds.length > 0) fd.set('removePhotoIds', removedPhotoIds.join(','));

      const res = await fetch('/api/success-stories', {
        method: editingId ? 'PATCH' : 'POST',
        body: fd,
      });
      const json = (await res.json()) as {ok: boolean; error?: string};
      if (!res.ok || !json.ok) {
        setSaveError(json.error ?? 'Failed to save success story.');
        return;
      }
      setSaveSuccess(editingId ? 'Success story updated.' : 'Success story published.');
      reset();
      router.refresh();
    } catch {
      setSaveError('Network error while saving success story.');
    } finally {
      setIsSaving(false);
    }
  }

  const shownCover =
    coverPreview ??
    (!removeCover
      ? existingCoverSrc || (imageUrl.trim().startsWith('/') || imageUrl.trim().startsWith('https://') ? imageUrl.trim() : null)
      : null);

  return (
    <div className="flex flex-col gap-6">
      {saveError || actionError ? <AlertBanner tone="danger" title={saveError || actionError || 'Error'} /> : null}
      {saveSuccess ? <AlertBanner tone="success" title={saveSuccess} /> : null}

      {/* Landing Page Section Visibility Control */}
      <SurfaceCard
        title="Landing Page Success Stories Section"
        subtitle="Toggle whether the Success Stories highlight section appears on the public homepage."
        action={
          <Button
            size="small"
            variant={homeEnabled ? 'secondary' : 'primary'}
            leadingIcon={homeEnabled ? RiEyeOffLine : RiEyeLine}
            disabled={isActing}
            onClick={() => handleToggleHomeSection(!homeEnabled)}
          >
            {homeEnabled ? 'Hide on Homepage' : 'Show on Homepage'}
          </Button>
        }
      >
        <div className="flex flex-wrap items-center gap-3">
          <ToneChip
            tone={homeEnabled ? 'success' : 'warning'}
            label={homeEnabled ? 'Visible on Landing Page' : 'Hidden on Landing Page'}
          />
          <span className="text-body-2-regular text-text-secondary">
            {items.filter((i) => i.isPublished && i.showOnHome).length} published story/stories marked to appear on the homepage.
          </span>
        </div>
      </SurfaceCard>

      {/* Create / Edit Form */}
      <SurfaceCard title={editingId ? 'Edit Success Story' : 'Add New Success Story with Photos'}>
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Input label="Headline (English)" value={title} onChange={setTitle} isRequired />
            <Input label="Headline (Hindi, optional)" value={titleHi} onChange={setTitleHi} />
            <Select
              label="Category"
              selectedKey={category}
              onSelectionChange={(k) => k !== null && setCategory(String(k) as StoryCategory)}
            >
              {STORY_TYPES.map((c) => (
                <SelectItem key={c.id} id={c.id}>
                  {c.label}
                </SelectItem>
              ))}
            </Select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Select label="Block (optional)" selectedKey={blockName} onSelectionChange={(k) => k !== null && setBlockName(String(k))}>
              <SelectItem id="__none__">District-wide</SelectItem>
              {BLOCKS.map((b) => (
                <SelectItem key={b} id={b}>
                  {b}
                </SelectItem>
              ))}
            </Select>
            <Input label="Partner / Agency / SHG" value={partnerName} onChange={setPartnerName} placeholder="e.g. CCL / ITI Gola" />
            <Input label="Outcome Year" value={outcomeYear} onChange={setOutcomeYear} placeholder="2025-26" />
            <Input label="Sort Order" type="number" value={sortOrder} onChange={setSortOrder} />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Input label="Key Impact Metric (English)" value={impactMetric} onChange={setImpactMetric} placeholder="5,400+ students reached" />
            <Input label="Key Impact Metric (Hindi, optional)" value={impactMetricHi} onChange={setImpactMetricHi} placeholder="5,400+ छात्र लाभान्वित" />
            <Input label="Linked Project Slug (optional)" value={projectSlug} onChange={setProjectSlug} placeholder="upgradation-157-model-awcs" />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Textarea label="Short Summary (English)" value={summary} onChange={setSummary} rows={2} isRequired />
            <Textarea label="Short Summary (Hindi, optional)" value={summaryHi} onChange={setSummaryHi} rows={2} />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Textarea label="Full Story Narrative (English, optional)" value={storyBody} onChange={setStoryBody} rows={4} />
            <Textarea label="Full Story Narrative (Hindi, optional)" value={storyBodyHi} onChange={setStoryBodyHi} rows={4} />
          </div>

          {/* Cover Photo + Multi-Photo Uploads */}
          <div className="grid grid-cols-1 gap-4 border-t border-separator-border pt-4 lg:grid-cols-2">
            <div className="flex flex-col gap-3 border border-border-button-default bg-background-secondary-default p-4">
              <div className="flex items-center gap-2">
                <RiImageAddLine className="size-4 text-portal-active" aria-hidden="true" />
                <span className="text-body-2-semibold text-text-primary">Cover Photo</span>
              </div>

              <label className="inline-flex w-fit cursor-pointer items-center gap-1.5 border border-border-button-default bg-background-primary-default px-3 py-1.5 text-caption-1-semibold text-text-primary hover:border-portal-active">
                <RiUploadCloud2Line className="size-4 text-portal-active" aria-hidden="true" />
                <span>{coverFile ? 'Replace Cover Photo' : 'Upload Cover Photo (JPG/PNG/WEBP)'}</span>
                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0] ?? null;
                    if (coverPreview) URL.revokeObjectURL(coverPreview);
                    setCoverFile(f);
                    setRemoveCover(false);
                    setCoverPreview(f ? URL.createObjectURL(f) : null);
                  }}
                />
              </label>

              <Input
                label="Or Cover Photo URL (/gallery/... or https://...)"
                value={imageUrl}
                onChange={(v) => {
                  setImageUrl(v);
                  if (v.trim()) setRemoveCover(false);
                }}
                placeholder="/gallery/ramgarh-hunar-gola.jpg"
              />

              {shownCover ? (
                <div className="flex items-center gap-3 border border-separator-border bg-background-primary-default p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={shownCover} alt="Cover preview" className="h-14 w-22 shrink-0 object-cover" />
                  <button
                    type="button"
                    onClick={() => {
                      setCoverFile(null);
                      if (coverPreview) URL.revokeObjectURL(coverPreview);
                      setCoverPreview(null);
                      setImageUrl('');
                      setRemoveCover(true);
                      if (coverInputRef.current) coverInputRef.current.value = '';
                    }}
                    className="cursor-pointer text-caption-1-semibold text-text-error-primary hover:underline"
                  >
                    Remove cover photo
                  </button>
                </div>
              ) : null}
            </div>

            <div className="flex flex-col gap-3 border border-border-button-default bg-background-secondary-default p-4">
              <div className="flex items-center gap-2">
                <RiGalleryLine className="size-4 text-portal-active" aria-hidden="true" />
                <span className="text-body-2-semibold text-text-primary">Additional Story Photos (Multi-Photo)</span>
              </div>

              <label className="inline-flex w-fit cursor-pointer items-center gap-1.5 border border-border-button-default bg-background-primary-default px-3 py-1.5 text-caption-1-semibold text-text-primary hover:border-portal-active">
                <RiUploadCloud2Line className="size-4 text-portal-active" aria-hidden="true" />
                <span>Add Multiple Photos (JPG/PNG/WEBP)</span>
                <input
                  ref={extraInputRef}
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(e) => setExtraFiles(Array.from(e.target.files ?? []))}
                />
              </label>
              {extraFiles.length > 0 ? (
                <span className="text-caption-1-regular text-text-secondary">
                  {extraFiles.length} new photo file(s) selected: {extraFiles.map((f) => f.name).join(', ')}
                </span>
              ) : null}

              <Textarea
                label="Or Additional Photo URLs (one per line)"
                value={extraPhotoUrls}
                onChange={setExtraPhotoUrls}
                rows={2}
                placeholder="/gallery/patratu-valley.webp&#10;/gallery/damodar-rajrappa.webp"
              />

              {existingPhotos.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {existingPhotos.map((p) => {
                    const marked = removedPhotoIds.includes(p.id);
                    return (
                      <div
                        key={p.id}
                        className={`relative overflow-hidden border p-1 ${marked ? 'border-border-error-default opacity-45' : 'border-separator-border bg-background-primary-default'}`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={p.src} alt="" className="h-12 w-18 object-cover" />
                        <button
                          type="button"
                          onClick={() =>
                            setRemovedPhotoIds((prev) =>
                              prev.includes(p.id) ? prev.filter((x) => x !== p.id) : [...prev, p.id],
                            )
                          }
                          className="mt-1 block w-full cursor-pointer text-center text-[10px] font-semibold text-text-error-primary hover:underline"
                        >
                          {marked ? 'Undo' : 'Remove'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5">
            <Checkbox isSelected={showOnHome} onChange={setShowOnHome}>
              Show on landing page
            </Checkbox>
            <Checkbox isSelected={isFeatured} onChange={setIsFeatured}>
              Featured spotlight
            </Checkbox>
            <Checkbox isSelected={isPublished} onChange={setIsPublished}>
              Published on /success-stories
            </Checkbox>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              leadingIcon={editingId ? RiEditLine : RiAddCircleLine}
              disabled={isSaving || !title.trim() || !summary.trim()}
              onClick={handleSave}
            >
              {isSaving ? 'Saving…' : editingId ? 'Save Story' : 'Publish Success Story'}
            </Button>
            {editingId ? (
              <Button variant="ghost" onClick={reset}>
                Cancel edit
              </Button>
            ) : null}
          </div>
        </div>
      </SurfaceCard>

      {/* Existing Stories List */}
      <SurfaceCard title={`All Success Stories (${items.length})`}>
        {items.length === 0 ? (
          <EmptyStateCard title="No success stories yet" description="Create your first Ramgarh CSR success story above." />
        ) : (
          <div className="flex flex-col gap-3">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-start justify-between gap-3 border border-border-button-default bg-background-secondary-default p-4 transition-colors hover:border-portal-active"
              >
                <div className="flex min-w-0 flex-1 flex-col items-start gap-3 sm:flex-row">
                  {item.coverSrc ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.coverSrc}
                      alt={item.title}
                      className="h-36 w-full shrink-0 border border-separator-border object-cover sm:h-18 sm:w-28"
                    />
                  ) : null}
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {item.isFeatured ? <RiStarFill className="size-4 shrink-0 text-portal-active" aria-hidden="true" /> : null}
                      <strong className="text-body-medium font-semibold text-text-primary">{item.title}</strong>
                      <ToneChip tone="info" label={item.category} />
                      <ToneChip tone={item.isPublished ? 'success' : 'warning'} label={item.isPublished ? 'Published' : 'Draft'} />
                      {item.showOnHome ? <ToneChip tone="accent" label="On Home" /> : null}
                      {item.resolvedPhotos.length > 0 ? (
                        <ToneChip tone="neutral" label={`+${item.resolvedPhotos.length} photos`} />
                      ) : null}
                    </div>
                    <div className="text-caption-1-regular text-text-tertiary">
                      {[item.blockName, item.partnerName, item.outcomeYear, `Order #${item.sortOrder}`].filter(Boolean).join(' · ')}
                    </div>
                    {item.impactMetric ? (
                      <div className="text-caption-1-semibold text-portal-kpi-accent">{item.impactMetric}</div>
                    ) : null}
                    <p className="line-clamp-2 text-body-2-regular text-text-secondary">{item.summary}</p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <Link
                    href="/success-stories"
                    className="inline-flex h-8 items-center gap-1 border border-border-button-default bg-background-primary-default px-2.5 text-caption-1-semibold text-portal-active hover:border-portal-active"
                  >
                    <span>View</span>
                    <RiExternalLinkLine className="size-3.5" aria-hidden="true" />
                  </Link>
                  <Button size="small" variant="secondary" leadingIcon={RiEditLine} onClick={() => startEdit(item)}>
                    Edit
                  </Button>
                  <Button
                    size="small"
                    variant="danger"
                    iconOnly
                    aria-label={`Delete ${item.title}`}
                    leadingIcon={RiDeleteBinLine}
                    disabled={isActing}
                    onClick={() => run(() => deleteSuccessStoryAction({id: item.id}), {onSuccess: () => router.refresh()})}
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
