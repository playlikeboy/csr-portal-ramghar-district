'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {
  RiAddCircleLine,
  RiDeleteBinLine,
  RiEditLine,
  RiEyeLine,
  RiEyeOffLine,
  RiSlideshowLine,
} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {Checkbox} from '@/components/base/checkbox/checkbox';
import {Input} from '@/components/base/input/input';
import {Select, SelectItem} from '@/components/base/select/select';
import {Textarea} from '@/components/base/textarea/textarea';
import {useActionRunner} from '@/components/monitoring/use-action-runner';
import {AlertBanner, EmptyStateCard, SurfaceCard, ToneChip} from '@/components/ui/common';
import {deleteGalleryPhotoAction, updateGalleryPhotoAction} from '@/server/actions/content';
import type {GalleryCategory} from '@/server/db/schema';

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

const CATEGORIES: Array<{id: GalleryCategory; label: string}> = [
  {id: 'HERO', label: 'Hero Slide'},
  {id: 'DISTRICT', label: 'District Landmark'},
  {id: 'PROJECT', label: 'CSR Project Site'},
  {id: 'EVENT', label: 'District Event'},
  {id: 'AWARD', label: 'CSR Award'},
];

const BLOCKS = ['Ramgarh', 'Patratu', 'Chitarpur', 'Mandu', 'Gola', 'Dulmi'];

