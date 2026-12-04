import 'server-only';
import {getCloudflareContext} from '@opennextjs/cloudflare';

/**
 * Private document storage on Cloudflare R2 (binding `DOCS`).
 * Objects are never public: every download goes through /api/documents/[id], which checks
 * classification and the caller's permissions before streaming the object.
 */
export const ALLOWED_MIME = new Map<string, string[]>([
  ['application/pdf', ['pdf']],
  ['image/jpeg', ['jpg', 'jpeg']],
  ['image/png', ['png']],
  ['image/webp', ['webp']],
  ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', ['xlsx']],
  ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', ['docx']],
  ['text/csv', ['csv']],
]);
export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;

type R2Like = {
  put(key: string, value: ArrayBuffer, opts?: {httpMetadata?: {contentType?: string}}): Promise<unknown>;
  get(key: string): Promise<{body: ReadableStream; httpMetadata?: {contentType?: string}} | null>;
};

async function bucket(): Promise<R2Like> {
  const {env} = await getCloudflareContext({async: true});
  const b = (env as unknown as {DOCS?: R2Like}).DOCS;
  if (!b) throw new Error('Document storage (R2 binding DOCS) is not configured.');
  return b;
}

/** Validates type by extension, declared MIME and magic bytes. Returns an error message or null. */
export function validateUpload(fileName: string, mime: string, bytes: Uint8Array): string | null {
  if (bytes.byteLength === 0) return 'The file is empty.';
  if (bytes.byteLength > MAX_UPLOAD_BYTES) return 'Files must be 15 MB or smaller.';
  const exts = ALLOWED_MIME.get(mime);
  const ext = fileName.split('.').pop()?.toLowerCase() ?? '';
  if (!exts || !exts.includes(ext)) return 'Allowed types: PDF, JPG, PNG, WEBP, XLSX, DOCX, CSV.';
  const sig = Array.from(bytes.slice(0, 4));
  const startsWith = (arr: number[]) => arr.every((b, i) => sig[i] === b);
  if (mime === 'application/pdf' && !startsWith([0x25, 0x50, 0x44, 0x46])) return 'The file is not a valid PDF.';
  if (mime === 'image/png' && !startsWith([0x89, 0x50, 0x4e, 0x47])) return 'The file is not a valid PNG.';
  if (mime === 'image/jpeg' && !startsWith([0xff, 0xd8, 0xff])) return 'The file is not a valid JPEG.';
  if (mime.includes('openxmlformats') && !startsWith([0x50, 0x4b, 0x03, 0x04])) return 'The file is not a valid Office document.';
  return null;
}

export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', bytes as BufferSource);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function putObject(key: string, bytes: Uint8Array, contentType: string) {
  const b = await bucket();
  await b.put(key, bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer, {httpMetadata: {contentType}});
}

export async function getObject(key: string) {
  const b = await bucket();
  return b.get(key);
}
