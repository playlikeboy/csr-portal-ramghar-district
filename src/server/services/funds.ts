import 'server-only';
import {and, desc, eq, inArray, isNotNull, isNull, lte, notExists, sql} from 'drizzle-orm';
import {DIRECT_RELEASE, TAX_DEDUCTION} from '@/lib/fund-labels';
import {UserFacingError} from '../action';
import {audit} from '../audit';
import type {Actor} from '../authz';
import {getDb, schema, withTransaction, type Tx} from '../db';
import {can, ForbiddenError} from '../rbac';
import {assertNotFrozen, getFreeze, holdOpenProject, listFrozenIds} from './freeze';
import {listPartnerSubmissionsForNodal} from './partner-funds';

const n = (v: unknown) => Number(v ?? 0);

const ALLOCATABLE = [
  'APPROVED_FOR_LISTING',
  'PUBLISHED',
  'INTEREST_RECEIVED',
  'PARTNERSHIP_IN_PROGRESS',
  'PARTNERSHIP_FORMALIZED',
  'IMPLEMENTATION',
  'DELAYED',
  'COMPLETED',
  'CLOSED',
] as const;

/** Locks the ledger for a change. Throws when it is missing or frozen. */
export async function lockAccount(tx: Tx, id: string) {
  const [account] = await tx.select().from(schema.csrFundAccount).where(eq(schema.csrFundAccount.id, id)).for('update');
  if (!account || !account.isActive) throw new UserFacingError('Active district CSR account not found.');
  await assertNotFrozen('fund_account', id, tx);
  return account;
}

export async function balanceInTx(tx: Tx, account: typeof schema.csrFundAccount.$inferSelect) {
  const [t] = await tx
    .select({
      credits: sql<string>`coalesce(sum(case when ${schema.csrFundEntry.direction}='CREDIT' then ${schema.csrFundEntry.amount} else 0 end),0)`,
      debits: sql<string>`coalesce(sum(case when ${schema.csrFundEntry.direction}='DEBIT' then ${schema.csrFundEntry.amount} else 0 end),0)`,
    })
    .from(schema.csrFundEntry)
    .where(eq(schema.csrFundEntry.accountId, account.id));
  return n(account.openingBalance) + n(t?.credits) - n(t?.debits);
}

/** All CSR money received so far: the opening balance and every credit, less bank tax and before any release. Null until a bank account exists. */
export async function getFundTillDate(): Promise<number | null> {
  const db = getDb();
  const [account] = await db
    .select({id: schema.csrFundAccount.id, openingBalance: schema.csrFundAccount.openingBalance})
    .from(schema.csrFundAccount)
    .where(eq(schema.csrFundAccount.isActive, true))
    .orderBy(desc(schema.csrFundAccount.createdAt))
    .limit(1);
  if (!account) return null;
  const [received] = await db
    .select({
      total: sql<string>`coalesce(sum(case when ${schema.csrFundEntry.direction}='CREDIT' then ${schema.csrFundEntry.amount} when ${schema.csrFundEntry.entryType}=${TAX_DEDUCTION} then -${schema.csrFundEntry.amount} else 0 end),0)`,
    })
    .from(schema.csrFundEntry)
    .where(eq(schema.csrFundEntry.accountId, account.id));
  return n(account.openingBalance) + n(received?.total);
}

export async function reservedInTx(tx: Tx, accountId: string) {
  const [a] = await tx
    .select({v: sql<string>`coalesce(sum(${schema.csrFundAllocation.amount}),0)`})
    .from(schema.csrFundAllocation)
    .where(and(eq(schema.csrFundAllocation.accountId, accountId), eq(schema.csrFundAllocation.status, 'ACTIVE')));
  const [r] = await tx
    .select({v: sql<string>`coalesce(sum(${schema.csrFundEntry.amount}),0)`})
    .from(schema.csrFundRelease)
    .innerJoin(schema.csrFundAllocation, eq(schema.csrFundAllocation.id, schema.csrFundRelease.allocationId))
    .innerJoin(schema.csrFundEntry, eq(schema.csrFundEntry.id, schema.csrFundRelease.ledgerEntryId))
    .where(and(eq(schema.csrFundAllocation.accountId, accountId), eq(schema.csrFundAllocation.status, 'ACTIVE')));
  return Math.max(0, n(a?.v) - n(r?.v));
}

