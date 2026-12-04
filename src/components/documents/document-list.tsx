/**
 * Document list (server-component safe). Downloads go through /api/documents/[id], which re-checks access.
 */
import {Table, TableHeader, TableBody, TableRow, TableCell, TableHeaderCell} from '@astryxdesign/core/Table';
import {Link} from '@astryxdesign/core/Link';
import {Badge} from '@astryxdesign/core/Badge';
import {Text} from '@astryxdesign/core/Text';
import {VStack} from '@astryxdesign/core/Stack';
import {EmptyState} from '@astryxdesign/core/EmptyState';
import {formatDate} from '@/lib/format';

export interface DocumentListItem {
  id: string;
  title: string;
  documentType: string;
  classification: string;
  fileName: string;
  sizeBytes: number;
  version: number;
  createdAt: Date | string;
  uploaderName?: string | null;
  isDemo?: boolean;
}

const TYPE: Record<string, string> = {
  DPR: 'DPR',
  TECHNICAL_ESTIMATE: 'Technical estimate',
  APPROVAL_ORDER: 'Approval order',
  MOU: 'MoU',
  PROGRESS_EVIDENCE: 'Progress evidence',
  PHOTOGRAPH: 'Photograph',
  FINANCIAL_STATEMENT: 'Financial statement',
  REGISTRATION_CERTIFICATE: 'Registration',
  IMPACT_REPORT: 'Impact report',
  OTHER: 'Other',
};
const CLASS_BADGE: Record<string, 'success' | 'info' | 'warning'> = {PUBLIC: 'success', INTERNAL: 'info', RESTRICTED: 'warning'};

const size = (b: number) => (b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

export function DocumentList({documents, emptyText}: {documents: DocumentListItem[]; emptyText?: string}) {
  if (documents.length === 0) return <EmptyState isCompact title={emptyText ?? 'No documents yet'} description="Uploaded DPRs, estimates, orders and evidence appear here." />;
  return (
    <Table density="compact" hasHover>
      <TableHeader>
        <TableRow>
          <TableHeaderCell>Document</TableHeaderCell>
          <TableHeaderCell>Type</TableHeaderCell>
          <TableHeaderCell>Access</TableHeaderCell>
          <TableHeaderCell>Version</TableHeaderCell>
          <TableHeaderCell>Uploaded</TableHeaderCell>
        </TableRow>
      </TableHeader>
      <TableBody>
        {documents.map((d) => (
          <TableRow key={d.id}>
            <TableCell>
              <VStack gap={0.5}>
                <Link href={`/api/documents/${d.id}`} download>
                  {d.title}
                </Link>
                <Text type="supporting" size="sm">
                  {d.fileName} · {size(d.sizeBytes)}
                </Text>
              </VStack>
            </TableCell>
            <TableCell>{TYPE[d.documentType] ?? d.documentType}</TableCell>
            <TableCell>
              <Badge variant={CLASS_BADGE[d.classification] ?? 'neutral'} label={d.classification.charAt(0) + d.classification.slice(1).toLowerCase()} />
            </TableCell>
            <TableCell>v{d.version}</TableCell>
            <TableCell>
              <VStack gap={0.5}>
                <Text size="sm">{formatDate(d.createdAt)}</Text>
                {d.uploaderName ? (
                  <Text type="supporting" size="sm">
                    {d.uploaderName}
                  </Text>
                ) : null}
              </VStack>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
