'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {RiUploadCloud2Line} from '@remixicon/react';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {Select, SelectItem} from '@/components/base/select/select';
import {toast} from '@/components/base/toast/toast';
import {AlertBanner} from '@/components/ui/common';

export const DOCUMENT_TYPE_LABELS: Record<string, string> = {
  DPR: 'Detailed project report (DPR)',
  TECHNICAL_ESTIMATE: 'Technical estimate',
  APPROVAL_ORDER: 'Approval order',
  MOU: 'MoU / agreement',
  PROGRESS_EVIDENCE: 'Progress evidence',
  PHOTOGRAPH: 'Photograph',
  FINANCIAL_STATEMENT: 'Financial statement',
  REGISTRATION_CERTIFICATE: 'Registration certificate',
  IMPACT_REPORT: 'Impact report',
  OTHER: 'Other',
};

export const CLASSIFICATION_LABELS: Record<string, {label: string; description: string}> = {
  PUBLIC: {label: 'Public', description: 'Downloadable from the public project page.'},
  INTERNAL: {label: 'Internal', description: 'District, department and project partners only.'},
  RESTRICTED: {label: 'Restricted', description: 'District officials and department reviewers only.'},
};

const ACCEPT = '.pdf,.jpg,.jpeg,.png,.webp,.xlsx,.docx,.csv';

export function DocumentUploader({
  projectId,
  organizationId,
  allowedTypes,
  defaultType,
  allowPublic = true,
  defaultClassification = 'INTERNAL',
  supersedes,
}: {
  projectId?: string;
  organizationId?: string;
  allowedTypes?: string[];
  defaultType?: string;
  allowPublic?: boolean;
  defaultClassification?: 'PUBLIC' | 'INTERNAL' | 'RESTRICTED';
  supersedes?: Array<{id: string; title: string}>;
}) {
  const router = useRouter();
  const types = allowedTypes ?? Object.keys(DOCUMENT_TYPE_LABELS);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [docType, setDocType] = useState<string>(defaultType ?? types[0]);
  const [classification, setClassification] = useState<string>(defaultClassification);
  const [supersedesId, setSupersedesId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const classOptions = Object.entries(CLASSIFICATION_LABELS)
    .filter(([k]) => allowPublic || k !== 'PUBLIC')
    .map(([value, v]) => ({value, label: `${v.label} — ${v.description}`}));

  const pickFile = (picked: File | null) => {
    setFile(picked);
    if (picked && !title) setTitle(picked.name.replace(/\.[^.]+$/, ''));
  };

  const upload = async () => {
    if (!file) return;
    setIsUploading(true);
    setError(null);
    const fd = new FormData();
    fd.set('file', file);
    fd.set('title', title.trim() || file.name);
    fd.set('documentType', docType);
    fd.set('classification', classification);
    if (projectId) fd.set('projectId', projectId);
    if (organizationId) fd.set('organizationId', organizationId);
    if (supersedesId) fd.set('supersedesId', supersedesId);
    try {
      const res = await fetch('/api/documents', {method: 'POST', body: fd});
      const json = (await res.json()) as {ok: boolean; error?: string; data?: {title: string; version: number}};
      if (!json.ok) {
        setError(json.error ?? 'Upload failed.');
        return;
      }
      toast.success(`Uploaded “${json.data?.title}” (version ${json.data?.version}).`);
      setFile(null);
      setTitle('');
      setSupersedesId(null);
      router.refresh();
    } catch {
      setError('Upload failed. Check your connection and try again.');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {error ? <AlertBanner tone="danger" title={error} /> : null}
      <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-border-button-default bg-background-secondary-default px-4 py-6 text-center transition-colors hover:border-border-button-hover">
        <RiUploadCloud2Line className="size-6 text-foreground-icon-secondary" aria-hidden />
        <span className="text-body-medium text-text-primary">
          {file ? `${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB)` : 'Choose a file to upload'}
        </span>
        <span className="text-caption-1-regular text-text-tertiary">
          PDF, images, XLSX, DOCX or CSV — up to 15 MB. Do not upload personal data of beneficiaries.
        </span>
        <input
          type="file"
          accept={ACCEPT}
          className="sr-only"
          onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
        />
      </label>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Input label="Title" value={title} onChange={setTitle} placeholder="e.g. DPR – revised March" />
        <Select label="Document type" selectedKey={docType} onSelectionChange={(k) => k && setDocType(String(k))}>
          {types.map((t) => (
            <SelectItem key={t} id={t}>
              {DOCUMENT_TYPE_LABELS[t] ?? t}
            </SelectItem>
          ))}
        </Select>
        <Select label="Who can see it" selectedKey={classification} onSelectionChange={(k) => k && setClassification(String(k))}>
          {classOptions.map((c) => (
            <SelectItem key={c.value} id={c.value}>
              {c.label}
            </SelectItem>
          ))}
        </Select>
        {supersedes && supersedes.length > 0 ? (
          <Select
            label="Replaces (new version of)"
            selectedKey={supersedesId ?? ''}
            onSelectionChange={(k) => setSupersedesId(k ? String(k) : null)}
          >
            <SelectItem id="">Not a new version</SelectItem>
            {supersedes.map((d) => (
              <SelectItem key={d.id} id={d.id}>
                {d.title}
              </SelectItem>
            ))}
          </Select>
        ) : null}
      </div>

      <div className="flex justify-end">
        <Button variant="primary" size="small" disabled={!file || isUploading} onClick={() => void upload()}>
          {isUploading ? 'Uploading…' : 'Upload document'}
        </Button>
      </div>
    </div>
  );
}