export function GalleryManager({items}: {items: AdminGalleryRow[]}) {
  const router = useRouter();
  const {run, isPending, error, setError} = useActionRunner();
  const [isUploading, setIsUploading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [titleHi, setTitleHi] = useState('');
  const [caption, setCaption] = useState('');
  const [captionHi, setCaptionHi] = useState('');
  const [category, setCategory] = useState<GalleryCategory>('DISTRICT');
  const [blockName, setBlockName] = useState('__none__');
  const [sourceCredit, setSourceCredit] = useState('District CSR Cell, Ramgarh');
  const [ctaHref, setCtaHref] = useState('/projects');
  const [sortOrder, setSortOrder] = useState('10');
  const [showInHero, setShowInHero] = useState(false);
  const [isPublished, setIsPublished] = useState(true);
  const [imageUrl, setImageUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);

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
    setSortOrder('10');
    setShowInHero(false);
    setIsPublished(true);
    setImageUrl('');
    setFile(null);
  };

  const startEdit = (row: AdminGalleryRow) => {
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
    setFile(null);
  };

  async function handleSave() {
    setError(null);
    const resolvedBlock = blockName === '__none__' ? null : blockName;

    if (editingId) {
      await run(
        () =>
          updateGalleryPhotoAction({
            id: editingId,
            title,
            titleHi,
            caption,
            captionHi,
            category,
            blockName: resolvedBlock,
            sourceCredit,
            ctaHref,
            showInHero,
            sortOrder: Number(sortOrder || 0),
            isPublished,
          }),
        {
          onSuccess: () => {
            resetForm();
            router.refresh();
          },
        },
      );
      return;
    }

    setIsUploading(true);
    try {
      const fd = new FormData();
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
      if (file) fd.set('file', file);
      else if (imageUrl.trim()) fd.set('imageUrl', imageUrl.trim());

      const res = await fetch('/api/gallery', {method: 'POST', body: fd});
      const json = (await res.json()) as {ok: boolean; error?: string};
      if (!res.ok || !json.ok) {
        setError(json.error ?? 'Failed to add gallery photo.');
        return;
      }
      resetForm();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setIsUploading(false);
    }
  }

  const busy = isPending || isUploading;

  return (
    <div className="flex flex-col gap-6">
      {error ? <AlertBanner tone="danger" title={error} /> : null}

      <SurfaceCard
        title={editingId ? 'Edit Gallery Photo' : 'Upload or Add Gallery Photo'}
        subtitle="Photos marked “Show in Hero Slider” appear on the public homepage banner."
      >
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Input label="Title (English)" value={title} onChange={setTitle} placeholder="e.g. Solar water tank at Dulmi" isRequired />
            <Input label="Title (Hindi, optional)" value={titleHi} onChange={setTitleHi} placeholder="दुलमी में सौर पेयजल टंकी" />
            <Select label="Category" selectedKey={category} onSelectionChange={(k: string | number | null) => k !== null && setCategory(String(k) as GalleryCategory)}>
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
            <Select label="Block (optional)" selectedKey={blockName} onSelectionChange={(k: string | number | null) => k !== null && setBlockName(String(k))}>
              <SelectItem id="__none__">District-wide</SelectItem>
              {BLOCKS.map((b) => (
                <SelectItem key={b} id={b}>
                  {b}
                </SelectItem>
              ))}
            </Select>
            <Input label="Credit / Source" value={sourceCredit} onChange={setSourceCredit} placeholder="ramgarh.nic.in / CSR Cell" />
            <Input label="CTA Link (optional)" value={ctaHref} onChange={setCtaHref} placeholder="/projects?block=Patratu" />
            <Input label="Display Order" type="number" value={sortOrder} onChange={setSortOrder} />
          </div>

          {!editingId ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="gallery-file-upload" className="text-body-2-medium text-text-primary">
                  Upload image file (JPG, PNG, WEBP up to 15 MB)
                </label>
                <input
                  id="gallery-file-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  className="block w-full rounded-xl border border-border-button-default bg-background-secondary-default px-3 py-2 text-body-2-regular text-text-primary file:me-3 file:rounded-lg file:border-0 file:bg-background-primary-default file:px-3 file:py-1 file:text-caption-1-semibold file:text-text-primary"
                />
              </div>
              <Input
                label="Or existing static path"
                value={imageUrl}
                onChange={setImageUrl}
                placeholder="/gallery/patratu-valley.webp"
                description="Used only if no file is uploaded above."
              />
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-5 pt-1">
            <Checkbox isSelected={showInHero} onChange={setShowInHero}>
              Show in Homepage Hero Slider
            </Checkbox>
            <Checkbox isSelected={isPublished} onChange={setIsPublished}>
              Published on Public Portal
            </Checkbox>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              leadingIcon={editingId ? RiEditLine : RiAddCircleLine}
              disabled={busy || !title.trim() || (!editingId && !file && !imageUrl.trim())}
              onClick={handleSave}
            >
              {isUploading ? 'Uploading photo…' : isPending ? 'Saving…' : editingId ? 'Save Changes' : 'Add to Gallery'}
            </Button>
            {editingId ? (
              <Button variant="ghost" onClick={resetForm}>
                Cancel edit
              </Button>
            ) : null}
          </div>
        </div>
      </SurfaceCard>

      <SurfaceCard title={`Gallery Photos (${items.length})`} subtitle="Manage order, hero slider visibility, and publication status.">
        {items.length === 0 ? (
          <EmptyStateCard title="No gallery photos yet" description="Upload a photo above to display it in the public gallery and hero slider." />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => (
              <article key={item.id} className="flex flex-col overflow-hidden rounded-3xl border border-border-button-default bg-background-secondary-default">
                <div className="relative aspect-[16/9] w-full overflow-hidden bg-background-tertiary-default">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={item.src} alt={item.title} className="h-full w-full object-cover" />
                  <div className="absolute start-2.5 top-2.5 flex flex-wrap gap-1">
                    {item.showInHero ? <ToneChip tone="info" label="Hero Slide" /> : null}
                    <ToneChip tone={item.isPublished ? 'success' : 'warning'} label={item.isPublished ? 'Published' : 'Hidden'} />
                  </div>
                </div>
                <div className="flex flex-1 flex-col gap-2 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-body-medium font-semibold text-text-primary">{item.title}</h3>
                    <span className="font-mono text-caption-1-regular text-text-tertiary">#{item.sortOrder}</span>
                  </div>
                  {item.caption ? <p className="line-clamp-2 text-body-2-regular text-text-secondary">{item.caption}</p> : null}
                  <div className="text-caption-1-regular text-text-tertiary">
                    {item.category}
                    {item.blockName ? ` · ${item.blockName}` : ''}
                  </div>
                  <div className="mt-auto flex flex-wrap items-center gap-1.5 border-t border-separator-border pt-3">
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
                      {item.showInHero ? 'Remove Hero' : 'Set Hero'}
                    </Button>
                    <Button
                      size="small"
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
                      size="small"
                      variant="danger"
                      iconOnly
                      aria-label={`Delete ${item.title}`}
                      leadingIcon={RiDeleteBinLine}
                      disabled={busy}
                      onClick={() =>
                        run(() => deleteGalleryPhotoAction({id: item.id}), {
                          onSuccess: () => router.refresh(),
                        })
                      }
                    />
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </SurfaceCard>
    </div>
  );
}
