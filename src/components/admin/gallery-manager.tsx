'use client';

import {useEffect, useMemo, useRef, useState} from 'react';
import {useRouter} from 'next/navigation';
import {
  RiAddCircleLine,
  RiArrowDownLine,
  RiArrowUpLine,
  RiCloseLine,
  RiDeleteBinLine,
  RiEditLine,
  RiExternalLinkLine,
  RiEyeLine,
  RiEyeOffLine,
  RiImageAddLine,
  RiRestartLine,
  RiSlideshowLine,
  RiUploadCloud2Line,
} from '@remixicon/react';
import {Button, ButtonLink} from '@/components/base/buttons/button';
import {Checkbox} from '@/components/base/checkbox/checkbox';
import {Input} from '@/components/base/input/input';
import {Modal, ModalBody, ModalFooter, ModalHeader} from '@/components/base/modal/modal';
import {SearchField} from '@/components/base/search-field/search-field';
import {Select, SelectItem} from '@/components/base/select/select';
import {Textarea} from '@/components/base/textarea/textarea';
import {useActionRunner} from '@/components/monitoring/use-action-runner';
import {ListPagination, usePagedList} from '@/components/ui/list-pagination';
import {AlertBanner, EmptyStateCard, KpiTile, SurfaceCard, ToneChip} from '@/components/ui/common';
import {deleteGalleryPhotoAction, reorderGalleryPhotosAction, updateGalleryPhotoAction} from '@/server/actions/content';
import type {GalleryCategory} from '@/server/db/schema';
import {cx} from '@/utils/cx';

export interface AdminGalleryRow {
  id: string;
  src: string;
  title: string;
  titleHi: string | null;
  caption: string | null;
  captionHi: string | null;
  category: string;
  blockName: string | null;
  sourceCredit: string | null;
  ctaHref: string | null;
  showInHero: boolean;
  sortOrder: number;
  isPublished: boolean;
  isDemo: boolean;
}

interface BatchQueuedSlide {
  key: string;
  file: File;
  previewUrl: string;
  title: string;
  titleHi: string;
  caption: string;
  blockName: string;
  category: GalleryCategory;
  sortOrder: number;
}

const CATEGORIES: Array<{id: GalleryCategory; label: string}> = [
  {id: 'HERO', label: 'Hero Highlight'},
  {id: 'DISTRICT', label: 'District Landmark'},
  {id: 'PROJECT', label: 'CSR Project Site'},
  {id: 'EVENT', label: 'District Event'},
  {id: 'AWARD', label: 'CSR Award'},
  {id: 'EDUCATION', label: 'Education'},
  {id: 'HEALTH', label: 'Health'},
  {id: 'WATER', label: 'Water & Sanitation'},
  {id: 'LIVELIHOOD', label: 'Livelihood'},
  {id: 'INFRASTRUCTURE', label: 'Infrastructure'},
];

const BLOCKS = ['Ramgarh', 'Patratu', 'Chitarpur', 'Mandu', 'Gola', 'Dulmi'];
const CTA_PRESETS = ['/projects', '/impact', '/gallery', '/awards', '/news', '/map'];

function titleFromFilename(name: string): string {
  const base = name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!base) return 'District Slide';
  return base.replace(/\b\w/g, (ch) => ch.toUpperCase()).slice(0, 120);
}

