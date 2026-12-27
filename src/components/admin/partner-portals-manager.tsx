'use client';

import {useMemo, useState} from 'react';
import {useRouter} from 'next/navigation';
import {RiAddCircleLine, RiArrowDownLine, RiArrowUpLine, RiDeleteBinLine, RiEditLine} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {Checkbox} from '@/components/base/checkbox/checkbox';
import {Input} from '@/components/base/input/input';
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
import {deletePartnerPortalAction, reorderPartnerPortalsAction} from '@/server/actions/home-showcase';
import {isExternalHref, type PartnerPortalItem} from '@/lib/home-showcase';

type Filter = 'ALL' | 'PUBLISHED' | 'DRAFT';

export function PartnerPortalsManager({items}: {items: PartnerPortalItem[]}) {
  const router = useRouter();
  const {run, isPending, error, setError} = useActionRunner();
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PartnerPortalItem | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('ALL');
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [subtitleEn, setSubtitleEn] = useState('');
  const [subtitleHi, setSubtitleHi] = useState('');
  const [href, setHref] = useState('');
  const [logoSrc, setLogoSrc] = useState('');
  const [external, setExternal] = useState(true);
  const [isPublished, setIsPublished] = useState(true);
  const [sortOrder, setSortOrder] = useState('1');
  const [file, setFile] = useState<File | null>(null);

  const ordered = useMemo(() => [...items].sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)), [items]);
  const stats = useMemo(
    () => ({
      total: ordered.length,
      published: ordered.filter((item) => item.isPublished).length,
      draft: ordered.filter((item) => !item.isPublished).length,
    }),
    [ordered],
  );
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ordered.filter((item) => {
      if (filter === 'PUBLISHED' && !item.isPublished) return false;
      if (filter === 'DRAFT' && item.isPublished) return false;
      if (!q) return true;
      return `${item.name} ${item.subtitleEn} ${item.subtitleHi} ${item.href}`.toLowerCase().includes(q);
    });
  }, [ordered, search, filter]);
  const paged = usePagedList(filtered, 10);

  const reset = () => {
    setEditingId(null);
    setName('');
    setSubtitleEn('');
    setSubtitleHi('');
    setHref('');
    setLogoSrc('');
    setExternal(true);
    setIsPublished(true);
    setSortOrder(String(ordered.length + 1));
    setFile(null);
    setError(null);
  };

  const startCreate = () => {
    reset();
    setEditorOpen(true);
    setSaveSuccess(null);
  };

  const startEdit = (row: PartnerPortalItem) => {
    setEditingId(row.id);
    setName(row.name);
    setSubtitleEn(row.subtitleEn);
    setSubtitleHi(row.subtitleHi);
    setHref(row.href);
    setLogoSrc(row.logoSrc);
    setExternal(row.external);
    setIsPublished(row.isPublished);
    setSortOrder(String(row.sortOrder));
    setFile(null);
    setError(null);
    setEditorOpen(true);
    setSaveSuccess(null);
  };

  async function handleSave() {
    setSaving(true);
    setError(null);
    try {
      const fd = new FormData();
      if (editingId) fd.set('id', editingId);
      fd.set('name', name);
      fd.set('subtitleEn', subtitleEn);
      fd.set('subtitleHi', subtitleHi);
      fd.set('href', href);
      fd.set('external', String(external || isExternalHref(href)));
      fd.set('isPublished', String(isPublished));
      fd.set('sortOrder', sortOrder);
      fd.set('logoSrc', logoSrc);
      if (file) fd.set('file', file);
      const res = await fetch('/api/partner-portals', {method: 'POST', body: fd});
      const json = (await res.json()) as {ok: boolean; error?: string};
      if (!res.ok || !json.ok) {
        setError(json.error ?? 'Failed to save partner portal.');
        return;
      }
      setSaveSuccess(editingId ? 'Partner portal updated.' : 'Partner portal added.');
      setEditorOpen(false);
      reset();
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  }

  async function move(row: PartnerPortalItem, dir: -1 | 1) {
    const idx = ordered.findIndex((item) => item.id === row.id);
    const swap = ordered[idx + dir];
    if (idx < 0 || !swap) return;
    await run(() =>
      reorderPartnerPortalsAction({
        updates: [
          {id: row.id, sortOrder: swap.sortOrder},
          {id: swap.id, sortOrder: row.sortOrder},
        ],
      }),
    );
  }

  if (editorOpen) {
    return (
      <div className="flex min-w-0 flex-col gap-4">
        <CmsEditorBar
          title={editingId ? 'Edit partner portal' : 'Add partner portal'}
          description="This entry appears on the landing page strip and the partners page."
          onBack={() => {
            setEditorOpen(false);
            reset();
          }}
        >
          <Button size="small" disabled={saving} onClick={handleSave}>
            {saving ? 'Saving…' : 'Save'}
          </Button>
        </CmsEditorBar>
        {error ? <AlertBanner tone="danger" title="Could not save" description={error} /> : null}
        <div className="grid min-w-0 grid-cols-1 gap-3 border border-border-button-default bg-background-primary-default p-4">
          <Input label="Name" value={name} onChange={setName} isRequired />
          <Input label="English subtitle" value={subtitleEn} onChange={setSubtitleEn} isRequired />
          <Input label="Link" value={href} onChange={setHref} placeholder="/partners or https://..." isRequired />
          <Input label="Logo path" value={logoSrc} onChange={setLogoSrc} placeholder="/partners/ccl.jpg" />
          <label className="flex flex-col gap-1 text-body-2-medium text-text-primary">
            Upload logo (JPG, PNG or WEBP)
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(event) => setFile(event.target.files?.[0] ?? null)}
              className="text-body-2-regular"
            />
          </label>
          <Input label="Sort order" value={sortOrder} onChange={setSortOrder} />
          <HindiFields>
            <Input label="Hindi subtitle" value={subtitleHi} onChange={setSubtitleHi} />
          </HindiFields>
          <Checkbox isSelected={external} onChange={setExternal}>
            Open link in a new tab
          </Checkbox>
          <Checkbox isSelected={isPublished} onChange={setIsPublished}>
            Show on the public website
          </Checkbox>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {saveSuccess ? <AlertBanner tone="success" title={saveSuccess} /> : null}
      {error ? <AlertBanner tone="danger" title="Could not update" description={error} /> : null}
      <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-3">
        <CmsStat label="Total" value={stats.total} />
        <CmsStat label="Published" value={stats.published} />
        <CmsStat label="Hidden" value={stats.draft} />
      </div>
      <CmsToolbar
        search={search}
        onSearch={setSearch}
        searchPlaceholder="Search partner portals"
        filters={
          <>
            <CmsFilterPill active={filter === 'ALL'} label="All" onClick={() => setFilter('ALL')} />
            <CmsFilterPill active={filter === 'PUBLISHED'} label="Published" onClick={() => setFilter('PUBLISHED')} />
            <CmsFilterPill active={filter === 'DRAFT'} label="Hidden" onClick={() => setFilter('DRAFT')} />
          </>
        }
        action={
          <Button size="small" leadingIcon={RiAddCircleLine} onClick={startCreate}>
            Add portal
          </Button>
        }
      />
      {paged.items.length === 0 ? (
        <EmptyStateCard title="No partner portals" description="Add a PSU, CSR partner or institutional portal for the landing page." />
      ) : (
        <div className="flex min-w-0 flex-col gap-2">
          {paged.items.map((row) => (
            <article key={row.id} className="flex min-w-0 flex-col gap-3 border border-border-button-default bg-background-primary-default p-3 sm:flex-row sm:items-center">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <div className="flex h-12 w-16 shrink-0 items-center justify-center border border-separator-border bg-portal-logo-surface p-1">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={row.logoSrc} alt="" className="max-h-9 max-w-full object-contain" />
                </div>
                <div className="min-w-0">
                  <div className="truncate text-body-semibold text-text-primary">{row.name}</div>
                  <div className="truncate text-caption-1-regular text-text-tertiary">{row.subtitleEn}</div>
                  <div className="truncate text-caption-1-regular text-text-secondary">{row.href}</div>
                </div>
              </div>
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <ToneChip tone={row.isPublished ? 'success' : 'warning'} label={row.isPublished ? 'Published' : 'Hidden'} />
                <Button size="small" variant="ghost" leadingIcon={RiArrowUpLine} disabled={isPending} onClick={() => move(row, -1)}>
                  Up
                </Button>
                <Button size="small" variant="ghost" leadingIcon={RiArrowDownLine} disabled={isPending} onClick={() => move(row, 1)}>
                  Down
                </Button>
                <Button size="small" variant="secondary" leadingIcon={RiEditLine} onClick={() => startEdit(row)}>
                  Edit
                </Button>
                <Button size="small" variant="ghost" leadingIcon={RiDeleteBinLine} onClick={() => setDeleteTarget(row)}>
                  Delete
                </Button>
              </div>
            </article>
          ))}
          <ListPagination
            page={paged.page}
            totalPages={paged.totalPages}
            total={paged.total}
            pageSize={paged.pageSize}
            onChange={paged.setPage}
          />
        </div>
      )}
      <ConfirmDeleteDialog
        open={Boolean(deleteTarget)}
        title="Delete this partner portal?"
        description={deleteTarget ? `${deleteTarget.name} will leave the landing page and partners list.` : ''}
        pending={isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await run(() => deletePartnerPortalAction({id: deleteTarget.id}), {
            onSuccess: () => setDeleteTarget(null),
          });
        }}
      />
    </div>
  );
}
