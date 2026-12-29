import 'server-only';
import {and, desc, eq, isNull, ne} from 'drizzle-orm';
import {getDb, schema, withTransaction, type Tx} from '../db';
import type {Actor} from '../authz';
import {audit} from '../audit';
import {assertPermission, can, ForbiddenError} from '../rbac';
import {putObject, sha256Hex, validateUpload} from '../storage';
import {UserFacingError} from '../action';
import {diffRecord} from '@/lib/record-diff';
import {getProjectById, canReadProject} from './projects';
import {assertNotFrozen, assertProjectOpen} from './freeze';

export type DocumentType = (typeof schema.docTypeEnum.enumValues)[number];
export type DocumentClassification = (typeof schema.docClassEnum.enumValues)[number];
export type DocumentRow = typeof schema.document.$inferSelect;

/** Is the actor linked to this project through a partnership (funder or implementing agency)? */
export async function isProjectPartner(actor: Actor, projectId: string): Promise<boolean> {
  if (!actor.organizationId) return false;
  const rows = await getDb()
    .select({id: schema.partnership.id})
    .from(schema.partnership)
    .innerJoin(schema.partnershipParty, eq(schema.partnershipParty.partnershipId, schema.partnership.id))
    .where(
      and(
        eq(schema.partnership.projectId, projectId),
        eq(schema.partnershipParty.organizationId, actor.organizationId),
        ne(schema.partnership.status, 'TERMINATED'),
      ),
    )
    .limit(1);
  return rows.length > 0;
}

/** Server-side download authorization. */
export async function canAccessDocument(actor: Actor | null, doc: DocumentRow): Promise<boolean> {
  if (doc.deletedAt) return false;
  if (doc.projectId) {
    const p = await getProjectById(doc.projectId);
    if (!p) return false;
    if (doc.classification === 'PUBLIC') return canReadProject(actor, p);
    if (!actor) return false;
    if (can(actor.role, 'document.view_restricted')) return true;
    if (actor.departmentId && actor.departmentId === p.departmentId) return doc.classification !== 'RESTRICTED' || actor.role === 'DEPARTMENT_REVIEWER';
    if (await isProjectPartner(actor, p.id)) return doc.classification === 'INTERNAL' || doc.uploadedBy === actor.id;
    return false;
  }
  if (doc.organizationId) {
    if (!actor) return false;
    if (can(actor.role, 'org.verify') || can(actor.role, 'document.view_restricted')) return true;
    return actor.organizationId === doc.organizationId;
  }
  return false;
}

/** Can the actor attach documents to this project? */
async function canUploadToProject(actor: Actor, projectId: string): Promise<boolean> {
  if (!can(actor.role, 'document.upload')) return false;
  const p = await getProjectById(projectId);
  if (!p) return false;
  if (actor.role === 'DISTRICT_CSR_NODAL_OFFICER') return true;
  if (actor.departmentId && actor.departmentId === p.departmentId) return true;
  return isProjectPartner(actor, projectId);
}

export async function uploadDocument(
  actor: Actor,
  input: {
    projectId?: string | null;
    organizationId?: string | null;
    documentType: DocumentType;
    title: string;
    classification: DocumentClassification;
    file: File;
    supersedesId?: string | null;
  },
) {
  if (!input.projectId && !input.organizationId) throw new UserFacingError('A document must belong to a project or an organization.');
  if (input.projectId && !(await canUploadToProject(actor, input.projectId))) throw new ForbiddenError('You cannot attach documents to this project.');
  if (input.projectId) await assertNotFrozen('project', input.projectId);
  if (input.organizationId) {
    const own = actor.organizationId === input.organizationId;
    if (!own && !can(actor.role, 'org.verify')) throw new ForbiddenError('You cannot attach documents to this organization.');
  }
  // Partners cannot publish documents publicly; only district / department users can classify as PUBLIC.
  if (input.classification === 'PUBLIC' && (actor.role === 'CORPORATE_USER' || actor.role === 'IMPLEMENTING_AGENCY_USER')) {
    input.classification = 'INTERNAL';
  }
  const bytes = new Uint8Array(await input.file.arrayBuffer());
  const problem = validateUpload(input.file.name, input.file.type, bytes);
  if (problem) throw new UserFacingError(problem);

  let version = 1;
  if (input.supersedesId) {
    const [prev] = await getDb().select().from(schema.document).where(eq(schema.document.id, input.supersedesId));
    if (
      !prev ||
      prev.deletedAt ||
      (prev.projectId ?? null) !== (input.projectId ?? null) ||
      (prev.organizationId ?? null) !== (input.organizationId ?? null)
    ) {
      throw new UserFacingError('The previous version was not found.');
    }
    version = prev.version + 1;
  }
  const id = crypto.randomUUID();
  const safeName = input.file.name.replace(/[^\w.\-]+/g, '_').slice(-120);
  const key = `${input.projectId ? `projects/${input.projectId}` : `orgs/${input.organizationId}`}/${id}/${safeName}`;
  await putObject(key, bytes, input.file.type);
  const [row] = await getDb()
    .insert(schema.document)
    .values({
      id,
      projectId: input.projectId ?? null,
      organizationId: input.organizationId ?? null,
      documentType: input.documentType,
      title: input.title.trim().slice(0, 200),
      classification: input.classification,
      storageKey: key,
      fileName: safeName,
      mimeType: input.file.type,
      sizeBytes: bytes.byteLength,
      sha256: await sha256Hex(bytes),
      version,
      supersedesId: input.supersedesId ?? null,
      uploadedBy: actor.id,
    })
    .returning();
  await audit(actor, {action: 'document.upload', targetType: 'document', targetId: id, summary: `${input.documentType}: ${row.title} (v${version}, ${input.classification})`});
  return row;
}

