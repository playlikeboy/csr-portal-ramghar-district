'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {RiAddCircleLine, RiDeleteBinLine, RiEditLine, RiPushpinLine} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {Checkbox} from '@/components/base/checkbox/checkbox';
import {Input} from '@/components/base/input/input';
import {Select, SelectItem} from '@/components/base/select/select';
import {Textarea} from '@/components/base/textarea/textarea';
import {useActionRunner} from '@/components/monitoring/use-action-runner';
import {AlertBanner, EmptyStateCard, SurfaceCard, ToneChip} from '@/components/ui/common';
import {formatDate} from '@/lib/format';
import {deleteNewsItemAction, saveNewsItemAction} from '@/server/actions/content';
import type {NewsCategory} from '@/server/db/schema';

export interface AdminNewsRow {
  id: string;
  title: string;
  titleHi: string | null;
  category: string;
  summary: string;
  summaryHi: string | null;
  publishedDate: string;
  referenceCode: string | null;
  linkUrl: string | null;
  isPinned: boolean;
  isPublished: boolean;
  isDemo: boolean;
}

const NEWS_TYPES: Array<{id: NewsCategory; label: string}> = [
  {id: 'CIRCULAR', label: 'Circular'},
  {id: 'NOTICE', label: 'Notice'},
  {id: 'EVENT', label: 'Event'},
  {id: 'UPDATE', label: 'Update'},
];

export function NewsManager({items}: {items: AdminNewsRow[]}) {
  const router = useRouter();
  const {run, isPending, error} = useActionRunner();
  const [editingId, setEditingId] = useState<string | null>(null);

  const todayIso = new Date().toISOString().slice(0, 10);
  const [title, setTitle] = useState('');
  const [titleHi, setTitleHi] = useState('');
  const [category, setCategory] = useState<NewsCategory>('UPDATE');
  const [publishedDate, setPublishedDate] = useState(todayIso);
  const [referenceCode, setReferenceCode] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [summary, setSummary] = useState('');
  const [summaryHi, setSummaryHi] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [isPublished, setIsPublished] = useState(true);

  const reset = () => {
    setEditingId(null);
    setTitle('');
    setTitleHi('');
    setCategory('UPDATE');
    setPublishedDate(todayIso);
    setReferenceCode('');
    setLinkUrl('');
    setSummary('');
    setSummaryHi('');
    setIsPinned(false);
    setIsPublished(true);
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
    setIsPinned(row.isPinned);
    setIsPublished(row.isPublished);
  };

  async function handleSave() {
    await run(
      () =>
        saveNewsItemAction({
          id: editingId,
          title,
          titleHi,
          category,
          summary,
          summaryHi,
          publishedDate,
          referenceCode,
          linkUrl,
          isPinned,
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

      <SurfaceCard title={editingId ? 'Edit News / Circular' : 'Publish News, Circular or Event'}>
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Input label="Headline (English)" value={title} onChange={setTitle} isRequired />
            <Input label="Headline (Hindi, optional)" value={titleHi} onChange={setTitleHi} />
            <Select label="Type" selectedKey={category} onSelectionChange={(k: string | number | null) => k !== null && setCategory(String(k) as NewsCategory)}>
              {NEWS_TYPES.map((c) => (
                <SelectItem key={c.id} id={c.id}>
                  {c.label}
                </SelectItem>
              ))}
            </Select>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input label="Published Date" type="date" value={publishedDate} onChange={setPublishedDate} isRequired />
            <Input label="Circular / Ref No. (optional)" value={referenceCode} onChange={setReferenceCode} placeholder="DC-RGH/CSR/2026/..." />
            <Input label="Action Link (optional)" value={linkUrl} onChange={setLinkUrl} placeholder="/projects or https://..." />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Textarea label="Summary (English)" value={summary} onChange={setSummary} rows={2} isRequired />
            <Textarea label="Summary (Hindi, optional)" value={summaryHi} onChange={setSummaryHi} rows={2} />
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
              disabled={isPending || !title.trim() || !publishedDate || !summary.trim()}
              onClick={handleSave}
            >
              {isPending ? 'Saving…' : editingId ? 'Save Update' : 'Publish Update'}
            </Button>
            {editingId ? (
              <Button variant="ghost" onClick={reset}>
                Cancel edit
              </Button>
            ) : null}
          </div>
        </div>
      </SurfaceCard>

      <SurfaceCard title={`News & Updates (${items.length})`}>
        {items.length === 0 ? (
          <EmptyStateCard title="No updates published yet" description="Publish circulars, notices, or events above." />
        ) : (
          <div className="flex flex-col gap-3">
            {items.map((item) => (
              <div key={item.id} className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-border-button-default bg-background-secondary-default p-4">
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    {item.isPinned ? <RiPushpinLine className="size-4 text-accent-600" aria-hidden="true" /> : null}
                    <strong className="text-body-medium font-semibold text-text-primary">{item.title}</strong>
                    <ToneChip tone="info" label={item.category} />
                    <ToneChip tone={item.isPublished ? 'success' : 'warning'} label={item.isPublished ? 'Published' : 'Draft'} />
                  </div>
                  <div className="text-caption-1-regular text-text-tertiary">
                    {formatDate(item.publishedDate)}
                    {item.referenceCode ? ` · ${item.referenceCode}` : ''}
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