export async function createFundAccount(
  actor: Actor,
  input: {
    accountName: string;
    bankName: string;
    branchName?: string | null;
    maskedAccountNumber?: string | null;
    openingBalance: number;
    openingBalanceDate: string;
  },
) {
  if (!can(actor.role, 'fund.manage')) throw new ForbiddenError();
  if (input.openingBalance < 0) throw new UserFacingError('Opening balance cannot be negative.');
  return withTransaction(async (tx) => {
    const [row] = await tx
      .insert(schema.csrFundAccount)
      .values({
        accountName: input.accountName.trim(),
        bankName: input.bankName.trim(),
        branchName: input.branchName?.trim() || null,
        maskedAccountNumber: input.maskedAccountNumber?.trim() || null,
        openingBalance: String(input.openingBalance),
        openingBalanceDate: input.openingBalanceDate,
        createdBy: actor.id,
      })
      .returning();
    await audit(
      actor,
      {
        action: 'fund.account.create',
        targetType: 'csr_fund_account',
        targetId: row.id,
        summary: `Initialised ${row.accountName} with opening balance ₹${input.openingBalance.toLocaleString('en-IN')}.`,
        after: {
          accountName: row.accountName,
          bankName: row.bankName,
          openingBalance: input.openingBalance,
          openingBalanceDate: input.openingBalanceDate,
        },
      },
      tx,
    );
    return row;
  });
}

export async function recordFundCredit(
  actor: Actor,
  input: {
    accountId: string;
    entryType: 'COMPANY_RECEIPT' | 'INTEREST_CREDIT' | 'LEGACY_RECEIPT' | 'OTHER_RECEIPT';
    amount: number;
    transactionDate: string;
    bankReference?: string | null;
    sourceName: string;
    organizationId?: string | null;
    sourceDocumentId?: string | null;
    narration: string;
  },
) {
  if (!can(actor.role, 'fund.manage')) throw new ForbiddenError();
  if (!(input.amount > 0) || !Number.isFinite(input.amount)) {
    throw new UserFacingError('Amount must be greater than zero.');
  }
  if ((input.entryType === 'COMPANY_RECEIPT' || input.entryType === 'LEGACY_RECEIPT') && !input.sourceName.trim()) {
    throw new UserFacingError('Enter the company or source name.');
  }
  return withTransaction(async (tx) => {
    const account = await lockAccount(tx, input.accountId);
    if (input.entryType !== 'LEGACY_RECEIPT' && input.transactionDate < account.openingBalanceDate) {
      throw new UserFacingError('Receipt date cannot be earlier than the account opening balance date.');
    }
    if (input.entryType === 'INTEREST_CREDIT' && !input.bankReference?.trim()) {
      throw new UserFacingError('Enter the bank statement / passbook reference for this monthly interest credit.');
    }
    let registeredSourceName: string | null = null;
    if (input.organizationId) {
      const [org] = await tx.select().from(schema.organization).where(eq(schema.organization.id, input.organizationId));
      if (!org || org.deletedAt || org.kind !== 'CORPORATE') throw new UserFacingError('Choose a valid corporate organization.');
      registeredSourceName = org.legalName;
    }
    if (input.sourceDocumentId) {
      const [doc] = await tx.select({id: schema.document.id}).from(schema.document).where(and(eq(schema.document.id, input.sourceDocumentId), isNull(schema.document.deletedAt)));
      if (!doc) throw new UserFacingError('Supporting document could not be found.');
    }
    const resolvedSource =
      input.entryType === 'INTEREST_CREDIT'
        ? input.sourceName.trim() || 'Monthly Bank Interest'
        : registeredSourceName ?? input.sourceName.trim();

    const [entry] = await tx
      .insert(schema.csrFundEntry)
      .values({
        accountId: input.accountId,
        entryType: input.entryType,
        direction: 'CREDIT',
        amount: String(input.amount),
        transactionDate: input.transactionDate,
        bankReference: input.bankReference?.trim() || null,
        sourceName: resolvedSource,
        organizationId: input.entryType === 'COMPANY_RECEIPT' || input.entryType === 'LEGACY_RECEIPT' ? input.organizationId || null : null,
        sourceDocumentId: input.sourceDocumentId || null,
        narration: input.narration.trim(),
        createdBy: actor.id,
      })
      .returning();

    const actionMap = {
      INTEREST_CREDIT: 'fund.interest.credit',
      COMPANY_RECEIPT: 'fund.receipt.create',
      LEGACY_RECEIPT: 'fund.legacy.credit',
      OTHER_RECEIPT: 'fund.other.credit',
    } as const;

    await audit(
      actor,
      {
        action: actionMap[input.entryType],
        targetType: 'csr_fund_entry',
        targetId: entry.id,
        summary: `${resolvedSource}: ₹${input.amount.toLocaleString('en-IN')} credited to District CSR Fund.`,
        after: {
          entryType: input.entryType,
          amount: input.amount,
          transactionDate: input.transactionDate,
          bankReference: input.bankReference || null,
          sourceName: resolvedSource,
          sourceDocumentId: input.sourceDocumentId || null,
        },
      },
      tx,
    );
    return entry;
  });
}

