import {Chip, type ChipColor} from '@/components/base/badges/chip';
import {EmptyStateCard} from '@/components/ui/common';
import {PagedTable} from '@/components/ui/list-pagination';
import {SimpleCell, SimpleRow} from '@/components/ui/simple-table';
import {formatDate} from '@/lib/format';
import {DocumentActions} from './document-actions';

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
const CLASS_CHIP: Record<string, ChipColor> = {PUBLIC: 'lime', INTERNAL: 'blue', RESTRICTED: 'orange'};

const size = (b: number) => (b > 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

interface DocumentListProps {
  documents: DocumentListItem[];
  emptyText?: string;
  /** Shows edit and delete on every row. */
  canManage?: boolean;
  /** Only a project's documents can be made public. */
  allowPublic?: boolean;
}

export function DocumentList({documents, emptyText, canManage = false, allowPublic = true}: DocumentListProps) {
  if (documents.length === 0) {
    return <EmptyStateCard title={emptyText ?? 'No documents yet'} description="Uploaded DPRs, estimates, orders and evidence appear here." />;
  }
  return (
    <PagedTable headers={['Document', 'Type', 'Access', 'Version', 'Uploaded', ...(canManage ? ['Actions'] : [])]} pageSize={10}>
      {documents.map((d) => (
        <SimpleRow key={d.id}>
          <SimpleCell>
            <div className="flex flex-col gap-0.5">
              <a href={`/api/documents/${d.id}`} download className="font-medium text-accent-600 hover:underline">
                {d.title}
              </a>
              <span className="text-caption-1-regular text-text-tertiary">
                {d.fileName} · {size(d.sizeBytes)}
              </span>
            </div>
          </SimpleCell>
          <SimpleCell>{TYPE[d.documentType] ?? d.documentType}</SimpleCell>
          <SimpleCell>
            <Chip variant="caption" color={CLASS_CHIP[d.classification] ?? 'neutral'}>
              {d.classification.charAt(0) + d.classification.slice(1).toLowerCase()}
            </Chip>
          </SimpleCell>
          <SimpleCell>
            <span className="font-mono">v{d.version}</span>
          </SimpleCell>
          <SimpleCell>
            <div className="flex flex-col">
              <span>{formatDate(d.createdAt)}</span>
              {d.uploaderName ? <span className="text-caption-1-regular text-text-tertiary">{d.uploaderName}</span> : null}
            </div>
          </SimpleCell>
          {canManage ? (
            <SimpleCell align="end">
              <DocumentActions document={{id: d.id, title: d.title, documentType: d.documentType, classification: d.classification}} allowPublic={allowPublic} />
            </SimpleCell>
          ) : null}
        </SimpleRow>
      ))}
    </PagedTable>
  );
}
