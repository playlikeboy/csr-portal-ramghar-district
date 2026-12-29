'use client';

import {useMemo, useState} from 'react';
import {RiAddCircleLine, RiArrowDownLine, RiArrowUpLine, RiDeleteBinLine, RiEditLine, RiEyeLine, RiEyeOffLine} from '@remixicon/react';
import {CmsEditorBar, CmsFilterPill, CmsToolbar, ConfirmDeleteDialog, HindiFields} from '@/components/admin/cms-ui';
import {Button} from '@/components/base/buttons/button';
import {Checkbox} from '@/components/base/checkbox/checkbox';
import {Input} from '@/components/base/input/input';
import {Select, SelectItem} from '@/components/base/select/select';
import {Textarea} from '@/components/base/textarea/textarea';
import {useActionRunner} from '@/components/monitoring/use-action-runner';
import {AlertBanner, EmptyStateCard, ToneChip} from '@/components/ui/common';
import {ListPagination, usePagedList} from '@/components/ui/list-pagination';
import {SCHEME_CATEGORIES, SCHEME_CATEGORY_LABELS, SCHEME_LEVEL_LABELS, SCHEME_LEVELS, type GovScheme, type SchemeCategory, type SchemeLevel} from '@/lib/gov-schemes';
import {deleteSchemeAction, reorderSchemeAction, saveSchemeAction, setSchemePublishedAction} from '@/server/actions/gov-schemes';

type Filter = 'ALL' | 'PUBLISHED' | 'HIDDEN';
type Draft = Omit<GovScheme, 'id'> & {id: string | null};

const EMPTY: Draft = {
  id: null,
  nameEn: '',
  nameHi: '',
  level: 'STATE',
  category: 'WOMEN',
  benefitEn: '',
  benefitHi: '',
  whoEn: '',
  whoHi: '',
  applyEn: '',
  applyHi: '',
  link: '',
  isPublished: true,
  updatedAt: '',
};

export function SchemesManager({schemes}: {schemes: GovScheme[]}) {
  const [draft, setDraft] = useState<Draft | null>(null);
  if (draft) return <SchemeEditor initial={draft} onClose={() => setDraft(null)} />;
  return <SchemeList schemes={schemes} onAdd={() => setDraft(EMPTY)} onEdit={setDraft} />;
}

function SchemeEditor({initial, onClose}: {initial: Draft; onClose: () => void}) {
  const {run, isPending, error, fieldError} = useActionRunner();
  const [draft, setDraft] = useState(initial);
  const set = <K extends keyof Draft>(key: K) => (value: Draft[K]) => setDraft((d) => ({...d, [key]: value}));
  const problem = (key: keyof Draft) => ({isInvalid: Boolean(fieldError(key)), errorMessage: fieldError(key)});
  const save = () => run(() => saveSchemeAction(draft), {onSuccess: onClose});

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <CmsEditorBar title={initial.id ? 'Edit scheme' : 'Add scheme'} description="Shown on the public Schemes page." onBack={onClose}>
        <Button size="small" disabled={isPending} onClick={save}>
          {isPending ? 'Saving…' : 'Save'}
        </Button>
      </CmsEditorBar>
      {error ? <AlertBanner tone="danger" title="Could not save" description={error} /> : null}
      <div className="grid min-w-0 grid-cols-1 gap-3 border border-border-button-default bg-background-primary-default p-4">
        <Input label="Scheme name" value={draft.nameEn} onChange={set('nameEn')} maxLength={140} isRequired {...problem('nameEn')} />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Select label="Run by" selectedKey={draft.level} onSelectionChange={(k) => k !== null && set('level')(String(k) as SchemeLevel)}>
            {SCHEME_LEVELS.map((key) => (
              <SelectItem key={key} id={key}>
                {SCHEME_LEVEL_LABELS[key].en}
              </SelectItem>
            ))}
          </Select>
          <Select label="Type" selectedKey={draft.category} onSelectionChange={(k) => k !== null && set('category')(String(k) as SchemeCategory)}>
            {SCHEME_CATEGORIES.map((key) => (
              <SelectItem key={key} id={key}>
                {SCHEME_CATEGORY_LABELS[key].en}
              </SelectItem>
            ))}
          </Select>
        </div>
        <Input label="Benefit" value={draft.benefitEn} onChange={set('benefitEn')} placeholder="₹2,500 every month" maxLength={220} isRequired {...problem('benefitEn')} />
        <Textarea label="Who can apply" value={draft.whoEn} onChange={set('whoEn')} rows={2} maxLength={300} isRequired {...problem('whoEn')} />
        <Textarea label="How to apply (optional)" value={draft.applyEn} onChange={set('applyEn')} rows={2} maxLength={300} {...problem('applyEn')} />
        <Input label="Official website (optional)" value={draft.link} onChange={set('link')} placeholder="https://" maxLength={300} {...problem('link')} />
        <HindiFields>
          <Input label="Scheme name (Hindi)" value={draft.nameHi} onChange={set('nameHi')} maxLength={140} {...problem('nameHi')} />
          <Input label="Benefit (Hindi)" value={draft.benefitHi} onChange={set('benefitHi')} maxLength={220} {...problem('benefitHi')} />
          <Textarea label="Who can apply (Hindi)" value={draft.whoHi} onChange={set('whoHi')} rows={2} maxLength={300} {...problem('whoHi')} />
          <Textarea label="How to apply (Hindi)" value={draft.applyHi} onChange={set('applyHi')} rows={2} maxLength={300} {...problem('applyHi')} />
        </HindiFields>
        <Checkbox isSelected={draft.isPublished} onChange={set('isPublished')}>
          Show on the public website
        </Checkbox>
      </div>
    </div>
  );
}

