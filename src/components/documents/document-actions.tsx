'use client';

import {useState} from 'react';
import {RecordActions} from '@/components/admin/record-actions';
import {Button} from '@/components/base/buttons/button';
import {Input} from '@/components/base/input/input';
import {Modal, ModalBody, ModalFooter, ModalHeader} from '@/components/base/modal/modal';
import {Select, SelectItem} from '@/components/base/select/select';
import {useActionRunner} from '@/components/monitoring/use-action-runner';
import {deleteDocumentAction, editDocumentAction} from '@/server/actions/documents';
import {CLASSIFICATION_LABELS, DOCUMENT_TYPE_LABELS} from './document-uploader';

interface EditableDocument {
  id: string;
  title: string;
  documentType: string;
  classification: string;
}

function DocumentForm({document, allowPublic, onClose}: {document: EditableDocument; allowPublic: boolean; onClose: () => void}) {
  const {run, isPending, error, fieldError} = useActionRunner();
  const [title, setTitle] = useState(document.title);
  const [documentType, setDocumentType] = useState(document.documentType);
  const [classification, setClassification] = useState(document.classification);

  const save = async () => {
    const res = await run(() => editDocumentAction({id: document.id, title, documentType: documentType as 'OTHER', classification: classification as 'INTERNAL'}));
    if (res.ok) onClose();
  };

  return (
    <Modal isOpen onOpenChange={(open) => !open && !isPending && onClose()} size="md" isDismissable={!isPending}>
      <ModalHeader title="Edit document" />
      <ModalBody className="flex flex-col gap-3">
        {error ? (
          <p role="alert" className="text-body-2-medium text-text-error-primary">
            {error}
          </p>
        ) : null}
        <Input label="Title" value={title} onChange={setTitle} maxLength={200} isRequired autoFocus isInvalid={Boolean(fieldError('title'))} errorMessage={fieldError('title')} />
        <Select label="Type" selectedKey={documentType} onSelectionChange={(k) => k && setDocumentType(String(k))}>
          {Object.entries(DOCUMENT_TYPE_LABELS).map(([value, label]) => (
            <SelectItem key={value} id={value}>
              {label}
            </SelectItem>
          ))}
        </Select>
        <Select label="Who can open it" selectedKey={classification} onSelectionChange={(k) => k && setClassification(String(k))}>
          {Object.entries(CLASSIFICATION_LABELS)
            .filter(([value]) => allowPublic || value !== 'PUBLIC')
            .map(([value, c]) => (
              <SelectItem key={value} id={value}>
                {`${c.label} — ${c.description}`}
              </SelectItem>
            ))}
        </Select>
      </ModalBody>
      <ModalFooter>
        <div className="flex w-full flex-wrap justify-end gap-2">
          <Button variant="ghost" size="small" onClick={onClose} disabled={isPending}>
            Cancel
          </Button>
          <Button variant="primary" size="small" isLoading={isPending} disabled={isPending || !title.trim()} onClick={() => void save()}>
            Save
          </Button>
        </div>
      </ModalFooter>
    </Modal>
  );
}

/** Edit and delete for one row of a document list. */
export function DocumentActions({document, allowPublic}: {document: EditableDocument; allowPublic: boolean}) {
  const [isEditing, setIsEditing] = useState(false);
  return (
    <>
      <RecordActions
        noun="document"
        name={document.title}
        isCompact
        onEdit={() => setIsEditing(true)}
        onDelete={(reason) => deleteDocumentAction({id: document.id, reason})}
        deleteNote="Nobody can open it after this."
      />
      {isEditing ? <DocumentForm document={document} allowPublic={allowPublic} onClose={() => setIsEditing(false)} /> : null}
    </>
  );
}
