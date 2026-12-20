'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {RiAddCircleLine, RiAwardLine, RiDeleteBinLine, RiEditLine} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {Checkbox} from '@/components/base/checkbox/checkbox';
import {Input} from '@/components/base/input/input';
import {Select, SelectItem} from '@/components/base/select/select';
import {Textarea} from '@/components/base/textarea/textarea';
import {useActionRunner} from '@/components/monitoring/use-action-runner';
import {AlertBanner, EmptyStateCard, SurfaceCard, ToneChip} from '@/components/ui/common';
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

export function AwardsManager({items}: {items: AdminAwardRow[]}) {
  const router = useRouter();
  const {run, isPending, error} = useActionRunner();
  const [editingId, setEditingId] = useState<string | null>(null);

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
          reset();
          router.refresh();
        },
      },
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {error ? <AlertBanner tone="danger" title={error} /> : null}

      <SurfaceCard title={editingId ? 'Edit District CSR Award' : 'Add District CSR Award'}>
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Input label="Award Title (English)" value={title} onChange={setTitle} isRequired />
            <Input label="Award Title (Hindi, optional)" value={titleHi} onChange={setTitleHi} />
            <Input label="Award Year" value={awardYear} onChange={setAwardYear} placeholder="2025-26" isRequired />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Input label="Category" value={category} onChange={setCategory} isRequired />
            <Input label="Recipient Partner / Agency" value={recipientName} onChange={setRecipientName} isRequired />
            <Input label="Linked Project (optional)" value={projectTitle} onChange={setProjectTitle} />
            <Select label="Block (optional)" selectedKey={blockName} onSelectionChange={(k: string | number | null) => k !== null && setBlockName(String(k))}>
              <SelectItem id="__none__">District-wide</SelectItem>
              {BLOCKS.map((b) => (
                <SelectItem key={b} id={b}>
                  {b}
                </SelectItem>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Textarea label="Citation Summary (English)" value={summary} onChange={setSummary} rows={2} isRequired />
            <Textarea label="Citation Summary (Hindi, optional)" value={summaryHi} onChange={setSummaryHi} rows={2} />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input label="Citation / Order Ref (optional)" value={citationRef} onChange={setCitationRef} placeholder="RGH-CSR-AWD/2026/01" />
            <div className="flex items-end pb-2">
              <Checkbox isSelected={isPublished} onChange={setIsPublished}>
                Published on /awards
              </Checkbox>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="primary"
              leadingIcon={editingId ? RiEditLine : RiAddCircleLine}
              disabled={isPending || !title.trim() || !awardYear.trim() || !recipientName.trim() || !summary.trim()}
              onClick={handleSave}
            >
              {isPending ? 'Saving…' : editingId ? 'Save Award' : 'Publish Award'}
            </Button>
            {editingId ? (
              <Button variant="ghost" onClick={reset}>
                Cancel edit
              </Button>
            ) : null}
          </div>
        </div>
      </SurfaceCard>

      <SurfaceCard title={`District CSR Awards (${items.length})`}>
        {items.length === 0 ? (
          <EmptyStateCard title="No awards published yet" description="Add district CSR recognition awards above." />
        ) : (
          <div className="flex flex-col gap-3">
            {items.map((item) => (
              <div key={item.id} className="flex flex-wrap items-start justify-between gap-3 rounded-none border border-border-button-default bg-background-secondary-default p-4 transition-colors hover:border-portal-active">
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <RiAwardLine className="size-4 text-accent-600" aria-hidden="true" />
                    <strong className="text-body-medium font-semibold text-text-primary">{item.title}</strong>
                    <ToneChip tone="info" label={item.awardYear} />
                    <ToneChip tone={item.isPublished ? 'success' : 'warning'} label={item.isPublished ? 'Published' : 'Draft'} />
                  </div>
                  <div className="text-body-2-medium text-text-secondary">
                    {item.recipientName} · {item.category}
                    {item.blockName ? ` · ${item.blockName}` : ''}
                  </div>
                  <p className="text-body-2-regular text-text-secondary">{item.summary}</p>
                </div>
                <div className="flex items-center gap-1.5">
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
                    onClick={() => run(() => deleteAwardEntryAction({id: item.id}), {onSuccess: () => router.refresh()})}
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
