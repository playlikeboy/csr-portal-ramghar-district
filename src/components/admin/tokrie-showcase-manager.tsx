'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {RiAddCircleLine, RiDeleteBinLine} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {Checkbox} from '@/components/base/checkbox/checkbox';
import {Input} from '@/components/base/input/input';
import {Textarea} from '@/components/base/textarea/textarea';
import {HindiFields} from '@/components/admin/cms-ui';
import {AlertBanner} from '@/components/ui/common';
import type {TokrieCategoryLink, TokrieShowcaseContent} from '@/lib/home-showcase';

export function TokrieShowcaseManager({initial}: {initial: TokrieShowcaseContent}) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [heroFile, setHeroFile] = useState<File | null>(null);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const set = <K extends keyof TokrieShowcaseContent>(key: K, value: TokrieShowcaseContent[K]) => {
    setForm((prev) => ({...prev, [key]: value}));
  };

  const updateCategory = (id: string, patch: Partial<TokrieCategoryLink>) => {
    setForm((prev) => ({
      ...prev,
      categories: prev.categories.map((cat) => (cat.id === id ? {...cat, ...patch} : cat)),
    }));
  };

  async function handleSave() {
    setSaving(true);
    setError(null);
    setSuccess(null);
    try {
      const fd = new FormData();
      fd.set('payload', JSON.stringify(form));
      if (heroFile) fd.set('heroFile', heroFile);
      if (logoFile) fd.set('logoFile', logoFile);
      const res = await fetch('/api/tokrie-showcase', {method: 'POST', body: fd});
      const json = (await res.json()) as {ok: boolean; error?: string};
      if (!res.ok || !json.ok) {
        setError(json.error ?? 'Failed to save Tokrie showcase.');
        return;
      }
      setSuccess('Tokrie showcase updated on the landing page.');
      setHeroFile(null);
      setLogoFile(null);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-4">
      {success ? <AlertBanner tone="success" title={success} /> : null}
      {error ? <AlertBanner tone="danger" title="Could not save" description={error} /> : null}
      <div className="flex min-w-0 flex-col gap-3 border border-border-button-default bg-background-primary-default p-4">
        <Checkbox isSelected={form.enabled} onChange={(value) => set('enabled', value)}>
          Show this section on the landing page
        </Checkbox>
        <Input label="English eyebrow" value={form.eyebrowEn} onChange={(value) => set('eyebrowEn', value)} isRequired />
        <Input label="English title" value={form.titleEn} onChange={(value) => set('titleEn', value)} isRequired />
        <HindiFields>
          <Input label="Hindi eyebrow" value={form.eyebrowHi} onChange={(value) => set('eyebrowHi', value)} />
          <Input label="Hindi title" value={form.titleHi} onChange={(value) => set('titleHi', value)} />
        </HindiFields>
        <Input label="Website link" value={form.siteUrl} onChange={(value) => set('siteUrl', value)} isRequired />
        <Input label="Website label" value={form.siteLabel} onChange={(value) => set('siteLabel', value)} isRequired />
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-3 border border-border-button-default bg-background-primary-default p-4 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex h-40 items-center justify-center overflow-hidden border border-separator-border bg-background-secondary-default">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={form.heroSrc} alt="" className="size-full object-cover" />
          </div>
          <Input label="Hero image path" value={form.heroSrc} onChange={(value) => set('heroSrc', value)} />
          <label className="flex flex-col gap-1 text-body-2-medium text-text-primary">
            Upload hero image
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setHeroFile(event.target.files?.[0] ?? null)} />
          </label>
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <div className="flex h-40 items-center justify-center border border-separator-border bg-portal-logo-surface p-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={form.logoSrc} alt="" className="max-h-full max-w-full object-contain" />
          </div>
          <Input label="Logo image path" value={form.logoSrc} onChange={(value) => set('logoSrc', value)} />
          <label className="flex flex-col gap-1 text-body-2-medium text-text-primary">
            Upload logo
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setLogoFile(event.target.files?.[0] ?? null)} />
          </label>
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-3 border border-border-button-default bg-background-primary-default p-4">
        <Input label="English overlay title" value={form.overlayTitleEn} onChange={(value) => set('overlayTitleEn', value)} />
        <Input label="English overlay lead" value={form.overlayLeadEn} onChange={(value) => set('overlayLeadEn', value)} />
        <Input label="English badge" value={form.badgeEn} onChange={(value) => set('badgeEn', value)} />
        <Input label="English heading" value={form.headingEn} onChange={(value) => set('headingEn', value)} />
        <Textarea label="English body" value={form.bodyEn} onChange={(value) => set('bodyEn', value)} />
        <HindiFields>
          <Input label="Hindi overlay title" value={form.overlayTitleHi} onChange={(value) => set('overlayTitleHi', value)} />
          <Input label="Hindi overlay lead" value={form.overlayLeadHi} onChange={(value) => set('overlayLeadHi', value)} />
          <Input label="Hindi badge" value={form.badgeHi} onChange={(value) => set('badgeHi', value)} />
          <Input label="Hindi heading" value={form.headingHi} onChange={(value) => set('headingHi', value)} />
          <Textarea label="Hindi body" value={form.bodyHi} onChange={(value) => set('bodyHi', value)} />
        </HindiFields>
      </div>

      <div className="grid min-w-0 grid-cols-1 gap-3 border border-border-button-default bg-background-primary-default p-4 sm:grid-cols-2">
        <Input label="Shop link" value={form.shopHref} onChange={(value) => set('shopHref', value)} />
        <Input label="English shop label" value={form.shopLabelEn} onChange={(value) => set('shopLabelEn', value)} />
        <Input label="Sellers link" value={form.sellersHref} onChange={(value) => set('sellersHref', value)} />
        <Input label="English sellers label" value={form.sellersLabelEn} onChange={(value) => set('sellersLabelEn', value)} />
        <HindiFields>
          <Input label="Hindi shop label" value={form.shopLabelHi} onChange={(value) => set('shopLabelHi', value)} />
          <Input label="Hindi sellers label" value={form.sellersLabelHi} onChange={(value) => set('sellersLabelHi', value)} />
        </HindiFields>
      </div>

      <div className="flex min-w-0 flex-col gap-3 border border-border-button-default bg-background-primary-default p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-body-semibold text-text-primary">Category links</h3>
          <Button
            size="small"
            variant="secondary"
            leadingIcon={RiAddCircleLine}
            onClick={() =>
              set('categories', [
                ...form.categories,
                {id: crypto.randomUUID(), labelEn: 'New category', labelHi: 'नई श्रेणी', href: form.siteUrl},
              ])
            }
          >
            Add category
          </Button>
        </div>
        {form.categories.map((cat) => (
          <div key={cat.id} className="grid min-w-0 grid-cols-1 gap-2 border border-separator-border p-3 sm:grid-cols-[1fr_1fr_1.4fr_auto]">
            <Input label="English label" value={cat.labelEn} onChange={(value) => updateCategory(cat.id, {labelEn: value})} />
            <Input label="Hindi label" value={cat.labelHi} onChange={(value) => updateCategory(cat.id, {labelHi: value})} />
            <Input label="Link" value={cat.href} onChange={(value) => updateCategory(cat.id, {href: value})} />
            <Button
              size="small"
              variant="ghost"
              leadingIcon={RiDeleteBinLine}
              onClick={() => set('categories', form.categories.filter((item) => item.id !== cat.id))}
            >
              Remove
            </Button>
          </div>
        ))}
      </div>

      <div className="flex justify-end">
        <Button size="small" disabled={saving} onClick={handleSave}>
          {saving ? 'Saving…' : 'Save landing section'}
        </Button>
      </div>
    </div>
  );
}
