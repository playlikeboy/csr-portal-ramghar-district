import 'server-only';
import {and, desc, eq, inArray, isNull, ne, sql} from 'drizzle-orm';
import {audit} from '../audit';
import type {Actor} from '../authz';
import {UserFacingError} from '../action';
import {getDb, schema, withTransaction} from '../db';
import type {ProjectStatus, Sector} from '../db/schema';
import {can, ForbiddenError} from '../rbac';
import {getFundDashboard} from './funds';

const n = (v: unknown) => Number(v ?? 0);

export type MasterRegisterBucket = 'SANCTIONED_NOT_STARTED' | 'IN_PROGRESS' | 'DELAYED' | 'COMPLETED';

const PRE_SANCTION_STATUSES: ProjectStatus[] = ['SUBMITTED', 'UNDER_REVIEW', 'CHANGES_REQUESTED', 'RECOMMENDED'];
const POST_SANCTION_STATUSES: ProjectStatus[] = [
  'APPROVED_FOR_LISTING',
  'PUBLISHED',
  'INTEREST_RECEIVED',
  'PARTNERSHIP_IN_PROGRESS',
  'PARTNERSHIP_FORMALIZED',
  'IMPLEMENTATION',
  'DELAYED',
  'COMPLETED',
  'CLOSED',
];

export function bucketForStatus(status: ProjectStatus): MasterRegisterBucket | null {
  switch (status) {
    case 'APPROVED_FOR_LISTING':
    case 'PUBLISHED':
    case 'INTEREST_RECEIVED':
    case 'PARTNERSHIP_IN_PROGRESS':
    case 'PARTNERSHIP_FORMALIZED':
      return 'SANCTIONED_NOT_STARTED';
    case 'IMPLEMENTATION':
      return 'IN_PROGRESS';
    case 'DELAYED':
      return 'DELAYED';
    case 'COMPLETED':
    case 'CLOSED':
      return 'COMPLETED';
    default:
      return null;
  }
}

export function preSanctionStageLabel(status: ProjectStatus): string {
  switch (status) {
    case 'SUBMITTED':
      return 'Department review';
    case 'UNDER_REVIEW':
      return 'CSR Cell verification';
    case 'CHANGES_REQUESTED':
      return 'Returned to department';
    case 'RECOMMENDED':
      return 'Nodal recommended · Pending DC sanction';
    default:
      return status;
  }
}