export async function allocateFund(
  actor: Actor,
  input: {
    accountId: string;
    sourceEntryId: string;
    projectId: string;
    amount: number;
    allocationReference: string;
    allocationDate: string;
    purpose: string;
  },
) {
  if (!can(actor.role, 'fund.manage')) throw new ForbiddenError();
  if (!(input.amount > 0) || !Number.isFinite(input.amount)) {
    throw new UserFacingError('Sanction / allocation amount must be greater than zero.');
  }
  return withTransaction(async (tx) => {
    const account = await lockAccount(tx, input.accountId);
    const [source] = await tx.select().from(schema.csrFundEntry).where(eq(schema.csrFundEntry.id, input.sourceEntryId));
    if (!source || source.accountId !== account.id || source.direction !== 'CREDIT' || source.entryType === 'REVERSAL') {
      throw new UserFacingError('Select a valid receipt or interest credit from this account.');
    }
    const [project] = await tx
      .select()
      .from(schema.project)
      .where(and(eq(schema.project.id, input.projectId), isNull(schema.project.deletedAt)))
      .for('share');
    if (!project || !ALLOCATABLE.includes(project.status as (typeof ALLOCATABLE)[number])) {
      throw new UserFacingError('Only an administratively sanctioned / approved project can receive fund allocation.');
    }
    await assertNotFrozen('project', project.id, tx);
    const [direct] = await tx.select({id: schema.csrFundEntry.id}).from(schema.csrFundEntry).where(and(eq(schema.csrFundEntry.projectId, project.id), eq(schema.csrFundEntry.entryType, DIRECT_RELEASE))).limit(1);
    if (direct) throw new UserFacingError('Released money of this project is deducted from its own page. Edit the project to release more.');
    const [used] = await tx
      .select({v: sql<string>`coalesce(sum(${schema.csrFundAllocation.amount}),0)`})
      .from(schema.csrFundAllocation)
      .where(and(eq(schema.csrFundAllocation.sourceEntryId, source.id), eq(schema.csrFundAllocation.status, 'ACTIVE')));
    const sourceLeft = n(source.amount) - n(used?.v);
    if (input.amount > sourceLeft) {
      throw new UserFacingError(`Only ₹${Math.max(0, sourceLeft).toLocaleString('en-IN')} remains unallocated in this receipt.`);
    }
    const current = await balanceInTx(tx, account);
    const reserved = await reservedInTx(tx, account.id);
    if (input.amount > current - reserved) {
      throw new UserFacingError(`Only ₹${Math.max(0, current - reserved).toLocaleString('en-IN')} remains available for new sanctions.`);
    }
    const [row] = await tx
      .insert(schema.csrFundAllocation)
      .values({
        accountId: account.id,
        sourceEntryId: source.id,
        projectId: project.id,
        amount: String(input.amount),
        allocationReference: input.allocationReference.trim(),
        allocationDate: input.allocationDate,
        purpose: input.purpose.trim(),
        createdBy: actor.id,
      })
      .returning();
    await audit(
      actor,
      {
        action: 'fund.project.allocate',
        targetType: 'csr_fund_allocation',
        targetId: row.id,
        summary: `Sanctioned ₹${input.amount.toLocaleString('en-IN')} to ${project.referenceNumber} (${input.allocationReference}).`,
        after: {
          projectId: project.id,
          sourceEntryId: source.id,
          amount: input.amount,
          reference: input.allocationReference,
          purpose: input.purpose,
        },
      },
      tx,
    );
    return row;
  });
}

