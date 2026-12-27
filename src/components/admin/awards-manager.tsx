'use client';

import {useMemo, useState} from 'react';
import {useRouter} from 'next/navigation';
import {RiAddCircleLine, RiAwardLine, RiDeleteBinLine, RiEditLine} from '@remixicon/react';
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
import {deleteAwardEntryAction, saveAwardEntryAction} from '@/server/actions/content';

export interface AdminAwardRow {
  id: string;
  title: string;
  titleHi: string | null;
  awardYear: string;
  category: string;
  recipientName: string;
  projectTitle: string | null;
  blockName: string | null;
  summary: string;
  summaryHi: string | null;
  citationRef: string | null;
  isPublished: boolean;
  isDemo: boolean;
}

const BLOCKS = ['Ramgarh', 'Patratu', 'Chitarpur', 'Mandu', 'Gola', 'Dulmi'];
type AwardFilter = 'ALL' | 'PUBLISHED' | 'DRAFT';

export function AwardsManager({items}: {items: AdminAwardRow[]}) {
  const router = useRouter();
  const {run, isPending, error} = useActionRunner();
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminAwardRow | null>(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<AwardFilter>('ALL');
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [titleHi, setTitleHi] = useState('');
  const [awardYear, setAwardYear] = useState('2025-26');
  const [category, setCategory] = useState('Education & Digital Literacy');
  const [recipientName, setRecipientName] = useState('');
  const [projectTitle, setProjectTitle] = useState('');
  const [blockName, setBlockName] = useState('__none__');
  const [citationRef, setCitationRef] = useState('');
  const [summary, setSummary] = useState('');
  const [summaryHi, setSummaryHi] = useState('');
  const [isPublished, setIsPublished] = useState(true);

  const stats = useMemo(
    () => ({
      total: items.length,
      published: items.filter((i) => i.isPublished).length,
      draft: items.filter((i) => !i.isPublished).length,
      years: new Set(items.map((i) => i.awardYear)).size,
    }),
    [items],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (filter === 'PUBLISHED' && !item.isPublished) return false;
      if (filter === 'DRAFT' && item.isPublished) return false;
      if (!q) return true;
      const hay = `${item.title} ${item.recipientName} ${item.category} ${item.awardYear} ${item.blockName ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [items, search, filter]);
  const paged = usePagedList(filtered, 10);

  const reset = () => {
    setEditingId(null);
    setTitle('');
    setTitleHi('');
    setAwardYear('2025-26');
    setCategory('Education & Digital Literacy');
    setRecipientName('');
    setProjectTitle('');
    setBlockName('__none__');
    setCitationRef('');
    setSummary('');
    setSummaryHi('');
    setIsPublished(true);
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

  const startEdit = (row: AdminAwardRow) => {
    setEditingId(row.id);
    setTitle(row.title);
    setTitleHi(row.titleHi ?? '');
    setAwardYear(row.awardYear);
    setCategory(row.category);
    setRecipientName(row.recipientName);
    setProjectTitle(row.projectTitle ?? '');
    setBlockName(row.blockName && BLOCKS.includes(row.blockName) ? row.blockName : '__none__');
    setCitationRef(row.citationRef ?? '');
    setSummary(row.summary);
    setSummaryHi(row.summaryHi ?? '');
    setIsPublished(row.isPublished);
    setEditorOpen(true);
    setSaveSuccess(null);
  };

  async function handleSave() {
    await run(
      () =>
        saveAwardEntryAction({
          id: editingId,
          title,
          titleHi,
          awardYear,
          category,
          recipientName,
          projectTitle,
          blockName: blockName === '__none__' ? null : blockName,
          summary,
          summaryHi,
          citationRef,
          isPublished,
        }),
      {
        onSuccess: () => {
          setSaveSuccess(editingId ? 'Award updated.' : 'Award published.');
          closeEditor();
          router.refresh();
        },
      },
    );
  }

  if (editorOpen) {
    return (
      <div className="flex min-w-0 flex-col gap-4">
        {error ? <AlertBanner tone="danger" title={error} /> : null}
        <CmsEditorBar
          title={editingId ? 'Edit district award' : 'Add a district award'}
          description="Record the recipient, year and citation that will appear on /awards."
          onBack={closeEditor}
        >
          <div className="flex w-full flex-wrap gap-2 sm:w-auto">
            <Button variant="ghost" onClick={closeEditor} className="w-full sm:w-auto">
              Cancel
            </Button>
            <Button
              variant="primary"
              leadingIcon={editingId ? RiEditLine : RiAddCircleLine}
              disabled={isPending || !title.trim() || !awardYear.trim() || !recipientName.trim() || !summary.trim()}
              onClick={handleSave}
              className="w-full sm:w-auto"
            >
              {isPending ? 'Saving…' : editingId ? 'Save award' : 'Publish award'}
            </Button>
          </div>
        </CmsEditorBar>

        <div className="flex min-w-0 flex-col gap-4 border border-border-button-default bg-background-primary-default p-3 sm:p-5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input label="Award title" value={title} onChange={setTitle} isRequired />
            <Input label="Award year" value={awardYear} onChange={setAwardYear} placeholder="2025-26" isRequired />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Input label="Category" value={category} onChange={setCategory} isRequired />
            <Input label="Recipient" value={recipientName} onChange={setRecipientName} isRequired />
            <Input label="Linked project" value={projectTitle} onChange={setProjectTitle} />
            <Select label="Block" selectedKey={blockName} onSelectionChange={(k: string | number | null) => k !== null && setBlockName(String(k))}>
              <SelectItem id="__none__">District-wide</SelectItem>
              {BLOCKS.map((b) => (
                <SelectItem key={b} id={b}>
                  {b}
                </SelectItem>
              ))}
            </Select>
          </div>
          <Textarea label="Citation summary" value={summary} onChange={setSummary} rows={3} isRequired />
          <Input label="Citation / order reference" value={citationRef} onChange={setCitationRef} placeholder="RGH-CSR-AWD/2026/01" />
          <HindiFields>
            <Input label="Award title (Hindi)" value={titleHi} onChange={setTitleHi} />
            <Textarea label="Citation summary (Hindi)" value={summaryHi} onChange={setSummaryHi} rows={2} />
          </HindiFields>
          <Checkbox isSelected={isPublished} onChange={setIsPublished}>
            Published on /awards
          </Checkbox>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {error ? <AlertBanner tone="danger" title={error} /> : null}
      {saveSuccess ? <AlertBanner tone="success" title={saveSuccess} /> : null}

      <div className="grid min-w-0 grid-cols-2 gap-2 lg:grid-cols-4">
        <CmsStat label="Awards" value={stats.total} />
        <CmsStat label="Published" value={stats.published} />
        <CmsStat label="Years" value={stats.years} />
        <CmsStat label="Drafts" value={stats.draft} />
      </div>

      <CmsToolbar
        search={search}
        onSearch={setSearch}
        searchPlaceholder="Search awards by title, recipient or year"
        filters={
          <>
            <CmsFilterPill active={filter === 'ALL'} label={`All (${stats.total})`} onClick={() => setFilter('ALL')} />
            <CmsFilterPill active={filter === 'PUBLISHED'} label={`Published (${stats.published})`} onClick={() => setFilter('PUBLISHED')} />
            <CmsFilterPill active={filter === 'DRAFT'} label={`Drafts (${stats.draft})`} onClick={() => setFilter('DRAFT')} />
          </>
        }
        action={
          <Button variant="primary" leadingIcon={RiAddCircleLine} onClick={startCreate} className="w-full sm:w-auto">
            Add award
          </Button>
        }
      />

      {filtered.length === 0 ? (
        <EmptyStateCard
          title={items.length === 0 ? 'No awards yet' : 'No awards match this search'}
          description={items.length === 0 ? 'Add district CSR recognition awards for the public awards page.' : 'Clear search or choose another filter.'}
          action={
            items.length === 0 ? (
              <Button variant="primary" leadingIcon={RiAddCircleLine} onClick={startCreate}>
                Add award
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
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <RiAwardLine className="size-4 shrink-0 text-portal-active" aria-hidden="true" />
                  <h3 className="min-w-0 break-words text-body-medium font-semibold text-text-primary">{item.title}</h3>
                  <ToneChip tone="info" label={item.awardYear} />
                  <ToneChip tone={item.isPublished ? 'success' : 'warning'} label={item.isPublished ? 'Published' : 'Draft'} />
                </div>
                <p className="break-words text-body-2-medium text-text-secondary">
                  {item.recipientName} · {item.category}
                  {item.blockName ? ` · ${item.blockName}` : ''}
                </p>
                <p className="line-clamp-2 break-words text-body-2-regular text-text-secondary">{item.summary}</p>
              </div>
              <div className="flex w-full shrink-0 flex-wrap items-center gap-1.5 sm:w-auto">
                <Button size="small" variant="secondary" leadingIcon={RiEditLine} onClick={() => startEdit(item)}>
                  Edit
                </Button>
                <Button
                  size="small"
                  variant="danger"
                  iconOnly
                  aria-label={`Delete ${item.title}`}
                  leadingIcon={RiDeleteBinLine}
                  disabled={isPending}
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
        title="Delete this award?"
        description={deleteTarget ? `“${deleteTarget.title}” will be removed from /awards.` : ''}
        pending={isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (!deleteTarget) return;
          const id = deleteTarget.id;
          void run(() => deleteAwardEntryAction({id}), {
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