export async function getDcExecutiveData(requestedAccountId?: string) {
  const db = getDb();
  const p = schema.project;

  const [
    fundDashboard,
    projectRows,
    milestoneRows,
    financialRows,
    evidenceDocs,
    ucDocsCount,
    corporateOrgs,
    agencyOrgs,
    blocks,
    departments,
    directReceiptsByOrg,
    partnershipParties,
  ] = await Promise.all([
    getFundDashboard(requestedAccountId),
    db
      .select({
        id: p.id,
        referenceNumber: p.referenceNumber,
        slug: p.slug,
        title: p.title,
        sector: p.sector,
        status: p.status,
        financialYear: p.financialYear,
        isHistorical: p.isHistorical,
        estimatedBudget: p.estimatedBudget,
        approvedBudget: p.approvedBudget,
        approvalReference: p.approvalReference,
        sanctionLetterDate: p.sanctionLetterDate,
        approvedAt: p.approvedAt,
        targetBeneficiaries: p.targetBeneficiaries,
        blockId: p.blockId,
        blockName: schema.administrativeUnit.name,
        departmentId: p.departmentId,
        departmentName: schema.department.shortName,
        departmentFullName: schema.department.name,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
      })
      .from(p)
      .innerJoin(schema.administrativeUnit, eq(schema.administrativeUnit.id, p.blockId))
      .innerJoin(schema.department, eq(schema.department.id, p.departmentId))
      .where(and(isNull(p.deletedAt), ne(p.status, 'ARCHIVED')))
      .orderBy(desc(p.updatedAt)),
    db
      .select({
        projectId: schema.milestone.projectId,
        title: schema.milestone.title,
        status: schema.milestone.status,
        progressPercent: schema.milestone.progressPercent,
        dueDate: schema.milestone.dueDate,
      })
      .from(schema.milestone),
    db
      .select({
        projectId: schema.financialReport.projectId,
        organizationId: schema.financialReport.organizationId,
        csrCommitment: schema.financialReport.csrCommitment,
        fundsReleased: schema.financialReport.fundsReleased,
        expenditureReported: schema.financialReport.expenditureReported,
        expenditureVerified: schema.financialReport.expenditureVerified,
        status: schema.financialReport.status,
      })
      .from(schema.financialReport)
      .where(ne(schema.financialReport.status, 'RETURNED'))
      .orderBy(desc(schema.financialReport.periodEnd), desc(schema.financialReport.createdAt)),
    db
      .select({
        id: schema.document.id,
        projectId: schema.document.projectId,
        documentType: schema.document.documentType,
        title: schema.document.title,
        fileName: schema.document.fileName,
        createdAt: schema.document.createdAt,
      })
      .from(schema.document)
      .where(
        and(
          isNull(schema.document.deletedAt),
          inArray(schema.document.documentType, ['PHOTOGRAPH', 'PROGRESS_EVIDENCE', 'APPROVAL_ORDER', 'FINANCIAL_STATEMENT']),
        ),
      )
      .orderBy(desc(schema.document.createdAt)),
    db
      .select({
        projectId: schema.financialReport.projectId,
      })
      .from(schema.financialReport)
      .where(inArray(schema.financialReport.status, ['SUBMITTED', 'RETURNED'])),
    db
      .select()
      .from(schema.organization)
      .where(and(eq(schema.organization.kind, 'CORPORATE'), isNull(schema.organization.deletedAt)))
      .orderBy(schema.organization.legalName),
    db
      .select({
        id: schema.organization.id,
        legalName: schema.organization.legalName,
      })
      .from(schema.organization)
      .where(and(eq(schema.organization.kind, 'IMPLEMENTING_AGENCY'), isNull(schema.organization.deletedAt)))
      .orderBy(schema.organization.legalName),
    db
      .select({
        id: schema.administrativeUnit.id,
        name: schema.administrativeUnit.name,
      })
      .from(schema.administrativeUnit)
      .where(eq(schema.administrativeUnit.unitType, 'BLOCK'))
      .orderBy(schema.administrativeUnit.name),
    db
      .select({
        id: schema.department.id,
        name: schema.department.name,
        shortName: schema.department.shortName,
      })
      .from(schema.department)
      .where(eq(schema.department.active, true))
      .orderBy(schema.department.name),
    db
      .select({
        organizationId: schema.csrFundEntry.organizationId,
        total: sql<string>`coalesce(sum(${schema.csrFundEntry.amount}),0)`,
      })
      .from(schema.csrFundEntry)
      .where(and(eq(schema.csrFundEntry.direction, 'CREDIT'), isNull(schema.csrFundEntry.reversalOfId)))
      .groupBy(schema.csrFundEntry.organizationId),
    db
      .select({
        projectId: schema.partnership.projectId,
        organizationId: schema.partnershipParty.organizationId,
        orgName: sql<string>`coalesce(${schema.organization.displayName}, ${schema.organization.legalName})`,
      })
      .from(schema.partnershipParty)
      .innerJoin(schema.partnership, eq(schema.partnership.id, schema.partnershipParty.partnershipId))
      .innerJoin(schema.organization, eq(schema.organization.id, schema.partnershipParty.organizationId))
      .where(and(eq(schema.partnershipParty.partyRole, 'CSR_FUNDER'), inArray(schema.partnership.status, ['ACTIVE', 'COMPLETED']))),
  ]);

  // Index milestones, financial summaries & evidence docs by project
  const milestoneMap = new Map<string, typeof milestoneRows>();
  for (const m of milestoneRows) {
    const arr = milestoneMap.get(m.projectId) ?? [];
    arr.push(m);
    milestoneMap.set(m.projectId, arr);
  }

  const finByProject = new Map<
    string,
    {commitment: number; released: number; reported: number; verified: number}
  >();
  const finByOrg = new Map<string, {commitment: number; released: number; reported: number; verified: number}>();
  // Reports are cumulative to their period end, so only the latest one per project (and per
  // project + organization) counts. Rows arrive newest first.
  const latestFinByProject = new Map<string, (typeof financialRows)[number]>();
  const latestFinByProjectOrg = new Map<string, (typeof financialRows)[number]>();
  for (const f of financialRows) {
    if (!latestFinByProject.has(f.projectId)) latestFinByProject.set(f.projectId, f);
    const key = `${f.projectId}:${f.organizationId ?? ''}`;
    if (f.organizationId && !latestFinByProjectOrg.has(key)) latestFinByProjectOrg.set(key, f);
  }
  const verifiedOf = (f: (typeof financialRows)[number]) => (f.status === 'VERIFIED' ? n(f.expenditureVerified) : 0);
  const latestFinancials = [...latestFinByProject.values()];

  for (const f of latestFinancials) {
    finByProject.set(f.projectId, {
      commitment: n(f.csrCommitment),
      released: n(f.fundsReleased),
      reported: n(f.expenditureReported),
      verified: verifiedOf(f),
    });
  }
  for (const f of latestFinByProjectOrg.values()) {
    const o = finByOrg.get(f.organizationId!) ?? {commitment: 0, released: 0, reported: 0, verified: 0};
    o.commitment += n(f.csrCommitment);
    o.released += n(f.fundsReleased);
    o.reported += n(f.expenditureReported);
    o.verified += verifiedOf(f);
    finByOrg.set(f.organizationId!, o);
  }

  const evidenceMap = new Map<string, {id: string; title: string; documentType: string}[]>();
  for (const doc of evidenceDocs) {
    if (!doc.projectId) continue;
    const arr = evidenceMap.get(doc.projectId) ?? [];
    arr.push({id: doc.id, title: doc.title || doc.fileName, documentType: doc.documentType});
    evidenceMap.set(doc.projectId, arr);
  }

  const directDepositMap = new Map<string, number>();
  for (const row of directReceiptsByOrg) {
    if (row.organizationId) directDepositMap.set(row.organizationId, n(row.total));
  }

  const orgNameMap = new Map<string, string>();
  for (const c of corporateOrgs) orgNameMap.set(c.id, c.displayName ?? c.legalName);

  const projectCorpMap = new Map<string, Array<{id: string; name: string}>>();
  const addProjCorp = (projectId: string, orgId: string | null | undefined, orgName?: string | null) => {
    if (!orgId) return;
    const name = orgName ?? orgNameMap.get(orgId);
    if (!name) return;
    const list = projectCorpMap.get(projectId) ?? [];
    if (!list.some((x) => x.id === orgId)) list.push({id: orgId, name});
    projectCorpMap.set(projectId, list);
  };
  for (const f of financialRows) addProjCorp(f.projectId, f.organizationId);
  for (const pp of partnershipParties) addProjCorp(pp.projectId, pp.organizationId, pp.orgName);

  const projectCountByOrg = new Map<string, number>();
  for (const list of projectCorpMap.values()) {
    for (const c of list) projectCountByOrg.set(c.id, (projectCountByOrg.get(c.id) ?? 0) + 1);
  }

  const nowMs = Date.now();
  const preSanctionPipeline = projectRows
    .filter((r) => PRE_SANCTION_STATUSES.includes(r.status))
    .map((r) => ({
      id: r.id,
      referenceNumber: r.referenceNumber,
      title: r.title,
      sector: r.sector,
      status: r.status,
      financialYear: r.financialYear,
      stageLabel: preSanctionStageLabel(r.status),
      blockName: r.blockName,
      departmentName: r.departmentName ?? r.departmentFullName,
      estimatedBudget: n(r.estimatedBudget),
      targetBeneficiaries: r.targetBeneficiaries ?? 0,
      daysPending: Math.max(0, Math.floor((nowMs - new Date(r.updatedAt).getTime()) / 86_400_000)),
    }));

  const postSanctionSchemes = projectRows
    .filter((r) => POST_SANCTION_STATUSES.includes(r.status))
    .map((r) => {
      const ms = milestoneMap.get(r.id) ?? [];
      const physicalPercent = ms.length
        ? Math.round(ms.reduce((s, item) => s + item.progressPercent, 0) / ms.length)
        : r.status === 'COMPLETED' || r.status === 'CLOSED'
          ? 100
          : 0;
      const fin = finByProject.get(r.id) ?? {commitment: 0, released: 0, reported: 0, verified: 0};
      const docs = evidenceMap.get(r.id) ?? [];
      const latestSiteDoc =
        docs.find((d) => d.documentType === 'PHOTOGRAPH' || d.documentType === 'PROGRESS_EVIDENCE') ?? docs[0] ?? null;
      const sanctionDoc = docs.find((d) => d.documentType === 'APPROVAL_ORDER') ?? null;
      const corps = projectCorpMap.get(r.id) ?? [];

      return {
        id: r.id,
        referenceNumber: r.referenceNumber,
        slug: r.slug,
        title: r.title,
        sector: r.sector,
        status: r.status,
        bucket: bucketForStatus(r.status)!,
        financialYear: r.financialYear,
        isHistorical: r.isHistorical,
        blockName: r.blockName,
        departmentName: r.departmentName ?? r.departmentFullName,
        targetBeneficiaries: r.targetBeneficiaries ?? 0,
        corporateIds: corps.map((c) => c.id),
        corporateNames: corps.map((c) => c.name),
        approvalReference: r.approvalReference,
        sanctionLetterDate: r.sanctionLetterDate,
        approvedBudget: n(r.approvedBudget ?? r.estimatedBudget),
        csrCommitment: fin.commitment,
        fundsReleased: fin.released,
        expenditureReported: fin.reported,
        expenditureVerified: fin.verified,
        physicalPercent,
        milestoneCount: ms.length,
        completedMilestones: ms.filter((m) => m.status === 'COMPLETED').length,
        latestMilestone: ms[0] ?? null,
        latestSiteDoc,
        sanctionDoc,
      };
    });

  const masterRegister = projectRows
    .filter((r) => bucketForStatus(r.status) !== null)
    .map((r) => {
      const fin = finByProject.get(r.id) ?? {commitment: 0, released: 0, reported: 0, verified: 0};
      const ms = milestoneMap.get(r.id) ?? [];
      const corps = projectCorpMap.get(r.id) ?? [];
      const physicalPercent = ms.length
        ? Math.round(ms.reduce((s, item) => s + item.progressPercent, 0) / ms.length)
        : r.status === 'COMPLETED' || r.status === 'CLOSED'
          ? 100
          : 0;
      return {
        id: r.id,
        referenceNumber: r.referenceNumber,
        title: r.title,
        sector: r.sector,
        status: r.status,
        bucket: bucketForStatus(r.status)!,
        blockName: r.blockName,
        departmentName: r.departmentName ?? r.departmentFullName,
        financialYear: r.financialYear,
        isHistorical: r.isHistorical,
        targetBeneficiaries: r.targetBeneficiaries ?? 0,
        corporateIds: corps.map((c) => c.id),
        corporateNames: corps.map((c) => c.name),
        approvalReference: r.approvalReference,
        sanctionLetterDate: r.sanctionLetterDate,
        sanctionedAmount: n(r.approvedBudget ?? r.estimatedBudget),
        csrCommitment: fin.commitment,
        fundsReleased: fin.released,
        expenditureReported: fin.reported,
        expenditureVerified: fin.verified,
        physicalPercent,
      };
    });

  const bucketCounts = {
    sanctionedNotStarted: masterRegister.filter((r) => r.bucket === 'SANCTIONED_NOT_STARTED').length,
    inProgress: masterRegister.filter((r) => r.bucket === 'IN_PROGRESS').length,
    delayed: masterRegister.filter((r) => r.bucket === 'DELAYED').length,
    completed: masterRegister.filter((r) => r.bucket === 'COMPLETED').length,
    pendingSanctions: preSanctionPipeline.filter((r) => r.status === 'RECOMMENDED').length,
    pendingPreSanctionTotal: preSanctionPipeline.length,
    pendingUcProjects: new Set(ucDocsCount.map((u) => u.projectId)).size,
    unfundedApproved: postSanctionSchemes.filter((s) => s.bucket === 'SANCTIONED_NOT_STARTED' && s.csrCommitment === 0).length,
  };

  // Portfolio commitments tracked separately from District CSR Bank Ledger receipts
  const portfolioSummary = {
    totalApprovedSanctions: postSanctionSchemes.reduce((s, r) => s + r.approvedBudget, 0),
    totalCorporateCommitments: latestFinancials.reduce((s, f) => s + n(f.csrCommitment), 0),
    totalFundsReleasedToProjects: latestFinancials.reduce((s, f) => s + n(f.fundsReleased), 0),
    totalExpenditureReported: latestFinancials.reduce((s, f) => s + n(f.expenditureReported), 0),
    totalExpenditureVerified: latestFinancials.reduce((s, f) => s + verifiedOf(f), 0),
  };

  // Block-level health snapshot
  const blockHealthMap = new Map<string, {block: string; total: number; inProgress: number; delayed: number; completed: number; approvedBudget: number}>();
  for (const row of postSanctionSchemes) {
    const cur = blockHealthMap.get(row.blockName) ?? {
      block: row.blockName,
      total: 0,
      inProgress: 0,
      delayed: 0,
      completed: 0,
      approvedBudget: 0,
    };
    cur.total += 1;
    if (row.bucket === 'IN_PROGRESS') cur.inProgress += 1;
    if (row.bucket === 'DELAYED') cur.delayed += 1;
    if (row.bucket === 'COMPLETED') cur.completed += 1;
    cur.approvedBudget += row.approvedBudget;
    blockHealthMap.set(row.blockName, cur);
  }

  // Industry Overview: statutory CSR obligation calculated on applicable net-profit basis (2% of avg net profit), NOT turnover alone
  const industryOverview = corporateOrgs.map((org) => {
    const fin = finByOrg.get(org.id) ?? {commitment: 0, released: 0, reported: 0, verified: 0};
    const directDeposits = directDepositMap.get(org.id) ?? 0;
    const netProfit = org.averageNetProfit !== null ? n(org.averageNetProfit) : null;
    const computedObligation =
      org.statutoryCsrObligation !== null
        ? n(org.statutoryCsrObligation)
        : netProfit !== null
          ? Math.round(netProfit * 0.02)
          : null;
    return {
      id: org.id,
      legalName: org.legalName,
      displayName: org.displayName ?? org.legalName,
      organizationType: org.organizationType,
      cin: org.cin,
      verificationStatus: org.verificationStatus,
      annualTurnover: org.annualTurnover !== null ? n(org.annualTurnover) : null,
      averageNetProfit: netProfit,
      statutoryCsrObligation: computedObligation,
      financialDataYear: org.financialDataYear,
      financialDataVerified: org.financialDataVerified,
      districtCommitments: fin.commitment + directDeposits,
      directDeposits,
      commitment: fin.commitment,
      released: fin.released,
      reported: fin.reported,
      verified: fin.verified,
      remainingFunds: Math.max(0, fin.commitment + directDeposits - fin.verified),
      projectCount: projectCountByOrg.get(org.id) ?? 0,
      actualExpenditure: fin.verified > 0 ? fin.verified : fin.reported,
      isDemo: org.isDemo,
    };
  });

  const historicalProjects = projectRows.filter((r) => r.isHistorical);

  return {
    fundDashboard,
    portfolioSummary,
    bucketCounts,
    preSanctionPipeline,
    postSanctionSchemes,
    masterRegister,
    blockHealth: Array.from(blockHealthMap.values()).sort((a, b) => b.approvedBudget - a.approvedBudget),
    industryOverview,
    historicalProjects,
    masterOptions: {
      blocks,
      departments,
      corporates: corporateOrgs.map((c) => ({id: c.id, name: c.legalName})),
      agencies: agencyOrgs.map((a) => ({id: a.id, name: a.legalName})),
    },
  };
}