export async function releaseFund(
  actor: Actor,
  input: {
    accountId: string;
    allocationId: string;
    amount: number;
    releaseDate: string;
    instalmentNumber: number;
    paymentReference: string;
    remarks?: string | null;
  },
) {
  if (!can(actor.role, 'fund.manage')) throw new ForbiddenError();
  if (!(input.amount > 0) || !Number.isFinite(input.amount) || !Number.isInteger(input.instalmentNumber) || input.instalmentNumber < 1) {
    throw new UserFacingError('Enter a valid amount and instalment number.');
  }
  return withTransaction(async (tx) => {
    const account = await lockAccount(tx, input.accountId);
    const [allocation] = await tx
      .select()
      .from(schema.csrFundAllocation)
      .where(and(eq(schema.csrFundAllocation.id, input.allocationId), eq(schema.csrFundAllocation.accountId, account.id)))
      .for('update');
    if (!allocation || allocation.status !== 'ACTIVE') throw new UserFacingError('Active project allocation not found.');
    await holdOpenProject(tx, allocation.projectId);
    const [released] = await tx
      .select({v: sql<string>`coalesce(sum(${schema.csrFundEntry.amount}),0)`})
      .from(schema.csrFundRelease)
      .innerJoin(schema.csrFundEntry, eq(schema.csrFundEntry.id, schema.csrFundRelease.ledgerEntryId))
      .where(eq(schema.csrFundRelease.allocationId, allocation.id));
    const left = n(allocation.amount) - n(released?.v);
    if (input.amount > left) {
      throw new UserFacingError(`Only ₹${Math.max(0, left).toLocaleString('en-IN')} remains unreleased on this sanction.`);
    }
    const balance = await balanceInTx(tx, account);
    if (input.amount > balance) throw new UserFacingError('Insufficient bank balance for this release.');

    const [entry] = await tx
      .insert(schema.csrFundEntry)
      .values({
        accountId: account.id,
        entryType: 'PROJECT_RELEASE',
        direction: 'DEBIT',
        amount: String(input.amount),
        transactionDate: input.releaseDate,
        bankReference: input.paymentReference.trim(),
        sourceName: 'District CSR Fund Release',
        projectId: allocation.projectId,
        narration: input.remarks?.trim() || `Instalment ${input.instalmentNumber} against ${allocation.allocationReference}.`,
        createdBy: actor.id,
      })
      .returning();
    const [release] = await tx
      .insert(schema.csrFundRelease)
      .values({
        allocationId: allocation.id,
        ledgerEntryId: entry.id,
        instalmentNumber: input.instalmentNumber,
        releaseDate: input.releaseDate,
        paymentReference: input.paymentReference.trim(),
        remarks: input.remarks?.trim() || null,
        createdBy: actor.id,
      })
      .returning();
    await audit(
      actor,
      {
        action: 'fund.project.release',
        targetType: 'csr_fund_release',
        targetId: release.id,
        summary: `Released ₹${input.amount.toLocaleString('en-IN')} (Instalment ${input.instalmentNumber}) for ${allocation.allocationReference}.`,
        after: {
          allocationId: allocation.id,
          ledgerEntryId: entry.id,
          amount: input.amount,
          releaseDate: input.releaseDate,
          paymentReference: input.paymentReference,
        },
      },
      tx,
    );
    return release;
  });
}