export function GalleryManager({items}: {items: AdminGalleryRow[]}) {
  const router = useRouter();
  const formRef = useRef<HTMLDivElement>(null);
  const {run, isPending, error, setError} = useActionRunner();

  const [mode, setMode] = useState<'single' | 'batch'>('single');
  const [editorOpen, setEditorOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminGalleryRow | null>(null);

  // Filter state for admin list
  const [searchQuery, setSearchQuery] = useState('');
  const [filterScope, setFilterScope] = useState<string>('ALL');

  // Single add / edit fields
  const [title, setTitle] = useState('');
  const [titleHi, setTitleHi] = useState('');
  const [caption, setCaption] = useState('');
  const [captionHi, setCaptionHi] = useState('');
  const [category, setCategory] = useState<GalleryCategory>('DISTRICT');
  const [blockName, setBlockName] = useState('__none__');
  const [sourceCredit, setSourceCredit] = useState('District CSR Cell, Ramgarh');
  const [ctaHref, setCtaHref] = useState('/projects');
  const [sortOrder, setSortOrder] = useState(() => String(items.length + 1));
  const [showInHero, setShowInHero] = useState(false);
  const [isPublished, setIsPublished] = useState(true);
  const [imageUrl, setImageUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [filePreviewUrl, setFilePreviewUrl] = useState<string | null>(null);

  // Batch upload state
  const [batchFiles, setBatchFiles] = useState<BatchQueuedSlide[]>([]);
  const [batchCategory, setBatchCategory] = useState<GalleryCategory>('DISTRICT');
  const [batchBlock, setBatchBlock] = useState('__none__');
  const [batchCredit, setBatchCredit] = useState('District CSR Cell, Ramgarh');
  const [batchHero, setBatchHero] = useState(true);
  const [batchPublished, setBatchPublished] = useState(true);

  const selectSingleFile = (nextFile: File | null) => {
    if (filePreviewUrl) URL.revokeObjectURL(filePreviewUrl);
    setFile(nextFile);
    setFilePreviewUrl(nextFile ? URL.createObjectURL(nextFile) : null);
  };

  useEffect(() => {
    return () => {
      if (filePreviewUrl) URL.revokeObjectURL(filePreviewUrl);
    };
  }, [filePreviewUrl]);

  useEffect(() => {
    return () => {
      for (const q of batchFiles) URL.revokeObjectURL(q.previewUrl);
    };
  }, [batchFiles]);

  const stats = useMemo(
    () => ({
      total: items.length,
      published: items.filter((i) => i.isPublished).length,
      hero: items.filter((i) => i.showInHero).length,
      hidden: items.filter((i) => !i.isPublished).length,
    }),
    [items],
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (filterScope === 'HERO_SLIDER' && !item.showInHero) return false;
      if (filterScope === 'PUBLISHED' && !item.isPublished) return false;
      if (filterScope === 'HIDDEN' && item.isPublished) return false;
      if (!['ALL', 'HERO_SLIDER', 'PUBLISHED', 'HIDDEN'].includes(filterScope) && item.category !== filterScope) return false;
      if (q) {
        const hay = `${item.title} ${item.titleHi ?? ''} ${item.caption ?? ''} ${item.blockName ?? ''} ${item.sourceCredit ?? ''} ${item.category}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, searchQuery, filterScope]);
  const paged = usePagedList(filteredItems, 12);

  const resetForm = () => {
    setEditingId(null);
    setTitle('');
    setTitleHi('');
    setCaption('');
    setCaptionHi('');
    setCategory('DISTRICT');
    setBlockName('__none__');
    setSourceCredit('District CSR Cell, Ramgarh');
    setCtaHref('/projects');
    setSortOrder(String(items.length + 1));
    setShowInHero(false);
    setIsPublished(true);
    setImageUrl('');
    selectSingleFile(null);
    setUploadStatus(null);
    setEditorOpen(false);
  };

  const startCreate = (nextMode: 'single' | 'batch') => {
    resetForm();
    setMode(nextMode);
    setEditorOpen(true);
  };

  const startEdit = (row: AdminGalleryRow) => {
    setMode('single');
    setEditorOpen(true);
    setEditingId(row.id);
    setTitle(row.title);
    setTitleHi(row.titleHi ?? '');
    setCaption(row.caption ?? '');
    setCaptionHi(row.captionHi ?? '');
    setCategory((CATEGORIES.some((c) => c.id === row.category) ? row.category : 'DISTRICT') as GalleryCategory);
    setBlockName(row.blockName && BLOCKS.includes(row.blockName) ? row.blockName : '__none__');
    setSourceCredit(row.sourceCredit ?? '');
    setCtaHref(row.ctaHref ?? '');
    setSortOrder(String(row.sortOrder));
    setShowInHero(row.showInHero);
    setIsPublished(row.isPublished);
    setImageUrl(row.src);
    selectSingleFile(null);
    setError(null);
    setUploadStatus(null);
  };

  async function handleSaveSingle() {
    setError(null);
    setUploadStatus(null);
    const resolvedBlock = blockName === '__none__' ? null : blockName;

    setIsUploading(true);
    try {
      const fd = new FormData();
      if (editingId) fd.set('id', editingId);
      fd.set('title', title);
      if (titleHi.trim()) fd.set('titleHi', titleHi);
      if (caption.trim()) fd.set('caption', caption);
      if (captionHi.trim()) fd.set('captionHi', captionHi);
      fd.set('category', category);
      if (resolvedBlock) fd.set('blockName', resolvedBlock);
      if (sourceCredit.trim()) fd.set('sourceCredit', sourceCredit);
      if (ctaHref.trim()) fd.set('ctaHref', ctaHref);
      fd.set('showInHero', String(showInHero));
      fd.set('sortOrder', sortOrder || '10');
      fd.set('isPublished', String(isPublished));
      if (file) {
        fd.set('file', file);
      } else if (imageUrl.trim() && !imageUrl.trim().startsWith('/api/gallery/')) {
        fd.set('imageUrl', imageUrl.trim());
      }

      const res = await fetch('/api/gallery', {method: editingId ? 'PATCH' : 'POST', body: fd});
      const json = (await res.json()) as {ok: boolean; error?: string};
      if (!res.ok || !json.ok) {
        setError(json.error ?? 'Failed to save gallery slide.');
        return;
      }
      setUploadStatus(editingId ? 'Slide updated.' : 'Slide added to gallery.');
      resetForm();
      setEditorOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setIsUploading(false);
    }
  }

  function addBatchFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    const baseOrder = items.length + batchFiles.length + 1;
    const added: BatchQueuedSlide[] = Array.from(fileList).map((f, idx) => ({
      key: `${f.name}-${f.size}-${Date.now()}-${idx}`,
      file: f,
      previewUrl: URL.createObjectURL(f),
      title: titleFromFilename(f.name),
      titleHi: '',
      caption: '',
      blockName: batchBlock,
      category: batchCategory,
      sortOrder: baseOrder + idx,
    }));
    setBatchFiles((prev) => [...prev, ...added]);
  }

  async function handleBatchUpload() {
    if (batchFiles.length === 0) return;
    setError(null);
    setIsUploading(true);
    let uploaded = 0;

    try {
      for (let idx = 0; idx < batchFiles.length; idx++) {
        const entry = batchFiles[idx];
        setUploadStatus(`Uploading slide ${idx + 1} of ${batchFiles.length}: ${entry.title}`);
        const fd = new FormData();
        fd.set('title', entry.title || titleFromFilename(entry.file.name));
        if (entry.titleHi.trim()) fd.set('titleHi', entry.titleHi.trim());
        if (entry.caption.trim()) fd.set('caption', entry.caption.trim());
        fd.set('category', entry.category);
        if (entry.blockName !== '__none__') fd.set('blockName', entry.blockName);
        if (batchCredit.trim()) fd.set('sourceCredit', batchCredit.trim());
        fd.set('ctaHref', '/gallery');
        fd.set('showInHero', String(batchHero));
        fd.set('sortOrder', String(entry.sortOrder));
        fd.set('isPublished', String(batchPublished));
        fd.set('file', entry.file);

        const res = await fetch('/api/gallery', {method: 'POST', body: fd});
        const json = (await res.json()) as {ok: boolean; error?: string};
        if (!res.ok || !json.ok) {
          setError(`Stopped at slide "${entry.title}": ${json.error ?? 'Upload failed'}`);
          break;
        }
        uploaded++;
      }

      if (uploaded === batchFiles.length) {
        for (const q of batchFiles) URL.revokeObjectURL(q.previewUrl);
        setBatchFiles([]);
        setUploadStatus(`Uploaded ${uploaded} slide(s) cleanly.`);
        setEditorOpen(false);
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Batch upload failed.');
    } finally {
      setIsUploading(false);
    }
  }

  function swapOrder(idxA: number, idxB: number) {
    const a = items[idxA];
    const b = items[idxB];
    if (!a || !b) return;
    const nextOrderA = b.sortOrder === a.sortOrder ? (idxA < idxB ? b.sortOrder + 1 : Math.max(0, b.sortOrder - 1)) : b.sortOrder;
    const nextOrderB = a.sortOrder;
    void run(
      () =>
        reorderGalleryPhotosAction({
          updates: [
            {id: a.id, sortOrder: nextOrderA},
            {id: b.id, sortOrder: nextOrderB},
          ],
        }),
      {onSuccess: () => router.refresh()},
    );
  }

  const busy = isPending || isUploading;
  const activePreviewSrc = filePreviewUrl ?? (imageUrl.trim() ? imageUrl.trim() : null);
  const categoryLabel = (cat: string) => CATEGORIES.find((c) => c.id === cat)?.label ?? cat;

  return (
    <div className="flex min-w-0 flex-col gap-5 sm:gap-6">
      <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiTile label="Total slides" value={String(stats.total)} definition="All photos registered in gallery." />
        <KpiTile label="Published live" value={String(stats.published)} definition="Visible on public /gallery." />
        <KpiTile label="Hero slider slides" value={String(stats.hero)} definition="Shown in homepage & gallery slideshows." />
        <KpiTile label="Hidden drafts" value={String(stats.hidden)} definition="Saved in admin only." />
      </div>

      {error ? <AlertBanner tone="danger" title={error} /> : null}
      {uploadStatus ? <AlertBanner tone="info" title={uploadStatus} /> : null}

      {editorOpen ? (
      <div ref={formRef} className="min-w-0">
        <SurfaceCard
          title={
            editingId
              ? `Edit slide — ${title || 'Selected photo'}`
              : mode === 'batch'
                ? 'Upload multiple slides'
                : 'Add a gallery slide'
          }
          subtitle="Fill the photo details, then save. You can return to the slide list at any time."
          action={
            <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
              {!editingId ? (
                <div className="inline-flex w-full border border-border-button-default bg-background-secondary-default p-0.5 sm:w-auto">
                  <button
                    type="button"
                    onClick={() => setMode('single')}
                    className={cx(
                      'flex-1 cursor-pointer px-3 py-1.5 text-center text-caption-1-semibold transition-colors sm:flex-initial sm:py-1',
                      mode === 'single' ? 'bg-portal-active text-portal-navy-foreground' : 'text-text-secondary hover:text-text-primary',
                    )}
                  >
                    Single slide
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('batch')}
                    className={cx(
                      'inline-flex flex-1 cursor-pointer items-center justify-center gap-1.5 px-3 py-1.5 text-caption-1-semibold transition-colors sm:flex-initial sm:py-1',
                      mode === 'batch' ? 'bg-portal-active text-portal-navy-foreground' : 'text-text-secondary hover:text-text-primary',
                    )}
                  >
                    <RiImageAddLine className="size-3.5 shrink-0" aria-hidden="true" />
                    <span>Multiple slides</span>
                  </button>
                </div>
              ) : null}
              <Button size="small" variant="ghost" onClick={resetForm}>
                Back to slides
              </Button>
              <ButtonLink href="/gallery" target="_blank" size="small" variant="secondary" trailingIcon={RiExternalLinkLine}>
                View gallery
              </ButtonLink>
            </div>
          }
        >
          {mode === 'single' ? (
            <div className="flex flex-col gap-4">
              <div className="grid min-w-0 grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="flex min-w-0 flex-col gap-3 lg:col-span-8">
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    <Input label="Title (English)" value={title} onChange={setTitle} placeholder="e.g. Solar water tank at Dulmi" isRequired />
                    <Input label="Title (Hindi, optional)" value={titleHi} onChange={setTitleHi} placeholder="दुलमी में सौर पेयजल टंकी" />
                    <Select
                      label="Category"
                      selectedKey={category}
                      onSelectionChange={(k: string | number | null) => k !== null && setCategory(String(k) as GalleryCategory)}
                    >
                      {CATEGORIES.map((c) => (
                        <SelectItem key={c.id} id={c.id}>
                          {c.label}
                        </SelectItem>
                      ))}
                    </Select>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Textarea label="Caption (English, optional)" value={caption} onChange={setCaption} rows={2} />
                    <Textarea label="Caption (Hindi, optional)" value={captionHi} onChange={setCaptionHi} rows={2} />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                    <Select
                      label="Block (optional)"
                      selectedKey={blockName}
                      onSelectionChange={(k: string | number | null) => k !== null && setBlockName(String(k))}
                    >
                      <SelectItem id="__none__">District-wide</SelectItem>
                      {BLOCKS.map((b) => (
                        <SelectItem key={b} id={b}>
                          {b}
                        </SelectItem>
                      ))}
                    </Select>
                    <Input label="Credit / Source" value={sourceCredit} onChange={setSourceCredit} placeholder="ramgarh.nic.in / CSR Cell" />
                    <div className="flex flex-col gap-1">
                      <Input label="CTA Link (optional)" value={ctaHref} onChange={setCtaHref} placeholder="/projects?block=Patratu" />
                      <div className="flex flex-wrap gap-1">
                        {CTA_PRESETS.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setCtaHref(preset)}
                            className="cursor-pointer border border-separator-border bg-background-secondary-default px-1.5 py-0.5 text-[11px] text-text-secondary hover:border-portal-active hover:text-text-primary"
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                    </div>
                    <Input label="Slide Order #" type="number" value={sortOrder} onChange={setSortOrder} />
                  </div>
                </div>

                {/* Live Thumbnail Preview + Replace Photo Control */}
                <div className="flex min-w-0 flex-col gap-2.5 border border-separator-border bg-background-secondary-default p-3 lg:col-span-4">
                  <span className="text-caption-1-semibold uppercase tracking-wide text-text-tertiary">
                    {editingId ? 'Slide Photo (Replace Anytime)' : 'Slide Photo Preview'}
                  </span>
                  <div className="relative aspect-[16/9] w-full overflow-hidden border border-border-button-default bg-background-tertiary-default">
                    {activePreviewSrc ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={activePreviewSrc} alt={title || 'Preview'} className="size-full object-cover" />
                    ) : (
                      <div className="flex size-full flex-col items-center justify-center gap-1 text-text-tertiary">
                        <RiUploadCloud2Line className="size-6" aria-hidden="true" />
                        <span className="text-caption-1-regular">Choose JPG, PNG, or WEBP</span>
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="gallery-file-upload" className="text-caption-1-semibold text-text-primary">
                      {editingId ? 'Upload replacement image (optional)' : 'Upload image file (up to 15 MB)'}
                    </label>
                    <input
                      id="gallery-file-upload"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => selectSingleFile(e.target.files?.[0] ?? null)}
                      className="block w-full min-w-0 max-w-full overflow-hidden border border-border-button-default bg-background-primary-default px-2.5 py-1.5 text-caption-1-regular text-text-primary file:me-2.5 file:border-0 file:bg-background-secondary-default file:px-2.5 file:py-1 file:text-caption-1-semibold file:text-text-primary"
                    />
                  </div>
                  <Input
                    label="Or Image Path / HTTPS URL"
                    value={imageUrl}
                    onChange={setImageUrl}
                    placeholder="/illustrations/scenes/cover-gallery.svg"
                    hint="Used when no file above is selected."
                  />
                </div>
              </div>

              <div className="flex flex-col gap-4 border-t border-separator-border pt-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-4 sm:gap-5">
                  <Checkbox isSelected={showInHero} onChange={setShowInHero}>
                    Show in Hero Slideshow (Home &amp; Gallery)
                  </Checkbox>
                  <Checkbox isSelected={isPublished} onChange={setIsPublished}>
                    Published on Public Portal
                  </Checkbox>
                </div>

                <div className="flex w-full flex-wrap gap-2 sm:w-auto">
                  {editingId ? (
                    <Button variant="ghost" onClick={resetForm} className="w-full sm:w-auto">
                      Cancel edit
                    </Button>
                  ) : null}
                  <Button
                    variant="primary"
                    leadingIcon={editingId ? RiEditLine : RiAddCircleLine}
                    disabled={busy || !title.trim() || (!editingId && !file && !imageUrl.trim())}
                    onClick={handleSaveSingle}
                    className="w-full sm:w-auto"
                  >
                    {isUploading ? 'Uploading…' : editingId ? 'Save All Changes' : 'Add Slide to Gallery'}
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex min-w-0 flex-col gap-4">
              <div className="grid min-w-0 grid-cols-1 gap-3 border border-separator-border bg-background-secondary-default p-3 sm:grid-cols-2 sm:p-4 lg:grid-cols-4">
                <Select
                  label="Default Category"
                  selectedKey={batchCategory}
                  onSelectionChange={(k: string | number | null) => k !== null && setBatchCategory(String(k) as GalleryCategory)}
                >
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c.id} id={c.id}>
                      {c.label}
                    </SelectItem>
                  ))}
                </Select>
                <Select
                  label="Default Block"
                  selectedKey={batchBlock}
                  onSelectionChange={(k: string | number | null) => k !== null && setBatchBlock(String(k))}
                >
                  <SelectItem id="__none__">District-wide</SelectItem>
                  {BLOCKS.map((b) => (
                    <SelectItem key={b} id={b}>
                      {b}
                    </SelectItem>
                  ))}
                </Select>
                <Input label="Default Source / Credit" value={batchCredit} onChange={setBatchCredit} />
                <div className="flex flex-col justify-end gap-2">
                  <Checkbox isSelected={batchHero} onChange={setBatchHero}>
                    Include in Hero Slider
                  </Checkbox>
                  <Checkbox isSelected={batchPublished} onChange={setBatchPublished}>
                    Publish immediately
                  </Checkbox>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label htmlFor="gallery-batch-upload" className="text-body-2-medium text-text-primary">
                  Select multiple slide images (JPG, PNG, WEBP up to 15 MB each)
                </label>
                <input
                  id="gallery-batch-upload"
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    addBatchFiles(e.target.files);
                    e.currentTarget.value = '';
                  }}
                  className="block w-full min-w-0 max-w-full overflow-hidden border border-dashed border-portal-active bg-background-secondary-default px-3 py-4 text-body-2-regular text-text-primary file:me-3 file:border-0 file:bg-portal-active file:px-3 file:py-1.5 file:text-caption-1-semibold file:text-portal-navy-foreground sm:px-4 sm:file:me-4 sm:file:px-3.5"
                />
              </div>

              {batchFiles.length > 0 ? (
                <div className="flex flex-col gap-3">
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                    {batchFiles.map((q, idx) => (
                      <div key={q.key} className="flex min-w-0 flex-col gap-3 border border-border-button-default bg-background-secondary-default p-3 sm:flex-row">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={q.previewUrl} alt={q.title} className="h-36 w-full shrink-0 border border-separator-border object-cover sm:h-20 sm:w-28" />
                        <div className="flex min-w-0 flex-1 flex-col gap-2">
                          <div className="flex min-w-0 items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <Input
                                label="Slide title"
                                value={q.title}
                                onChange={(val) =>
                                  setBatchFiles((prev) => prev.map((item, i) => (i === idx ? {...item, title: val} : item)))
                                }
                              />
                            </div>
                            <Button
                              size="xs"
                              variant="ghost"
                              iconOnly
                              aria-label="Remove from queue"
                              leadingIcon={RiCloseLine}
                              onClick={() => {
                                URL.revokeObjectURL(q.previewUrl);
                                setBatchFiles((prev) => prev.filter((_, i) => i !== idx));
                              }}
                            />
                          </div>
                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                            <Select
                              label="Block"
                              selectedKey={q.blockName}
                              onSelectionChange={(k: string | number | null) =>
                                k !== null &&
                                setBatchFiles((prev) => prev.map((item, i) => (i === idx ? {...item, blockName: String(k)} : item)))
                              }
                            >
                              <SelectItem id="__none__">District-wide</SelectItem>
                              {BLOCKS.map((b) => (
                                <SelectItem key={b} id={b}>
                                  {b}
                                </SelectItem>
                              ))}
                            </Select>
                            <Input
                              label="Order #"
                              type="number"
                              value={String(q.sortOrder)}
                              onChange={(val) =>
                                setBatchFiles((prev) =>
                                  prev.map((item, i) => (i === idx ? {...item, sortOrder: Number(val) || 0} : item)),
                                )
                              }
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-col gap-2 border-t border-separator-border pt-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                    <span className="text-body-2-regular text-text-secondary">
                      {batchFiles.length} slide(s) queued for upload
                    </span>
                    <div className="flex w-full flex-wrap gap-2 sm:w-auto">
                      <Button
                        variant="ghost"
                        disabled={busy}
                        className="w-full sm:w-auto"
                        onClick={() => {
                          for (const q of batchFiles) URL.revokeObjectURL(q.previewUrl);
                          setBatchFiles([]);
                        }}
                      >
                        Clear Queue
                      </Button>
                      <Button variant="primary" leadingIcon={RiUploadCloud2Line} disabled={busy} onClick={handleBatchUpload} className="w-full sm:w-auto">
                        {isUploading ? 'Uploading slides…' : `Upload ${batchFiles.length} Slide(s)`}
                      </Button>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>
          )}
        </SurfaceCard>
      </div>
      ) : (
      <>
      <div className="flex min-w-0 flex-col gap-3 border border-border-button-default bg-background-primary-default p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="text-body-medium text-text-primary">Gallery slides</span>
          <span className="text-caption-1-regular text-text-secondary">
            Search, reorder, and publish photos. Add a slide only when you need to upload or edit.
          </span>
        </div>
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <ButtonLink href="/gallery" target="_blank" size="small" variant="secondary" trailingIcon={RiExternalLinkLine} className="w-full sm:w-auto">
            View gallery
          </ButtonLink>
          <Button size="small" variant="secondary" leadingIcon={RiImageAddLine} onClick={() => startCreate('batch')} className="flex-1 sm:flex-none">
            Upload many
          </Button>
          <Button size="small" variant="primary" leadingIcon={RiAddCircleLine} onClick={() => startCreate('single')} className="flex-1 sm:flex-none">
            Add slide
          </Button>
        </div>
      </div>

      <SurfaceCard
        title={`Managed slides (${filteredItems.length} of ${items.length})`}
        subtitle="Reorder with the arrows, set hero visibility, or open a slide to edit it."
        action={
          searchQuery || filterScope !== 'ALL' ? (
            <Button
              size="xs"
              variant="secondary"
              leadingIcon={RiRestartLine}
              className="w-full sm:w-auto"
              onClick={() => {
                setSearchQuery('');
                setFilterScope('ALL');
              }}
            >
              Reset filter
            </Button>
          ) : null
        }
      >
        <div className="flex min-w-0 flex-col gap-4">
          <div className="grid min-w-0 grid-cols-1 gap-3 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-5">
              <SearchField
                label="Search managed slides"
                aria-label="Search managed slides"
                placeholder="Search title, caption, block or source..."
                value={searchQuery}
                onChange={setSearchQuery}
                onClear={() => setSearchQuery('')}
              />
            </div>
            <div id="managed-gallery-slides" className="flex min-w-0 flex-wrap items-center gap-1.5 lg:col-span-7 lg:justify-end">
              {[
                {id: 'ALL', label: `All (${items.length})`},
                {id: 'HERO_SLIDER', label: `Hero Slider (${stats.hero})`},
                {id: 'PUBLISHED', label: `Published (${stats.published})`},
                {id: 'HIDDEN', label: `Hidden (${stats.hidden})`},
              ].map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setFilterScope(pill.id)}
                  className={cx(
                    'cursor-pointer whitespace-nowrap border px-3 py-1.5 text-caption-1-semibold transition-colors',
                    filterScope === pill.id
                      ? 'border-portal-active bg-portal-active text-portal-navy-foreground'
                      : 'border-border-button-default bg-background-secondary-default text-text-secondary hover:border-portal-active hover:text-text-primary',
                  )}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>

          {filteredItems.length === 0 ? (
            <EmptyStateCard
              title={items.length === 0 ? 'No gallery slides yet' : 'No slides match this filter'}
              description={
                items.length === 0
                  ? 'Use Add slide or Upload many to publish photos to the public gallery and hero slider.'
                  : 'Clear the search filter to view all slides.'
              }
            />
          ) : (
            <div className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {paged.items.map((item) => {
                const fullIdx = items.findIndex((x) => x.id === item.id);
                const visibleIdx = filteredItems.findIndex((x) => x.id === item.id);
                const isFirst = fullIdx <= 0;
                const isLast = fullIdx === items.length - 1;
                const displayOrder = visibleIdx + 1;

                return (
                  <article
                    key={item.id}
                    className={cx(
                      'flex min-w-0 flex-col overflow-hidden border bg-background-secondary-default transition-all duration-150 hover:shadow-sm',
                      editingId === item.id
                        ? 'border-portal-active ring-2 ring-border-focus-ring'
                        : 'border-border-button-default hover:border-portal-active',
                    )}
                  >
                    <div className="relative aspect-[16/9] w-full overflow-hidden border-b border-separator-border bg-background-tertiary-default">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={item.src} alt={item.title} className="size-full object-cover" />
                      <div className="absolute start-2 top-2 flex flex-wrap gap-1">
                        {item.showInHero ? <ToneChip tone="info" label="Hero Slide" /> : null}
                        <ToneChip tone={item.isPublished ? 'success' : 'warning'} label={item.isPublished ? 'Published' : 'Hidden'} />
                      </div>
                      <span className="absolute end-2 top-2 border border-border-button-default bg-portal-navy px-2 py-0.5 font-mono text-[11px] font-semibold text-portal-navy-foreground">
                        #{displayOrder}
                      </span>
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col gap-2 p-3 sm:p-4">
                      <div className="flex min-w-0 items-start justify-between gap-2">
                        <h3 className="break-words text-body-semibold text-text-primary">{item.title}</h3>
                      </div>
                      {item.caption ? <p className="line-clamp-2 text-body-2-regular text-text-secondary">{item.caption}</p> : null}
                      <div className="text-caption-1-regular text-text-tertiary">
                        {categoryLabel(item.category)}
                        {item.blockName ? ` · ${item.blockName}` : ' · District-wide'}
                      </div>

                      <div className="mt-auto flex flex-col gap-2 border-t border-separator-border pt-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-1.5">
                        <div className="flex flex-wrap items-center gap-1">
                          <Button size="small" variant="secondary" leadingIcon={RiEditLine} onClick={() => startEdit(item)}>
                            Edit
                          </Button>
                          <Button
                            size="small"
                            variant="ghost"
                            leadingIcon={RiSlideshowLine}
                            disabled={busy}
                            onClick={() =>
                              run(
                                () =>
                                  updateGalleryPhotoAction({
                                    id: item.id,
                                    title: item.title,
                                    titleHi: item.titleHi,
                                    caption: item.caption,
                                    captionHi: item.captionHi,
                                    category: item.category as GalleryCategory,
                                    blockName: item.blockName,
                                    sourceCredit: item.sourceCredit,
                                    ctaHref: item.ctaHref,
                                    showInHero: !item.showInHero,
                                    sortOrder: item.sortOrder,
                                    isPublished: item.isPublished,
                                  }),
                                {onSuccess: () => router.refresh()},
                              )
                            }
                          >
                            {item.showInHero ? 'Hero On' : 'Set Hero'}
                          </Button>
                        </div>

                        <div className="flex items-center gap-1">
                          <Button
                            size="xs"
                            variant="ghost"
                            iconOnly
                            aria-label={`Move ${item.title} up`}
                            leadingIcon={RiArrowUpLine}
                            disabled={busy || isFirst}
                            onClick={() => swapOrder(fullIdx, fullIdx - 1)}
                          />
                          <Button
                            size="xs"
                            variant="ghost"
                            iconOnly
                            aria-label={`Move ${item.title} down`}
                            leadingIcon={RiArrowDownLine}
                            disabled={busy || isLast}
                            onClick={() => swapOrder(fullIdx, fullIdx + 1)}
                          />
                          <Button
                            size="xs"
                            variant="ghost"
                            iconOnly
                            aria-label={item.isPublished ? 'Hide photo' : 'Publish photo'}
                            leadingIcon={item.isPublished ? RiEyeOffLine : RiEyeLine}
                            disabled={busy}
                            onClick={() =>
                              run(
                                () =>
                                  updateGalleryPhotoAction({
                                    id: item.id,
                                    title: item.title,
                                    titleHi: item.titleHi,
                                    caption: item.caption,
                                    captionHi: item.captionHi,
                                    category: item.category as GalleryCategory,
                                    blockName: item.blockName,
                                    sourceCredit: item.sourceCredit,
                                    ctaHref: item.ctaHref,
                                    showInHero: item.showInHero,
                                    sortOrder: item.sortOrder,
                                    isPublished: !item.isPublished,
                                  }),
                                {onSuccess: () => router.refresh()},
                              )
                            }
                          />
                          <Button
                            size="xs"
                            variant="danger"
                            iconOnly
                            aria-label={`Delete ${item.title}`}
                            leadingIcon={RiDeleteBinLine}
                            disabled={busy}
                            onClick={() => setDeleteTarget(item)}
                          />
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
          {filteredItems.length > 0 ? (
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
        </div>
      </SurfaceCard>
      </>
      )}

      {/* Safe Delete Confirmation Modal */}
      <Modal isOpen={deleteTarget !== null} onOpenChange={(open: boolean) => !open && setDeleteTarget(null)} size="sm" isDismissable>
        {deleteTarget ? (
          <>
            <ModalHeader
              title="Delete gallery slide?"
              description={`“${deleteTarget.title}” will be removed permanently from both the public gallery and hero slider.`}
            />
            <ModalBody>
              <div className="aspect-[16/9] w-full overflow-hidden border border-separator-border bg-background-secondary-default">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={deleteTarget.src} alt={deleteTarget.title} className="size-full object-cover" />
              </div>
            </ModalBody>
            <ModalFooter>
              <div className="flex w-full flex-wrap justify-end gap-2">
                <Button variant="ghost" size="small" onClick={() => setDeleteTarget(null)} className="w-full sm:w-auto">
                  Cancel
                </Button>
                <Button
                  variant="danger"
                  size="small"
                  className="w-full sm:w-auto"
                  leadingIcon={RiDeleteBinLine}
                  disabled={busy}
                  onClick={() => {
                    const id = deleteTarget.id;
                    setDeleteTarget(null);
                    void run(() => deleteGalleryPhotoAction({id}), {
                      onSuccess: () => {
                        if (editingId === id) resetForm();
                        router.refresh();
                      },
                    });
                  }}
                >
                  Delete Permanently
                </Button>
              </div>
            </ModalFooter>
          </>
        ) : null}
      </Modal>
    </div>
  );
}