export type DcExecutiveData = Awaited<ReturnType<typeof getDcExecutiveData>>;

export async function recordIndustryFinancials(
  actor: Actor,
  input: {
    organizationId: string;
    financialDataYear: string;
    annualTurnover: number | null;
    averageNetProfit: number | null;
    statutoryCsrObligation: number | null;
    verified: boolean;
  },
) {
  if (!can(actor.role, 'org.verify') && !can(actor.role, 'fund.manage')) throw new ForbiddenError();
  const db = getDb();
  const [org] = await db.select().from(schema.organization).where(eq(schema.organization.id, input.organizationId));
  if (!org || org.kind !== 'CORPORATE') throw new UserFacingError('Corporate organization not found.');

  // Statutory 2% CSR liability under Section 135 uses net profit basis, not turnover alone.
  const calculatedObligation =
    input.statutoryCsrObligation !== null
      ? input.statutoryCsrObligation
      : input.averageNetProfit !== null
        ? Math.round(input.averageNetProfit * 0.02)
        : null;

  await db
    .update(schema.organization)
    .set({
      annualTurnover: input.annualTurnover !== null ? String(input.annualTurnover) : null,
      averageNetProfit: input.averageNetProfit !== null ? String(input.averageNetProfit) : null,
      statutoryCsrObligation: calculatedObligation !== null ? String(calculatedObligation) : null,
      financialDataYear: input.financialDataYear.trim(),
      financialDataVerified: input.verified,
      updatedAt: new Date(),
    })
    .where(eq(schema.organization.id, org.id));

  await audit(actor, {
    action: 'industry.financials.update',
    targetType: 'organization',
    targetId: org.id,
    summary: `Updated financial & Sec 135 CSR liability (net-profit basis) for ${org.legalName} (${input.financialDataYear}).`,
    after: {
      annualTurnover: input.annualTurnover,
      averageNetProfit: input.averageNetProfit,
      statutoryCsrObligation: calculatedObligation,
      verified: input.verified,
    },
  });
}