export async function reconcileFund(
  actor: Actor,
  input: {
    accountId: string;
    statementDate: string;
    statementClosingBalance: number;
    statementReference?: string | null;
    notes?: string | null;
  },
) {
  if (!can(actor.role, 'fund.manage')) throw new ForbiddenError();
  if (input.statementClosingBalance < 0 || !Number.isFinite(input.statementClosingBalance)) {
    throw new UserFacingError('Enter a valid bank statement balance.');
  }
  return withTransaction(async (tx) => {
    const account = await lockAccount(tx, input.accountId);
    const [totals] = await tx
      .select({
        credits: sql<string>`coalesce(sum(case when ${schema.csrFundEntry.direction}='CREDIT' then ${schema.csrFundEntry.amount} else 0 end),0)`,
        debits: sql<string>`coalesce(sum(case when ${schema.csrFundEntry.direction}='DEBIT' then ${schema.csrFundEntry.amount} else 0 end),0)`,
      })
      .from(schema.csrFundEntry)
      .where(and(eq(schema.csrFundEntry.accountId, account.id), lte(schema.csrFundEntry.transactionDate, input.statementDate)));
    const ledger = n(account.openingBalance) + n(totals?.credits) - n(totals?.debits);
    const variance = input.statementClosingBalance - ledger;
    const [row] = await tx
      .insert(schema.csrFundReconciliation)
      .values({
        accountId: account.id,
        statementDate: input.statementDate,
        statementClosingBalance: String(input.statementClosingBalance),
        ledgerBalance: String(ledger),
        variance: String(variance),
        statementReference: input.statementReference?.trim() || null,
        notes: input.notes?.trim() || null,
        reconciledBy: actor.id,
      })
      .returning();
    await audit(
      actor,
      {
        action: 'fund.bank.reconcile',
        targetType: 'csr_fund_reconciliation',
        targetId: row.id,
        summary: `Reconciled bank statement as on ${input.statementDate}; variance ₹${variance.toLocaleString('en-IN')}.`,
        after: {
          statementClosingBalance: input.statementClosingBalance,
          ledgerBalance: ledger,
          variance,
          statementReference: input.statementReference || null,
        },
      },
      tx,
    );
    return row;
  });
}

