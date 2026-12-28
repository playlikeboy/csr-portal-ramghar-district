'use client';

import {useRef, useState} from 'react';
import {useRouter} from 'next/navigation';
import {RiCheckLine, RiDeleteBinLine, RiImageAddLine, RiUploadCloud2Line} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {AlertBanner} from '@/components/ui/common';

interface ProjectCoverEditorProps {
  /** Existing project ID (saves directly to DB via /api/projects/image). Omit in create wizards to manage form state. */
  projectId?: string;
  initialUrl?: string | null;
  value?: string | null;
  onChange?: (url: string | null) => void;
  canEdit?: boolean;
}

const PRESET_COVERS = [
  {label: 'Sites', url: '/illustrations/scenes/projects-sites.svg'},
  {label: 'School', url: '/illustrations/covers/education.svg'},
  {label: 'Hospital', url: '/illustrations/covers/health.svg'},
  {label: 'Water', url: '/illustrations/covers/water.svg'},
  {label: 'Trees', url: '/illustrations/covers/nature.svg'},
  {label: 'Livelihood', url: '/illustrations/covers/livelihood.svg'},
  {label: 'People', url: '/illustrations/covers/people.svg'},
  {label: 'Village', url: '/illustrations/covers/village.svg'},
];

export function ProjectCoverEditor({
  projectId,
  initialUrl = null,
  value,
  onChange,
  canEdit = true,
}: ProjectCoverEditorProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const isControlled = onChange !== undefined;

  const [localUrl, setLocalUrl] = useState<string>(initialUrl ?? '');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const currentUrl = isControlled ? (value ?? '') : localUrl;
  const setUrl = (next: string) => {
    if (isControlled) onChange(next.trim() ? next : null);
    else setLocalUrl(next);
  };

  async function handleUploadFile(file: File | null) {
    if (!file) return;
    setErrMsg(null);
    setStatusMsg(null);
    setBusy(true);
    try {
      const fd = new FormData();
      if (projectId) fd.set('projectId', projectId);
      fd.set('file', file);
      const res = await fetch('/api/projects/image', {method: 'POST', body: fd});
      const json = (await res.json()) as {ok: boolean; data?: {url: string | null}; error?: string};
      if (!res.ok || !json.ok || !json.data?.url) {
        setErrMsg(json.error ?? 'Failed to upload project image.');
        return;
      }
      setUrl(json.data.url);
      setStatusMsg(projectId ? 'Project cover image updated and published.' : 'Image uploaded and attached to form.');
      if (projectId) router.refresh();
    } catch {
      setErrMsg('Network error while uploading image.');
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = '';
    }
  }

  async function handleSaveUrl() {
    if (!projectId) return;
    setErrMsg(null);
    setStatusMsg(null);
    setBusy(true);
    try {
      const res = await fetch('/api/projects/image', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({projectId, imageUrl: currentUrl.trim() || null, remove: !currentUrl.trim()}),
      });
      const json = (await res.json()) as {ok: boolean; data?: {url: string | null}; error?: string};
      if (!res.ok || !json.ok) {
        setErrMsg(json.error ?? 'Unable to save project cover image.');
        return;
      }
      setUrl(json.data?.url ?? '');
      setStatusMsg(json.data?.url ? 'Project image URL saved.' : 'Project image removed.');
      router.refresh();
    } catch {
      setErrMsg('Network error while saving image URL.');
    } finally {
      setBusy(false);
    }
  }

  async function handleRemove() {
    setErrMsg(null);
    setStatusMsg(null);
    if (!projectId) {
      setUrl('');
      return;
    }
    setBusy(true);
    try {
      const res = await fetch('/api/projects/image', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({projectId, remove: true}),
      });
      const json = (await res.json()) as {ok: boolean; error?: string};
      if (!res.ok || !json.ok) {
        setErrMsg(json.error ?? 'Unable to remove image.');
        return;
      }
      setUrl('');
      setStatusMsg('Project image removed.');
      router.refresh();
    } catch {
      setErrMsg('Network error while removing image.');
    } finally {
      setBusy(false);
    }
  }

  const previewValid = currentUrl.trim().startsWith('/') || currentUrl.trim().startsWith('https://');

  return (
    <div className="flex flex-col gap-3">
      {errMsg ? <AlertBanner tone="danger" title={errMsg} /> : null}
      {statusMsg ? <AlertBanner tone="success" title={statusMsg} /> : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[200px_minmax(0,1fr)] sm:items-start">
        <div className="relative aspect-[16/10] w-full overflow-hidden border border-border-button-default bg-background-secondary-default">
          {previewValid ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={currentUrl.trim()} alt="Project cover preview" className="size-full object-cover" />
          ) : (
            <div className="flex size-full flex-col items-center justify-center gap-1 px-2 text-center text-text-tertiary">
              <RiImageAddLine className="size-6" aria-hidden="true" />
              <span className="text-caption-1-regular">Optional project photo</span>
            </div>
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-2.5">
          {canEdit ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 border border-border-button-default bg-background-secondary-default px-3 py-1.5 text-caption-1-semibold text-text-primary transition-colors hover:border-portal-active hover:bg-portal-surface-tint">
                  <RiUploadCloud2Line className="size-4 text-portal-active" aria-hidden="true" />
                  <span>{busy ? 'Uploading…' : currentUrl ? 'Replace Photo (JPG/PNG/WEBP)' : 'Upload Photo (Optional)'}</span>
                  <input
                    ref={inputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    disabled={busy}
                    onChange={(e) => void handleUploadFile(e.target.files?.[0] ?? null)}
                  />
                </label>
                {currentUrl ? (
                  <Button type="button" size="xs" variant="danger" leadingIcon={RiDeleteBinLine} disabled={busy} onClick={() => void handleRemove()}>
                    Remove
                  </Button>
                ) : null}
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                <div className="min-w-0 flex-1">
                  <Input
                    label="Or Photo URL (/illustrations/... or https://...)"
                    value={currentUrl}
                    onChange={setUrl}
                    placeholder="/illustrations/scenes/projects-sites.svg"
                    hint="Displayed on /projects and project detail pages when set."
                  />
                </div>
                {projectId ? (
                  <Button type="button" size="small" variant="primary" leadingIcon={RiCheckLine} disabled={busy} onClick={() => void handleSaveUrl()}>
                    Save Photo
                  </Button>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-1">
                <span className="text-[11px] font-medium text-text-tertiary">Quick district photos:</span>
                {PRESET_COVERS.map((preset) => (
                  <button
                    key={preset.url}
                    type="button"
                    onClick={() => setUrl(preset.url)}
                    className="cursor-pointer border border-separator-border bg-background-secondary-default px-2 py-0.5 text-[11px] text-text-secondary transition-colors hover:border-portal-active hover:text-text-primary"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <p className="text-body-2-regular text-text-secondary">
              {currentUrl ? `Cover photo path: ${currentUrl}` : 'No cover photo attached to this project.'}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