function SchemeList({schemes, onAdd, onEdit}: {schemes: GovScheme[]; onAdd: () => void; onEdit: (s: GovScheme) => void}) {
  const {run, isPending} = useActionRunner();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('ALL');
  const [deleting, setDeleting] = useState<GovScheme | null>(null);

  const hidden = schemes.filter((s) => !s.isPublished).length;
  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return schemes.filter((s) => {
      if (filter !== 'ALL' && s.isPublished !== (filter === 'PUBLISHED')) return false;
      return !q || `${s.nameEn} ${s.nameHi} ${s.benefitEn}`.toLowerCase().includes(q);
    });
  }, [schemes, search, filter]);
  const paged = usePagedList(shown, 10);
  // "Up" and "Down" move a scheme in the whole list, so they only make sense when the whole list is on screen.
  const canMove = shown.length === schemes.length;

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <CmsToolbar
        search={search}
        onSearch={setSearch}
        searchPlaceholder="Search schemes"
        filters={
          <>
            <CmsFilterPill active={filter === 'ALL'} label={`All (${schemes.length})`} onClick={() => setFilter('ALL')} />
            <CmsFilterPill active={filter === 'PUBLISHED'} label={`Published (${schemes.length - hidden})`} onClick={() => setFilter('PUBLISHED')} />
            <CmsFilterPill active={filter === 'HIDDEN'} label={`Hidden (${hidden})`} onClick={() => setFilter('HIDDEN')} />
          </>
        }
        action={
          <Button size="small" leadingIcon={RiAddCircleLine} onClick={onAdd}>
            Add scheme
          </Button>
        }
      />
      {shown.length === 0 ? (
        <EmptyStateCard title="No schemes" description={schemes.length ? 'Nothing matches this search.' : 'Add the first government scheme.'} />
      ) : (
        <div className="flex min-w-0 flex-col gap-2">
          {paged.items.map((s) => {
            const place = schemes.indexOf(s);
            return (
              <article key={s.id} className="flex min-w-0 flex-col gap-3 border border-border-button-default bg-background-primary-default p-3 lg:flex-row lg:items-center">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="min-w-0 break-words text-body-semibold text-text-primary">{s.nameEn}</h2>
                    <ToneChip label={SCHEME_LEVEL_LABELS[s.level].en} />
                    <ToneChip label={SCHEME_CATEGORY_LABELS[s.category].en} />
                    {s.isPublished ? null : <ToneChip tone="warning" label="Hidden" />}
                  </div>
                  <p className="break-words text-body-2-regular text-text-secondary">{s.benefitEn}</p>
                </div>
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  {canMove ? (
                    <>
                      <Button size="small" variant="ghost" leadingIcon={RiArrowUpLine} aria-label={`Move ${s.nameEn} up`} disabled={isPending || place === 0} onClick={() => run(() => reorderSchemeAction({id: s.id, step: -1}))} />
                      <Button size="small" variant="ghost" leadingIcon={RiArrowDownLine} aria-label={`Move ${s.nameEn} down`} disabled={isPending || place === schemes.length - 1} onClick={() => run(() => reorderSchemeAction({id: s.id, step: 1}))} />
                    </>
                  ) : null}
                  <Button size="small" variant="ghost" leadingIcon={s.isPublished ? RiEyeOffLine : RiEyeLine} aria-label={`${s.isPublished ? 'Hide' : 'Show'} ${s.nameEn}`} disabled={isPending} onClick={() => run(() => setSchemePublishedAction({id: s.id, isPublished: !s.isPublished}))}>
                    {s.isPublished ? 'Hide' : 'Show'}
                  </Button>
                  <Button size="small" variant="secondary" leadingIcon={RiEditLine} aria-label={`Edit ${s.nameEn}`} onClick={() => onEdit(s)}>
                    Edit
                  </Button>
                  <Button size="small" variant="ghost" leadingIcon={RiDeleteBinLine} aria-label={`Delete ${s.nameEn}`} onClick={() => setDeleting(s)}>
                    Delete
                  </Button>
                </div>
              </article>
            );
          })}
          <ListPagination page={paged.page} totalPages={paged.totalPages} total={paged.total} pageSize={paged.pageSize} onChange={paged.setPage} />
        </div>
      )}
      <ConfirmDeleteDialog
        open={Boolean(deleting)}
        title="Delete this scheme?"
        description={deleting ? `${deleting.nameEn} will leave the public Schemes page.` : ''}
        pending={isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (deleting) await run(() => deleteSchemeAction({id: deleting.id}), {onSuccess: () => setDeleting(null)});
        }}
      />
    </div>
  );
}
