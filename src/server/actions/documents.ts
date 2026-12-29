'use server';

import {revalidatePath, updateTag} from 'next/cache';
import {z} from 'zod';
import {runAction, zRequired, zUuid} from '../action';
import {requireActor} from '../authz';
import {CSR_CACHE_TAGS} from '../cache';
import {schema} from '../db';
import {deleteDocument, editDocument} from '../services/documents';

/** A public document also shows on the project's public page. */
function refreshDocuments() {
  updateTag(CSR_CACHE_TAGS.projects);
  revalidatePath('/admin', 'layout');
}

const EditSchema = z.object({
  id: zUuid,
  title: zRequired('Title', 200),
  documentType: z.enum(schema.docTypeEnum.enumValues),
  classification: z.enum(schema.docClassEnum.enumValues),
});
export async function editDocumentAction(input: z.input<typeof EditSchema>) {
  return runAction(
    EditSchema,
    input,
    async ({id, ...details}): Promise<undefined> => {
      const actor = await requireActor('document.manage');
      await editDocument(actor, id, details);
      refreshDocuments();
    },
    'Changes saved.',
  );
}

const DeleteSchema = z.object({id: zUuid, reason: zRequired('Reason', 500)});
export async function deleteDocumentAction(input: z.input<typeof DeleteSchema>) {
  return runAction(
    DeleteSchema,
    input,
    async (d): Promise<undefined> => {
      const actor = await requireActor('document.manage');
      await deleteDocument(actor, d.id, d.reason);
      refreshDocuments();
    },
    'Document deleted.',
  );
}