/** Documents for a project, filtered to what the actor may download. */
export async function listProjectDocuments(actor: Actor | null, projectId: string) {
  const rows = await getDb()
    .select()
    .from(schema.document)
    .where(and(eq(schema.document.projectId, projectId), isNull(schema.document.deletedAt)))
    .orderBy(desc(schema.document.createdAt));
  const allowed: DocumentRow[] = [];
  for (const r of rows) if (await canAccessDocument(actor, r)) allowed.push(r);
  return allowed;
}

export async function listOrganizationDocuments(actor: Actor, organizationId: string) {
  if (actor.organizationId !== organizationId && !can(actor.role, 'org.view_all')) throw new ForbiddenError();
  return getDb()
    .select()
    .from(schema.document)
    .where(and(eq(schema.document.organizationId, organizationId), isNull(schema.document.deletedAt)))
    .orderBy(desc(schema.document.createdAt));
}

/* ───────────── Corrections by the district office ───────────── */

export interface DocumentDetails {
  title: string;
  documentType: DocumentType;
  classification: DocumentClassification;
}

async function lockDocument(tx: Tx, id: string): Promise<DocumentRow> {
  const [doc] = await tx
    .select()
    .from(schema.document)
    .where(and(eq(schema.document.id, id), isNull(schema.document.deletedAt)))
    .for('update');
  if (!doc) throw new UserFacingError('This document is no longer in the list. Refresh the page.');
  if (doc.projectId) await assertProjectOpen(tx, doc.projectId);
  return doc;
}

export async function editDocument(actor: Actor, id: string, details: DocumentDetails): Promise<void> {
  assertPermission(actor.role, 'document.manage');
  await withTransaction(async (tx) => {
    const doc = await lockDocument(tx, id);
    if (details.classification === 'PUBLIC' && !doc.projectId) throw new UserFacingError('Only a project document can be public.');
    const changes = diffRecord(doc, {...details});
    if (changes.fields.length === 0) return;
    await tx.update(schema.document).set(details).where(eq(schema.document.id, id));
    await audit(actor, {action: 'document.edit', targetType: 'document', targetId: id, summary: `${details.title}: ${changes.fields.length} field(s) edited`, before: changes.before, after: changes.after}, tx);
  });
}

/** Takes a document out of every list and download. One that proves a money or impact entry must stay. */
export async function deleteDocument(actor: Actor, id: string, reason: string): Promise<void> {
  assertPermission(actor.role, 'document.manage');
  await withTransaction(async (tx) => {
    const doc = await lockDocument(tx, id);
    const uses = [
      () => tx.select({id: schema.csrFundEntry.id}).from(schema.csrFundEntry).where(eq(schema.csrFundEntry.sourceDocumentId, id)).limit(1),
      () => tx.select({id: schema.csrFundSubmission.id}).from(schema.csrFundSubmission).where(eq(schema.csrFundSubmission.sourceDocumentId, id)).limit(1),
      () => tx.select({id: schema.financialReport.id}).from(schema.financialReport).where(eq(schema.financialReport.sourceDocumentId, id)).limit(1),
      () => tx.select({id: schema.impactObservation.id}).from(schema.impactObservation).where(eq(schema.impactObservation.evidenceDocumentId, id)).limit(1),
    ];
    // One after the other: a transaction has a single connection.
    for (const find of uses) {
      if ((await find()).length) throw new UserFacingError('This document is the proof for a fund or impact entry, so it cannot be deleted.');
    }
    await tx.update(schema.document).set({deletedAt: new Date()}).where(eq(schema.document.id, id));
    await audit(actor, {action: 'document.delete', targetType: 'document', targetId: id, summary: `${doc.title} deleted. ${reason}`, before: {title: doc.title, fileName: doc.fileName, classification: doc.classification}, after: {reason}}, tx);
  });
}
