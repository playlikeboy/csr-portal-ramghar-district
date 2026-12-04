'use client';

import {useState} from 'react';
import {useRouter} from 'next/navigation';
import {FileInput} from '@astryxdesign/core/FileInput';
import {Selector} from '@astryxdesign/core/Selector';
import {TextInput} from '@astryxdesign/core/TextInput';
import {Button} from '@astryxdesign/core/Button';
import {Banner} from '@astryxdesign/core/Banner';
import {Grid} from '@astryxdesign/core/Grid';
import {HStack, VStack} from '@astryxdesign/core/Stack';
import {useToast} from '@astryxdesign/core/Toast';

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

/**
 * Upload a document to a project or an organization. Files go to private R2 storage via /api/documents;
 * validation (type, magic bytes, 15 MB) and authorization happen on the server.
 */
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
  const showToast = useToast();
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
    .map(([value, v]) => ({value, label: v.label, description: v.description}));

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
      showToast({body: `Uploaded “${json.data?.title}” (version ${json.data?.version}).`});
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
    <VStack gap={3}>
      {error ? <Banner status="error" title={error} /> : null}
      <FileInput
        label="File"
        mode="dropzone"
        value={file}
        onChange={(f) => {
          const one = Array.isArray(f) ? (f[0] ?? null) : f;
          setFile(one);
          if (one && !title) setTitle(one.name.replace(/\.[^.]+$/, ''));
        }}
        accept={ACCEPT}
        maxSize={15 * 1024 * 1024}
        description="PDF, images, XLSX, DOCX or CSV — up to 15 MB. Do not upload personal data of beneficiaries."
      />
      <Grid columns={{minWidth: 200, repeat: 'fit'}} gap={3}>
        <TextInput label="Title" value={title} onChange={setTitle} placeholder="e.g. DPR – revised March" />
        <Selector label="Document type" options={types.map((t) => ({value: t, label: DOCUMENT_TYPE_LABELS[t] ?? t}))} value={docType} onChange={(v) => v && setDocType(v)} />
        <Selector label="Who can see it" options={classOptions} value={classification} onChange={(v) => v && setClassification(v)} />
        {supersedes && supersedes.length > 0 ? (
          <Selector
            label="Replaces (new version of)"
            options={[{value: '', label: 'Not a new version'}, ...supersedes.map((d) => ({value: d.id, label: d.title}))]}
            value={supersedesId ?? ''}
            onChange={(v) => setSupersedesId(v ? v : null)}
          />
        ) : null}
      </Grid>
      <HStack hAlign="end">
        <Button label="Upload document" variant="primary" isLoading={isUploading} isDisabled={!file} onClick={() => void upload()} />
      </HStack>
    </VStack>
  );
}
