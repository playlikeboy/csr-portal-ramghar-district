import 'server-only';
import {and, desc, eq, inArray, isNull, sql} from 'drizzle-orm';
import {alias} from 'drizzle-orm/pg-core';
import {UserFacingError} from '../action';
import {audit} from '../audit';
import type {Actor} from '../authz';
import {getDb, schema, withTransaction} from '../db';
import type {PaymentMode} from '../db/schema';
import {notifyUsers} from '../notifications';
import {assertPermission, can, ForbiddenError} from '../rbac';
import {assertNotFrozen, holdOpenProject} from './freeze';
import {getOwnOrganization} from './partner';

const n = (v: unknown) => Number(v ?? 0);

export function deriveIndianFy(isoDate: string): string {
  const year = Number(isoDate.slice(0, 4));
  const month = Number(isoDate.slice(5, 7));
  if (!Number.isFinite(year) || !Number.isFinite(month)) return '2026-27';
  const start = month >= 4 ? year : year - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`;
}

export async function listPartnerSubmissionsForNodal() {
  const db = getDb();
  const submitter = alias(schema.user, 'sub_user');
  const reviewer = alias(schema.user, 'rev_user');

  const rows = await db
    .select({
      id: schema.csrFundSubmission.id,
      organizationId: schema.csrFundSubmission.organizationId,
      organizationName: schema.organization.legalName,
      organizationDisplayName: schema.organization.displayName,
      projectId: schema.csrFundSubmission.projectId,
      projectReference: schema.project.referenceNumber,
      projectTitle: schema.project.title,
      accountId: schema.csrFundSubmission.accountId,
      amount: schema.csrFundSubmission.amount,
      transactionDate: schema.csrFundSubmission.transactionDate,
      financialYear: schema.csrFundSubmission.financialYear,
      paymentMode: schema.csrFundSubmission.paymentMode,
      bankReference: schema.csrFundSubmission.bankReference,
      remitterBank: schema.csrFundSubmission.remitterBank,
      narration: schema.csrFundSubmission.narration,
      sourceDocumentId: schema.csrFundSubmission.sourceDocumentId,
      documentTitle: schema.document.title,
      documentFileName: schema.document.fileName,
      status: schema.csrFundSubmission.status,
      submittedBy: schema.csrFundSubmission.submittedBy,
      submittedByName: submitter.name,
      submittedByEmail: submitter.email,
      reviewedByName: reviewer.name,
      reviewedAt: schema.csrFundSubmission.reviewedAt,
      reviewComment: schema.csrFundSubmission.reviewComment,
      ledgerEntryId: schema.csrFundSubmission.ledgerEntryId,
      createdAt: schema.csrFundSubmission.createdAt,
      updatedAt: schema.csrFundSubmission.updatedAt,
    })
    .from(schema.csrFundSubmission)
    .innerJoin(schema.organization, eq(schema.organization.id, schema.csrFundSubmission.organizationId))
    .innerJoin(submitter, eq(submitter.id, schema.csrFundSubmission.submittedBy))
    .leftJoin(reviewer, eq(reviewer.id, schema.csrFundSubmission.reviewedBy))
    .leftJoin(schema.project, eq(schema.project.id, schema.csrFundSubmission.projectId))
    .leftJoin(schema.document, eq(schema.document.id, schema.csrFundSubmission.sourceDocumentId))
    .orderBy(desc(schema.csrFundSubmission.createdAt));

  const rank: Record<string, number> = {PENDING: 0, RETURNED: 1, APPROVED: 2, WITHDRAWN: 3};
  return rows.sort((a, b) => {
    const r = (rank[a.status] ?? 9) - (rank[b.status] ?? 9);
    if (r !== 0) return r;
    return b.transactionDate.localeCompare(a.transactionDate);
  });
}

export type NodalPartnerSubmissionRow = Awaited<ReturnType<typeof listPartnerSubmissionsForNodal>>[number];

export async function getPartnerFundWorkspace(actor: Actor) {
  const org = await getOwnOrganization(actor);
  if (org.kind !== 'CORPORATE') {
    throw new ForbiddenError('CSR fund tracking is available for corporate CSR partner organizations.');
  }
  const db = getDb();
  const reviewer = alias(schema.user, 'rev_user');

  const [submissions, ledgerReceipts, projects, partnerships] = await Promise.all([
    db
      .select({
        id: schema.csrFundSubmission.id,
        amount: schema.csrFundSubmission.amount,
        transactionDate: schema.csrFundSubmission.transactionDate,
        financialYear: schema.csrFundSubmission.financialYear,
        paymentMode: schema.csrFundSubmission.paymentMode,
        bankReference: schema.csrFundSubmission.bankReference,
        remitterBank: schema.csrFundSubmission.remitterBank,
        narration: schema.csrFundSubmission.narration,
        status: schema.csrFundSubmission.status,
        reviewComment: schema.csrFundSubmission.reviewComment,
        reviewedAt: schema.csrFundSubmission.reviewedAt,
        reviewedByName: reviewer.name,
        ledgerEntryId: schema.csrFundSubmission.ledgerEntryId,
        projectId: schema.csrFundSubmission.projectId,
        projectReference: schema.project.referenceNumber,
        projectTitle: schema.project.title,
        sourceDocumentId: schema.csrFundSubmission.sourceDocumentId,
        documentTitle: schema.document.title,
        documentFileName: schema.document.fileName,
        createdAt: schema.csrFundSubmission.createdAt,
        updatedAt: schema.csrFundSubmission.updatedAt,
      })
      .from(schema.csrFundSubmission)
      .leftJoin(reviewer, eq(reviewer.id, schema.csrFundSubmission.reviewedBy))
      .leftJoin(schema.project, eq(schema.project.id, schema.csrFundSubmission.projectId))
      .leftJoin(schema.document, eq(schema.document.id, schema.csrFundSubmission.sourceDocumentId))
      .where(eq(schema.csrFundSubmission.organizationId, org.id))
      .orderBy(desc(schema.csrFundSubmission.transactionDate), desc(schema.csrFundSubmission.createdAt)),

    db
      .select({
        id: schema.csrFundEntry.id,
        entryType: schema.csrFundEntry.entryType,
        amount: schema.csrFundEntry.amount,
        transactionDate: schema.csrFundEntry.transactionDate,
        bankReference: schema.csrFundEntry.bankReference,
        sourceName: schema.csrFundEntry.sourceName,
        narration: schema.csrFundEntry.narration,
        sourceDocumentId: schema.csrFundEntry.sourceDocumentId,
        projectId: schema.csrFundEntry.projectId,
        projectReference: schema.project.referenceNumber,
        projectTitle: schema.project.title,
        accountName: schema.csrFundAccount.accountName,
      })
      .from(schema.csrFundEntry)
      .innerJoin(schema.csrFundAccount, eq(schema.csrFundAccount.id, schema.csrFundEntry.accountId))
      .leftJoin(schema.project, eq(schema.project.id, schema.csrFundEntry.projectId))
      .where(
        and(
          eq(schema.csrFundEntry.organizationId, org.id),
          eq(schema.csrFundEntry.direction, 'CREDIT'),
          isNull(schema.csrFundEntry.reversalOfId),
        ),
      )
      .orderBy(desc(schema.csrFundEntry.transactionDate), desc(schema.csrFundEntry.createdAt)),

    db
      .select({
        id: schema.project.id,
        referenceNumber: schema.project.referenceNumber,
        title: schema.project.title,
        status: schema.project.status,
      })
      .from(schema.project)
      .where(
        and(
          isNull(schema.project.deletedAt),
          inArray(schema.project.status, [
            'APPROVED_FOR_LISTING',
            'PUBLISHED',
            'INTEREST_RECEIVED',
            'PARTNERSHIP_IN_PROGRESS',
            'PARTNERSHIP_FORMALIZED',
            'IMPLEMENTATION',
            'DELAYED',
            'COMPLETED',
          ]),
        ),
      )
      .orderBy(schema.project.referenceNumber),

    db
      .select({
        projectId: schema.partnership.projectId,
        status: schema.partnership.status,
      })
      .from(schema.partnershipParty)
      .innerJoin(schema.partnership, eq(schema.partnership.id, schema.partnershipParty.partnershipId))
      .where(and(eq(schema.partnershipParty.organizationId, org.id), eq(schema.partnershipParty.partyRole, 'CSR_FUNDER'))),
  ]);

  const entryIds = ledgerReceipts.map((r) => r.id);
  const allocationRows = entryIds.length
    ? await db
        .select({
          sourceEntryId: schema.csrFundAllocation.sourceEntryId,
          allocated: sql<string>`coalesce(sum(${schema.csrFundAllocation.amount}),0)`,
        })
        .from(schema.csrFundAllocation)
        .where(and(inArray(schema.csrFundAllocation.sourceEntryId, entryIds), eq(schema.csrFundAllocation.status, 'ACTIVE')))
        .groupBy(schema.csrFundAllocation.sourceEntryId)
    : [];
  const allocatedByEntry = new Map(allocationRows.map((a) => [a.sourceEntryId, n(a.allocated)]));

  const approvedTotal = ledgerReceipts.reduce((s, r) => s + n(r.amount), 0);
  const allocatedTotal = ledgerReceipts.reduce((s, r) => s + (allocatedByEntry.get(r.id) ?? 0), 0);
  const pendingRows = submissions.filter((s) => s.status === 'PENDING');
  const returnedRows = submissions.filter((s) => s.status === 'RETURNED');
  const pendingTotal = pendingRows.reduce((s, r) => s + n(r.amount), 0);

  return {
    org,
    kpis: {
      approvedTotal,
      allocatedTotal,
      unallocatedBalance: Math.max(0, approvedTotal - allocatedTotal),
      pendingTotal,
      pendingCount: pendingRows.length,
      returnedCount: returnedRows.length,
      partneredProjectsCount: partnerships.length,
    },
    submissions,
    ledgerReceipts: ledgerReceipts.map((r) => ({
      ...r,
      allocatedAmount: allocatedByEntry.get(r.id) ?? 0,
    })),
    projects,
  };
}

export type PartnerFundWorkspaceData = Awaited<ReturnType<typeof getPartnerFundWorkspace>>;

async function validateSubmissionScope(
  organizationId: string,
  projectId: string | null | undefined,
  sourceDocumentId: string | null | undefined,
) {
  const db = getDb();
  if (projectId) {
    const [p] = await db
      .select({id: schema.project.id})
      .from(schema.project)
      .where(and(eq(schema.project.id, projectId), isNull(schema.project.deletedAt)));
    if (!p) throw new UserFacingError('Selected project could not be found.');
    await assertNotFrozen('project', p.id);
  }
  if (sourceDocumentId) {
    const [doc] = await db
      .select({id: schema.document.id, organizationId: schema.document.organizationId})
      .from(schema.document)
      .where(and(eq(schema.document.id, sourceDocumentId), isNull(schema.document.deletedAt)));
    if (!doc || doc.organizationId !== organizationId) {
      throw new UserFacingError('Supporting proof document must belong to your organization.');
    }
  }
}

async function notifyNodalOfficersOfSubmission(orgName: string, amount: number, bankReference: string, narration: string, isResubmit = false) {
  const db = getDb();
  const nodals = await db
    .select({id: schema.user.id})
    .from(schema.user)
    .where(and(eq(schema.user.role, 'DISTRICT_CSR_NODAL_OFFICER'), eq(schema.user.isActive, true)));
  if (nodals.length === 0) return;
  await notifyUsers(
    nodals.map((u) => u.id),
    {
      event: 'PARTNER_FUND_SUBMITTED',
      title: `${orgName}: ₹${amount.toLocaleString('en-IN')} ${isResubmit ? 'resubmitted' : 'sent'} for Nodal approval`,
      body: `Ref ${bankReference} — ${narration}`,
      href: '/dc/funds?tab=submissions',
    },
  );
}

export interface PartnerFundSubmitInput {
  amount: number;
  transactionDate: string;
  financialYear?: string | null;
  paymentMode: PaymentMode;
  bankReference: string;
  remitterBank?: string | null;
  projectId?: string | null;
  sourceDocumentId?: string | null;
  narration: string;
}

export async function submitPartnerFund(actor: Actor, input: PartnerFundSubmitInput) {
  assertPermission(actor.role, 'fund.submit');
  const org = await getOwnOrganization(actor);
  if (org.kind !== 'CORPORATE') {
    throw new ForbiddenError('Only corporate CSR partners can submit CSR fund remittances.');
  }
  if (!(input.amount > 0) || !Number.isFinite(input.amount)) {
    throw new UserFacingError('Enter a transfer amount greater than zero.');
  }
  await validateSubmissionScope(org.id, input.projectId, input.sourceDocumentId);

  const db = getDb();
  const [activeAccount] = await db
    .select({id: schema.csrFundAccount.id})
    .from(schema.csrFundAccount)
    .where(eq(schema.csrFundAccount.isActive, true))
    .orderBy(desc(schema.csrFundAccount.createdAt))
    .limit(1);

  const fy = input.financialYear?.trim() || deriveIndianFy(input.transactionDate);
  const orgLabel = org.displayName ?? org.legalName;

  const [row] = await db
    .insert(schema.csrFundSubmission)
    .values({
      organizationId: org.id,
      projectId: input.projectId || null,
      accountId: activeAccount?.id ?? null,
      amount: String(input.amount),
      transactionDate: input.transactionDate,
      financialYear: fy,
      paymentMode: input.paymentMode,
      bankReference: input.bankReference.trim(),
      remitterBank: input.remitterBank?.trim() || null,
      narration: input.narration.trim(),
      sourceDocumentId: input.sourceDocumentId || null,
      status: 'PENDING',
      submittedBy: actor.id,
    })
    .returning();

  await audit(actor, {
    action: 'fund.partner_submission.create',
    targetType: 'csr_fund_submission',
    targetId: row.id,
    summary: `${orgLabel}: ₹${input.amount.toLocaleString('en-IN')} CSR fund remittance logged (${input.bankReference})`,
    after: {
      organizationId: org.id,
      amount: input.amount,
      transactionDate: input.transactionDate,
      bankReference: input.bankReference.trim(),
      projectId: input.projectId || null,
    },
  });

  await notifyNodalOfficersOfSubmission(orgLabel, input.amount, input.bankReference.trim(), input.narration.trim(), false);
  return row;
}

export async function updatePartnerFund(
  actor: Actor,
  input: PartnerFundSubmitInput & {submissionId: string},
) {
  assertPermission(actor.role, 'fund.submit');
  const org = await getOwnOrganization(actor);
  if (org.kind !== 'CORPORATE') throw new ForbiddenError();
  if (!(input.amount > 0) || !Number.isFinite(input.amount)) {
    throw new UserFacingError('Enter a transfer amount greater than zero.');
  }
  await validateSubmissionScope(org.id, input.projectId, input.sourceDocumentId);

  const fy = input.financialYear?.trim() || deriveIndianFy(input.transactionDate);
  const orgLabel = org.displayName ?? org.legalName;

  const updated = await withTransaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(schema.csrFundSubmission)
      .where(eq(schema.csrFundSubmission.id, input.submissionId))
      .for('update');
    if (!existing) throw new UserFacingError('Fund submission not found.');
    if (existing.organizationId !== org.id) throw new ForbiddenError('You can only update your own company entries.');
    if (existing.status !== 'PENDING' && existing.status !== 'RETURNED') {
      throw new UserFacingError('Approved or withdrawn fund entries cannot be edited.');
    }
    if (existing.projectId) await holdOpenProject(tx, existing.projectId);

    const [row] = await tx
      .update(schema.csrFundSubmission)
      .set({
        projectId: input.projectId || null,
        amount: String(input.amount),
        transactionDate: input.transactionDate,
        financialYear: fy,
        paymentMode: input.paymentMode,
        bankReference: input.bankReference.trim(),
        remitterBank: input.remitterBank?.trim() || null,
        narration: input.narration.trim(),
        sourceDocumentId: input.sourceDocumentId || null,
        status: 'PENDING',
        reviewedBy: null,
        reviewedAt: null,
        reviewComment: null,
        updatedAt: new Date(),
      })
      .where(eq(schema.csrFundSubmission.id, existing.id))
      .returning();

    await audit(
      actor,
      {
        action: 'fund.partner_submission.update',
        targetType: 'csr_fund_submission',
        targetId: row.id,
        summary: `${orgLabel}: updated CSR fund remittance (${input.bankReference}) to ₹${input.amount.toLocaleString('en-IN')}`,
        before: {amount: existing.amount, status: existing.status, bankReference: existing.bankReference},
        after: {amount: input.amount, status: 'PENDING', bankReference: input.bankReference.trim()},
      },
      tx,
    );
    return row;
  });

  await notifyNodalOfficersOfSubmission(orgLabel, input.amount, input.bankReference.trim(), input.narration.trim(), true);
  return updated;
}

export async function withdrawPartnerFund(actor: Actor, submissionId: string) {
  assertPermission(actor.role, 'fund.submit');
  const org = await getOwnOrganization(actor);
  if (org.kind !== 'CORPORATE') throw new ForbiddenError();

  return withTransaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(schema.csrFundSubmission)
      .where(eq(schema.csrFundSubmission.id, submissionId))
      .for('update');
    if (!existing) throw new UserFacingError('Fund submission not found.');
    if (existing.organizationId !== org.id) throw new ForbiddenError('You can only withdraw your own company entries.');
    if (existing.status !== 'PENDING' && existing.status !== 'RETURNED') {
      throw new UserFacingError('Only pending or returned fund submissions can be withdrawn.');
    }
    if (existing.projectId) await holdOpenProject(tx, existing.projectId);
    const [row] = await tx
      .update(schema.csrFundSubmission)
      .set({status: 'WITHDRAWN', updatedAt: new Date()})
      .where(eq(schema.csrFundSubmission.id, existing.id))
      .returning();

    await audit(
      actor,
      {
        action: 'fund.partner_submission.withdraw',
        targetType: 'csr_fund_submission',
        targetId: row.id,
        summary: `${org.displayName ?? org.legalName}: withdrew fund remittance (${existing.bankReference})`,
      },
      tx,
    );
    return row;
  });
}

export async function reviewPartnerFundSubmission(
  actor: Actor,
  input: {
    submissionId: string;
    decision: 'APPROVE' | 'RETURN';
    amount?: number | null;
    transactionDate?: string | null;
    bankReference?: string | null;
    comment?: string | null;
  },
) {
  if (!can(actor.role, 'fund.manage')) throw new ForbiddenError();
  if (input.decision === 'RETURN' && !input.comment?.trim()) {
    throw new UserFacingError('Explain what the CSR partner must verify or correct.');
  }

  const outcome = await withTransaction(async (tx) => {
    const [sub] = await tx
      .select()
      .from(schema.csrFundSubmission)
      .where(eq(schema.csrFundSubmission.id, input.submissionId))
      .for('update');
    if (!sub) throw new UserFacingError('Partner fund submission not found.');
    if (sub.status !== 'PENDING') {
      throw new UserFacingError('Only pending partner fund submissions can be reviewed.');
    }

    const [org] = await tx.select().from(schema.organization).where(eq(schema.organization.id, sub.organizationId));
    if (!org) throw new UserFacingError('Partner organization record not found.');
    // Money for a project that has since been deleted is still real: credit it without the project.
    const projectId = sub.projectId && (await holdOpenProject(tx, sub.projectId)) ? sub.projectId : null;

    if (input.decision === 'RETURN') {
      const comment = input.comment!.trim();
      const [row] = await tx
        .update(schema.csrFundSubmission)
        .set({
          status: 'RETURNED',
          reviewedBy: actor.id,
          reviewedAt: new Date(),
          reviewComment: comment,
          updatedAt: new Date(),
        })
        .where(eq(schema.csrFundSubmission.id, sub.id))
        .returning();

      await audit(
        actor,
        {
          action: 'fund.partner_submission.return',
          targetType: 'csr_fund_submission',
          targetId: sub.id,
          summary: `Returned CSR fund remittance from ${org.legalName} (${sub.bankReference}): ${comment}`,
          before: {status: sub.status},
          after: {status: 'RETURNED', reviewComment: comment},
        },
        tx,
      );
      return {row, org, verifiedAmount: n(sub.amount), verifiedRef: sub.bankReference};
    }

    const verifiedAmount = input.amount != null && Number.isFinite(input.amount) ? input.amount : n(sub.amount);
    if (!(verifiedAmount > 0)) throw new UserFacingError('Approved fund amount must be greater than zero.');
    const verifiedDate = input.transactionDate?.trim() || sub.transactionDate;
    const verifiedRef = input.bankReference?.trim() || sub.bankReference;

    let account = sub.accountId
      ? (await tx.select().from(schema.csrFundAccount).where(eq(schema.csrFundAccount.id, sub.accountId)).for('update'))[0]
      : undefined;
    if (!account || !account.isActive) {
      account = (
        await tx
          .select()
          .from(schema.csrFundAccount)
          .where(eq(schema.csrFundAccount.isActive, true))
          .orderBy(desc(schema.csrFundAccount.createdAt))
          .limit(1)
          .for('update')
      )[0];
    }
    if (!account) {
      throw new UserFacingError('Initialise the District CSR Bank Account under Funds & Sanctions before approving deposits.');
    }
    await assertNotFrozen('fund_account', account.id, tx);
    if (verifiedDate < account.openingBalanceDate) {
      throw new UserFacingError(`Credit date cannot be earlier than bank ledger opening date (${account.openingBalanceDate}).`);
    }

    const comment = input.comment?.trim() || 'Verified against bank remittance & credited to District CSR Passbook.';
    const [entry] = await tx
      .insert(schema.csrFundEntry)
      .values({
        accountId: account.id,
        entryType: 'COMPANY_RECEIPT',
        direction: 'CREDIT',
        amount: String(verifiedAmount),
        transactionDate: verifiedDate,
        bankReference: verifiedRef,
        sourceName: org.legalName,
        organizationId: org.id,
        projectId,
        narration: `${sub.narration}${sub.remitterBank ? ` (Remitted via ${sub.remitterBank})` : ''}`,
        sourceDocumentId: sub.sourceDocumentId,
        createdBy: actor.id,
      })
      .returning();

    const [row] = await tx
      .update(schema.csrFundSubmission)
      .set({
        accountId: account.id,
        projectId,
        amount: String(verifiedAmount),
        transactionDate: verifiedDate,
        bankReference: verifiedRef,
        status: 'APPROVED',
        ledgerEntryId: entry.id,
        reviewedBy: actor.id,
        reviewedAt: new Date(),
        reviewComment: comment,
        updatedAt: new Date(),
      })
      .where(eq(schema.csrFundSubmission.id, sub.id))
      .returning();

    await audit(
      actor,
      {
        action: 'fund.partner_submission.approve',
        targetType: 'csr_fund_submission',
        targetId: sub.id,
        summary: `Approved ₹${verifiedAmount.toLocaleString('en-IN')} from ${org.legalName} (${verifiedRef}) into District CSR Passbook.`,
        before: {status: sub.status},
        after: {status: 'APPROVED', ledgerEntryId: entry.id, amount: verifiedAmount, bankReference: verifiedRef},
      },
      tx,
    );

    return {row, org, verifiedAmount, verifiedRef};
  });

  const db = getDb();
  const orgUsers = await db
    .select({id: schema.user.id})
    .from(schema.user)
    .where(and(eq(schema.user.organizationId, outcome.org.id), eq(schema.user.isActive, true)));
  await notifyUsers(
    [outcome.row.submittedBy, ...orgUsers.map((u) => u.id)],
    {
      event: 'PARTNER_FUND_REVIEWED',
      title:
        input.decision === 'APPROVE'
          ? `CSR fund approved & credited: ₹${outcome.verifiedAmount.toLocaleString('en-IN')} (${outcome.verifiedRef})`
          : `CSR fund returned for correction (${outcome.verifiedRef})`,
      body: outcome.row.reviewComment ?? undefined,
      href: '/corporate/funds',
    },
  );

  return outcome.row;
}