export async function getFundDashboard(requestedAccountId?: string) {
  const db = getDb();
  const accounts = await db
    .select()
    .from(schema.csrFundAccount)
    .where(eq(schema.csrFundAccount.isActive, true))
    .orderBy(desc(schema.csrFundAccount.createdAt));
  const account = accounts.find((a) => a.id === requestedAccountId) ?? accounts[0] ?? null;

  const [projects, corporates, partnerSubmissions] = await Promise.all([
    db
      .select({
        id: schema.project.id,
        reference: schema.project.referenceNumber,
        title: schema.project.title,
        approvedBudget: schema.project.approvedBudget,
        estimatedBudget: schema.project.estimatedBudget,
      })
      .from(schema.project)
      .where(
        and(
          isNull(schema.project.deletedAt),
          inArray(schema.project.status, [...ALLOCATABLE]),
          notExists(db.select({id: schema.csrFundEntry.id}).from(schema.csrFundEntry).where(and(eq(schema.csrFundEntry.projectId, schema.project.id), eq(schema.csrFundEntry.entryType, DIRECT_RELEASE)))),
        ),
      )
      .orderBy(schema.project.referenceNumber),
    db
      .select({id: schema.organization.id, name: schema.organization.legalName})
      .from(schema.organization)
      .where(and(eq(schema.organization.kind, 'CORPORATE'), isNull(schema.organization.deletedAt)))
      .orderBy(schema.organization.legalName),
    listPartnerSubmissionsForNodal(),
  ]);

  const pendingPartnerSubmissionsCount = partnerSubmissions.filter((s) => s.status === 'PENDING').length;

  if (!account) {
    return {
      accounts,
      account: null,
      accountFreeze: null,
      position: null,
      entries: [],
      allocations: [],
      releases: [],
      reconciliations: [],
      sources: [],
      projects,
      corporates,
      partnerSubmissions,
      pendingPartnerSubmissionsCount,
    };
  }

  const [ledger, allocations, releases, reconciliations, frozenEntryIds, accountFreeze, submissionEntries] = await Promise.all([
    db
      .select({
        id: schema.csrFundEntry.id,
        entryType: schema.csrFundEntry.entryType,
        direction: schema.csrFundEntry.direction,
        amount: schema.csrFundEntry.amount,
        transactionDate: schema.csrFundEntry.transactionDate,
        bankReference: schema.csrFundEntry.bankReference,
        sourceName: schema.csrFundEntry.sourceName,
        narration: schema.csrFundEntry.narration,
        sourceDocumentId: schema.csrFundEntry.sourceDocumentId,
        organizationId: schema.csrFundEntry.organizationId,
        createdAt: schema.csrFundEntry.createdAt,
        organizationName: schema.organization.legalName,
        projectReference: schema.project.referenceNumber,
        projectTitle: schema.project.title,
        actorName: schema.user.name,
        reversalOfId: schema.csrFundEntry.reversalOfId,
      })
      .from(schema.csrFundEntry)
      .leftJoin(schema.organization, eq(schema.organization.id, schema.csrFundEntry.organizationId))
      .leftJoin(schema.project, eq(schema.project.id, schema.csrFundEntry.projectId))
      .leftJoin(schema.user, eq(schema.user.id, schema.csrFundEntry.createdBy))
      .where(eq(schema.csrFundEntry.accountId, account.id))
      .orderBy(desc(schema.csrFundEntry.transactionDate), desc(schema.csrFundEntry.createdAt)),
    db
      .select({
        id: schema.csrFundAllocation.id,
        amount: schema.csrFundAllocation.amount,
        allocationReference: schema.csrFundAllocation.allocationReference,
        allocationDate: schema.csrFundAllocation.allocationDate,
        purpose: schema.csrFundAllocation.purpose,
        status: schema.csrFundAllocation.status,
        projectReference: schema.project.referenceNumber,
        projectTitle: schema.project.title,
        sourceEntryId: schema.csrFundEntry.id,
        sourceName: schema.csrFundEntry.sourceName,
        sourceType: schema.csrFundEntry.entryType,
        companyName: schema.organization.legalName,
      })
      .from(schema.csrFundAllocation)
      .innerJoin(schema.project, eq(schema.project.id, schema.csrFundAllocation.projectId))
      .innerJoin(schema.csrFundEntry, eq(schema.csrFundEntry.id, schema.csrFundAllocation.sourceEntryId))
      .leftJoin(schema.organization, eq(schema.organization.id, schema.csrFundEntry.organizationId))
      .where(eq(schema.csrFundAllocation.accountId, account.id))
      .orderBy(desc(schema.csrFundAllocation.allocationDate)),
    db
      .select({
        id: schema.csrFundRelease.id,
        allocationId: schema.csrFundRelease.allocationId,
        amount: schema.csrFundEntry.amount,
        releaseDate: schema.csrFundRelease.releaseDate,
        instalmentNumber: schema.csrFundRelease.instalmentNumber,
        paymentReference: schema.csrFundRelease.paymentReference,
        remarks: schema.csrFundRelease.remarks,
        projectReference: schema.project.referenceNumber,
        projectTitle: schema.project.title,
      })
      .from(schema.csrFundRelease)
      .innerJoin(schema.csrFundEntry, eq(schema.csrFundEntry.id, schema.csrFundRelease.ledgerEntryId))
      .innerJoin(schema.csrFundAllocation, eq(schema.csrFundAllocation.id, schema.csrFundRelease.allocationId))
      .innerJoin(schema.project, eq(schema.project.id, schema.csrFundAllocation.projectId))
      .where(eq(schema.csrFundAllocation.accountId, account.id))
      .orderBy(desc(schema.csrFundRelease.releaseDate)),
    db
      .select()
      .from(schema.csrFundReconciliation)
      .where(eq(schema.csrFundReconciliation.accountId, account.id))
      .orderBy(desc(schema.csrFundReconciliation.statementDate))
      .limit(30),
    listFrozenIds('fund_entry'),
    getFreeze('fund_account', account.id),
    db
      .select({entryId: schema.csrFundSubmission.ledgerEntryId})
      .from(schema.csrFundSubmission)
      .where(and(eq(schema.csrFundSubmission.accountId, account.id), isNotNull(schema.csrFundSubmission.ledgerEntryId))),
  ]);
  const submittedIds = new Set(submissionEntries.map((s) => s.entryId));
  const entries = ledger.map((e) => ({
    ...e,
    isFrozen: frozenEntryIds.has(e.id),
    /** Came from a company submission: it can be sent back for review, but not edited here. */
    isFromSubmission: submittedIds.has(e.id),
  }));

  const credits = entries.filter((e) => e.direction === 'CREDIT').reduce((s, e) => s + n(e.amount), 0);
  const debits = entries.filter((e) => e.direction === 'DEBIT').reduce((s, e) => s + n(e.amount), 0);
  const releasedBy = new Map<string, number>();
  for (const r of releases) releasedBy.set(r.allocationId, (releasedBy.get(r.allocationId) ?? 0) + n(r.amount));

  const totalAllocated = allocations.filter((a) => a.status === 'ACTIVE').reduce((s, a) => s + n(a.amount), 0);
  const directReleases = entries.filter((e) => e.entryType === DIRECT_RELEASE).reduce((s, e) => s + n(e.amount), 0);
  const totalReleased = releases.reduce((s, r) => s + n(r.amount), 0) + directReleases;
  const reserved = allocations
    .filter((a) => a.status === 'ACTIVE')
    .reduce((s, a) => s + Math.max(0, n(a.amount) - (releasedBy.get(a.id) ?? 0)), 0);
  const opening = n(account.openingBalance);
  const taxDeducted = entries.filter((e) => e.entryType === TAX_DEDUCTION).reduce((s, e) => s + n(e.amount), 0);
  const cumulativeReceived = opening + credits - taxDeducted;
  const bankBalance = opening + credits - debits;

  const sources = entries
    .filter((e) => e.direction === 'CREDIT' && !e.reversalOfId)
    .map((e) => {
      const used = allocations
        .filter((a) => a.sourceEntryId === e.id && a.status === 'ACTIVE')
        .reduce((s, a) => s + n(a.amount), 0);
      const remaining = Math.max(0, n(e.amount) - used);
      return {
        id: e.id,
        remaining,
        label: `${e.sourceName ?? e.entryType} · ₹${remaining.toLocaleString('en-IN')} available`,
      };
    })
    .filter((s) => s.remaining > 0);

  return {
    accounts,
    account,
    accountFreeze,
    position: {
      openingBalance: opening,
      credits,
      debits,
      cumulativeReceived,
      bankBalance,
      totalAllocated,
      totalReleased,
      reserved,
      availableForAllocation: bankBalance - reserved,
      taxDeducted,
      interestCredits: entries.filter((e) => e.entryType === 'INTEREST_CREDIT').reduce((s, e) => s + n(e.amount), 0),
      companyReceipts: entries.filter((e) => e.entryType === 'COMPANY_RECEIPT').reduce((s, e) => s + n(e.amount), 0),
      legacyReceipts: entries.filter((e) => e.entryType === 'LEGACY_RECEIPT').reduce((s, e) => s + n(e.amount), 0),
    },
    entries,
    allocations: allocations.map((a) => ({
      ...a,
      released: releasedBy.get(a.id) ?? 0,
      remaining: Math.max(0, n(a.amount) - (releasedBy.get(a.id) ?? 0)),
    })),
    releases,
    reconciliations,
    sources,
    projects,
    corporates,
    partnerSubmissions,
    pendingPartnerSubmissionsCount,
  };
}

export type FundDashboard = Awaited<ReturnType<typeof getFundDashboard>>;