export async function createHistoricalProject(
  actor: Actor,
  input: {
    title: string;
    financialYear: string;
    sector: Sector;
    departmentId: string;
    blockId: string;
    panchayat?: string | null;
    village?: string | null;
    needStatement: string;
    sanctionLetterNo: string;
    sanctionLetterDate: string;
    sanctionedAmount: number;
    releasedAmount: number;
    expenditureVerified: number;
    progressBucket: MasterRegisterBucket;
    physicalPercent: number;
    corporateId?: string | null;
    agencyId?: string | null;
    documentId?: string | null;
    coverImageUrl?: string | null;
  },
) {
  if (!can(actor.role, 'legacy.manage')) throw new ForbiddenError();

  const statusMap: Record<MasterRegisterBucket, ProjectStatus> = {
    SANCTIONED_NOT_STARTED: 'PARTNERSHIP_FORMALIZED',
    IN_PROGRESS: 'IMPLEMENTATION',
    DELAYED: 'DELAYED',
    COMPLETED: 'COMPLETED',
  };

  const targetStatus = statusMap[input.progressBucket];
  const slugBase = input.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64);
  const randSuffix = Math.random().toString(36).slice(2, 6);
  const refNo = `RGH-CSR-LEG-${input.financialYear.replace(/[^0-9]/g, '').slice(0, 6) || 'HIST'}-${randSuffix.toUpperCase()}`;

  return withTransaction(async (tx) => {
    const [proj] = await tx
      .insert(schema.project)
      .values({
        referenceNumber: refNo,
        slug: `${slugBase || 'legacy-csr-work'}-${randSuffix}`,
        title: input.title.trim(),
        sector: input.sector,
        departmentId: input.departmentId,
        blockId: input.blockId,
        panchayat: input.panchayat?.trim() || null,
        village: input.village?.trim() || null,
        needStatement: input.needStatement.trim(),
        estimatedBudget: String(input.sanctionedAmount),
        approvedBudget: String(input.sanctionedAmount),
        financialYear: input.financialYear.trim(),
        isHistorical: true,
        sanctionLetterDate: input.sanctionLetterDate,
        approvalReference: input.sanctionLetterNo.trim(),
        approvedAt: new Date(`${input.sanctionLetterDate}T00:00:00Z`),
        approvedBy: actor.id,
        publishedAt: new Date(`${input.sanctionLetterDate}T00:00:00Z`),
        status: targetStatus,
        readinessStatus: 'SITE_READY',
        coverImageUrl: input.coverImageUrl?.trim() || null,
        createdBy: actor.id,
        isDemo: false,
      })
      .returning();

    await tx.insert(schema.projectStatusHistory).values({
      projectId: proj.id,
      fromStatus: null,
      toStatus: targetStatus,
      actorUserId: actor.id,
      actorRole: actor.role,
      reason: `Historical CSR work (${input.financialYear}) onboarded with sanction reference ${input.sanctionLetterNo}.`,
      reference: input.sanctionLetterNo.trim(),
    });

    await tx.insert(schema.milestone).values({
      projectId: proj.id,
      title: 'Overall work execution (Historical onboarding)',
      deliverable: input.needStatement.trim().slice(0, 200),
      ownerOrganizationId: input.agencyId || null,
      dueDate: input.sanctionLetterDate,
      status:
        input.progressBucket === 'COMPLETED'
          ? 'COMPLETED'
          : input.progressBucket === 'DELAYED'
            ? 'DELAYED'
            : input.progressBucket === 'IN_PROGRESS'
              ? 'IN_PROGRESS'
              : 'NOT_STARTED',
      progressPercent: input.progressBucket === 'COMPLETED' ? 100 : Math.min(100, Math.max(0, input.physicalPercent)),
      completedAt: input.progressBucket === 'COMPLETED' ? new Date() : null,
      sortOrder: 1,
    });

    await tx.insert(schema.financialReport).values({
      projectId: proj.id,
      organizationId: input.corporateId || input.agencyId || null,
      periodStart: input.sanctionLetterDate,
      periodEnd: input.sanctionLetterDate,
      csrCommitment: String(input.sanctionedAmount),
      fundsReleased: String(input.releasedAmount),
      expenditureReported: String(input.expenditureVerified),
      expenditureVerified: String(input.expenditureVerified),
      sourceDocumentId: input.documentId || null,
      status: 'VERIFIED',
      submittedBy: actor.id,
      reviewedBy: actor.id,
      reviewedAt: new Date(),
      reviewComment: `Historical expenditure recorded for ${input.financialYear}.`,
      isDemo: false,
    });

    if (input.documentId) {
      const attached = await tx
        .update(schema.document)
        .set({projectId: proj.id})
        .where(
          and(
            eq(schema.document.id, input.documentId),
            isNull(schema.document.projectId),
            isNull(schema.document.organizationId),
            isNull(schema.document.deletedAt),
            eq(schema.document.uploadedBy, actor.id),
          ),
        )
        .returning({id: schema.document.id});
      if (attached.length === 0) throw new UserFacingError('The sanction document was not found or is already attached to another record.');
    }

    await audit(
      actor,
      {
        action: 'legacy.project.create',
        targetType: 'project',
        targetId: proj.id,
        summary: `Onboarded historical CSR project ${proj.referenceNumber} (${input.financialYear}) for ₹${input.sanctionedAmount.toLocaleString('en-IN')}.`,
        after: {
          referenceNumber: proj.referenceNumber,
          financialYear: input.financialYear,
          sanctionLetterNo: input.sanctionLetterNo,
          sanctionedAmount: input.sanctionedAmount,
        },
      },
      tx,
    );

    return proj;
  });
}
