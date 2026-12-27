'use client';

import {useEffect, useMemo, useRef, useState} from 'react';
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

type StoryFilter = 'ALL' | 'PUBLISHED' | 'DRAFT' | 'HOME';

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
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminSuccessStoryRow | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<StoryFilter>('ALL');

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

  const coverInputRef = useRef<HTMLInputElement>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState('');
  const [existingCoverSrc, setExistingCoverSrc] = useState<string | null>(null);
  const [removeCover, setRemoveCover] = useState(false);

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

  const stats = useMemo(
    () => ({
      total: items.length,
      published: items.filter((i) => i.isPublished).length,
      draft: items.filter((i) => !i.isPublished).length,
      home: items.filter((i) => i.isPublished && i.showOnHome).length,
    }),
    [items],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (filter === 'PUBLISHED' && !item.isPublished) return false;
      if (filter === 'DRAFT' && item.isPublished) return false;
      if (filter === 'HOME' && !(item.isPublished && item.showOnHome)) return false;
      if (!q) return true;
      const hay = `${item.title} ${item.titleHi ?? ''} ${item.summary} ${item.partnerName ?? ''} ${item.blockName ?? ''} ${item.category}`.toLowerCase();
      return hay.includes(q);
    });
  }, [items, search, filter]);
  const paged = usePagedList(filtered, 10);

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
    setSortOrder(String(items.length + 1));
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

  const closeEditor = () => {
    reset();
    setEditorOpen(false);
  };

  const startCreate = () => {
    reset();
    setEditorOpen(true);
    setSaveSuccess(null);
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
    setEditorOpen(true);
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
      closeEditor();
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

  const categoryLabel = (id: string) => STORY_TYPES.find((t) => t.id === id)?.label ?? id;

  if (editorOpen) {
    return (
      <div className="flex min-w-0 flex-col gap-4">
        {saveError || actionError ? <AlertBanner tone="danger" title={saveError || actionError || 'Error'} /> : null}
        <CmsEditorBar
          title={editingId ? 'Edit success story' : 'Add a success story'}
          description="Write the public story, add photos, then choose where it should appear."
          onBack={closeEditor}
        >
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <Button variant="ghost" onClick={closeEditor} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button
              variant="primary"
              leadingIcon={editingId ? RiEditLine : RiAddCircleLine}
              disabled={isSaving || !title.trim() || !summary.trim()}
              onClick={handleSave}
              className="w-full sm:w-auto"
            >
              {isSaving ? 'Saving…' : editingId ? 'Save story' : 'Publish story'}
            </Button>
          </div>
        </CmsEditorBar>

        <div className="flex min-w-0 flex-col gap-4 border border-border-button-default bg-background-primary-default p-3 sm:p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input label="Headline" value={title} onChange={setTitle} isRequired />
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
            <Select label="Block" selectedKey={blockName} onSelectionChange={(k) => k !== null && setBlockName(String(k))}>
              <SelectItem id="__none__">District-wide</SelectItem>
              {BLOCKS.map((b) => (
                <SelectItem key={b} id={b}>
                  {b}
                </SelectItem>
              ))}
            </Select>
            <Input label="Partner or agency" value={partnerName} onChange={setPartnerName} placeholder="e.g. CCL / ITI Gola" />
            <Input label="Outcome year" value={outcomeYear} onChange={setOutcomeYear} placeholder="2025-26" />
            <Input label="Display order" type="number" value={sortOrder} onChange={setSortOrder} />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input label="Key impact" value={impactMetric} onChange={setImpactMetric} placeholder="5,400+ students reached" />
            <Input label="Linked project slug" value={projectSlug} onChange={setProjectSlug} placeholder="upgradation-157-model-awcs" />
          </div>

          <Textarea label="Short summary" value={summary} onChange={setSummary} rows={3} isRequired />
          <Textarea label="Full story" value={storyBody} onChange={setStoryBody} rows={6} />

          <HindiFields>
            <Input label="Headline (Hindi)" value={titleHi} onChange={setTitleHi} />
            <Input label="Key impact (Hindi)" value={impactMetricHi} onChange={setImpactMetricHi} />
            <Textarea label="Short summary (Hindi)" value={summaryHi} onChange={setSummaryHi} rows={2} />
            <Textarea label="Full story (Hindi)" value={storyBodyHi} onChange={setStoryBodyHi} rows={4} />
          </HindiFields>

          <div className="grid grid-cols-1 gap-4 border-t border-separator-border pt-4 lg:grid-cols-2">
            <div className="flex min-w-0 flex-col gap-3 border border-border-button-default bg-background-secondary-default p-3 sm:p-4">
              <div className="flex items-center gap-2">
                <RiImageAddLine className="size-4 shrink-0 text-portal-active" aria-hidden="true" />
                <span className="text-body-2-semibold text-text-primary">Cover photo</span>
              </div>
              <label className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 border border-border-button-default bg-background-primary-default px-3 py-2 text-caption-1-semibold text-text-primary hover:border-portal-active sm:w-fit sm:justify-start">
                <RiUploadCloud2Line className="size-4 text-portal-active" aria-hidden="true" />
                <span>{coverFile ? 'Replace cover photo' : 'Upload cover photo'}</span>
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
                label="Or photo URL"
                value={imageUrl}
                onChange={(v) => {
                  setImageUrl(v);
                  if (v.trim()) setRemoveCover(false);
                }}
                placeholder="/illustrations/city/school.svg"
              />
              {shownCover ? (
                <div className="flex min-w-0 flex-wrap items-center gap-3 border border-separator-border bg-background-primary-default p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={shownCover} alt="Cover preview" className="h-16 w-24 shrink-0 object-cover" />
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

            <div className="flex min-w-0 flex-col gap-3 border border-border-button-default bg-background-secondary-default p-3 sm:p-4">
              <div className="flex items-center gap-2">
                <RiGalleryLine className="size-4 shrink-0 text-portal-active" aria-hidden="true" />
                <span className="text-body-2-semibold text-text-primary">More photos</span>
              </div>
              <label className="inline-flex min-h-10 w-full cursor-pointer items-center justify-center gap-1.5 border border-border-button-default bg-background-primary-default px-3 py-2 text-caption-1-semibold text-text-primary hover:border-portal-active sm:w-fit sm:justify-start">
                <RiUploadCloud2Line className="size-4 text-portal-active" aria-hidden="true" />
                <span>Add photos</span>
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
                  {extraFiles.length} new photo{extraFiles.length === 1 ? '' : 's'} selected
                </span>
              ) : null}
              <Textarea
                label="Or photo URLs, one per line"
                value={extraPhotoUrls}
                onChange={setExtraPhotoUrls}
                rows={2}
                placeholder="/illustrations/scenes/stories-people.svg"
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
                        <img src={p.src} alt="" className="h-14 w-20 object-cover" />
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
              Featured story
            </Checkbox>
            <Checkbox isSelected={isPublished} onChange={setIsPublished}>
              Published on /success-stories
            </Checkbox>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {saveError || actionError ? <AlertBanner tone="danger" title={saveError || actionError || 'Error'} /> : null}
      {saveSuccess ? <AlertBanner tone="success" title={saveSuccess} /> : null}

      <div className="grid min-w-0 grid-cols-2 gap-2 lg:grid-cols-4">
        <CmsStat label="Stories" value={stats.total} />
        <CmsStat label="Published" value={stats.published} />
        <CmsStat label="On homepage" value={stats.home} />
        <CmsStat label="Drafts" value={stats.draft} />
      </div>

      <div className="flex min-w-0 flex-col gap-3 border border-border-button-default bg-background-primary-default p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-body-medium text-text-primary">Homepage success stories</span>
            <ToneChip tone={homeEnabled ? 'success' : 'warning'} label={homeEnabled ? 'Visible' : 'Hidden'} />
          </div>
          <p className="text-caption-1-regular text-text-secondary">
            {stats.home} published {stats.home === 1 ? 'story is' : 'stories are'} marked to appear on the landing page.
          </p>
        </div>
        <Button
          size="small"
          variant={homeEnabled ? 'secondary' : 'primary'}
          leadingIcon={homeEnabled ? RiEyeOffLine : RiEyeLine}
          disabled={isActing}
          onClick={() => handleToggleHomeSection(!homeEnabled)}
          className="w-full sm:w-auto"
        >
          {homeEnabled ? 'Hide on homepage' : 'Show on homepage'}
        </Button>
      </div>

      <CmsToolbar
        search={search}
        onSearch={setSearch}
        searchPlaceholder="Search stories by title, partner or block"
        filters={
          <>
            <CmsFilterPill active={filter === 'ALL'} label={`All (${stats.total})`} onClick={() => setFilter('ALL')} />
            <CmsFilterPill active={filter === 'PUBLISHED'} label={`Published (${stats.published})`} onClick={() => setFilter('PUBLISHED')} />
            <CmsFilterPill active={filter === 'HOME'} label={`Homepage (${stats.home})`} onClick={() => setFilter('HOME')} />
            <CmsFilterPill active={filter === 'DRAFT'} label={`Drafts (${stats.draft})`} onClick={() => setFilter('DRAFT')} />
          </>
        }
        action={
          <Button variant="primary" leadingIcon={RiAddCircleLine} onClick={startCreate} className="w-full sm:w-auto">
            Add story
          </Button>
        }
      />

      {filtered.length === 0 ? (
        <EmptyStateCard
          title={items.length === 0 ? 'No success stories yet' : 'No stories match this search'}
          description={
            items.length === 0
              ? 'Add the first Ramgarh CSR success story to publish it on the public portal.'
              : 'Clear search or choose another filter to see more stories.'
          }
          action={
            items.length === 0 ? (
              <Button variant="primary" leadingIcon={RiAddCircleLine} onClick={startCreate}>
                Add story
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
              {item.coverSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.coverSrc}
                  alt=""
                  className="h-36 w-full shrink-0 border border-separator-border object-cover sm:h-20 sm:w-28"
                />
              ) : (
                <div className="flex h-36 w-full shrink-0 items-center justify-center border border-dashed border-separator-border bg-background-secondary-default text-caption-1-regular text-text-tertiary sm:h-20 sm:w-28">
                  No photo
                </div>
              )}
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  {item.isFeatured ? <RiStarFill className="size-4 shrink-0 text-portal-active" aria-hidden="true" /> : null}
                  <h3 className="min-w-0 break-words text-body-medium font-semibold text-text-primary">{item.title}</h3>
                  <ToneChip tone="info" label={categoryLabel(item.category)} />
                  <ToneChip tone={item.isPublished ? 'success' : 'warning'} label={item.isPublished ? 'Published' : 'Draft'} />
                  {item.showOnHome ? <ToneChip tone="accent" label="Homepage" /> : null}
                </div>
                <p className="break-words text-caption-1-regular text-text-tertiary">
                  {[item.blockName ?? 'District-wide', item.partnerName, item.outcomeYear].filter(Boolean).join(' · ')}
                </p>
                {item.impactMetric ? <p className="break-words text-caption-1-semibold text-portal-kpi-accent">{item.impactMetric}</p> : null}
                <p className="line-clamp-2 break-words text-body-2-regular text-text-secondary">{item.summary}</p>
              </div>
              <div className="flex w-full shrink-0 flex-wrap items-center gap-1.5 sm:w-auto">
                {item.isPublished ? (
                  <Link
                    href="/success-stories"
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
                  disabled={isActing}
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
        title="Delete this success story?"
        description={deleteTarget ? `“${deleteTarget.title}” will be removed from the public portal.` : ''}
        pending={isActing}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          const id = deleteTarget.id;
          void run(() => deleteSuccessStoryAction({id}), {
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
