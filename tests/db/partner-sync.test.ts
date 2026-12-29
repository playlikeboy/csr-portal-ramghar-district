import {eq, inArray, like} from 'drizzle-orm';
import {afterAll, beforeAll, describe, expect, it, vi} from 'vitest';
import type {Actor} from '@/server/authz';
import {getDb, schema} from '@/server/db';
import type {DirectProject} from '@/server/direct-project-input';
import {getDcExecutiveData} from '@/server/services/dc-dashboard';
import {deptDashboard} from '@/server/services/department';
import {createDirectProject, getDirectProject, updateDirectProject} from '@/server/services/direct-projects';
import {uploadDocument} from '@/server/services/documents';
import {createFundAccount, recordFundCredit} from '@/server/services/funds';
import {getOrganizationDetail, listOrganizationsWithStats} from '@/server/services/org-admin';
import {createMilestone} from '@/server/services/milestones';
import {isOrganizationProject} from '@/server/services/organization-projects';
import {getPartnerProject, partnerMonitoring} from '@/server/services/partner';
import {getPartnerFundWorkspace} from '@/server/services/partner-funds';
import {createPartnership, updatePartnershipStatus} from '@/server/services/partnerships';
import {deleteProject} from '@/server/services/project-admin';
import {submitFinancialReport} from '@/server/services/reporting';
import {actorFor, directProject} from './fixtures';

// Outside a Next.js request there is no cache to read through.
vi.mock('next/cache', () => ({unstable_cache: <T>(read: T) => read, revalidateTag: vi.fn(), updateTag: vi.fn(), revalidatePath: vi.fn()}));

const TAG = `PS-${Date.now()}`;
const NONE = '00000000-0000-0000-0000-000000000000';
const projects: string[] = [NONE];

let nodal: Actor;
let company: Actor;
let otherCompany: Actor;
let agency: Actor;
let department: Actor;
let blockId: string;
let accountId: string;

const form = (title: string, patch: Partial<DirectProject> = {}): DirectProject =>
  directProject({title: `${TAG} ${title}`, departmentId: department.departmentId!, blockId, corporateId: company.organizationId!, agencyId: agency.organizationId!, ...patch});

async function add(title: string, patch: Partial<DirectProject> = {}): Promise<string> {
  const {id} = await createDirectProject(nodal, form(title, patch));
  projects.push(id);
  return id;
}

const projectOf = async (actor: Actor, id: string) => (await partnerMonitoring(actor)).projects.find((p) => p.id === id);

beforeAll(async () => {
  [nodal, company, agency, department] = await Promise.all([
    actorFor('DISTRICT_CSR_NODAL_OFFICER'),
    actorFor('CORPORATE_USER', 'csr@damodar.demo'),
    actorFor('IMPLEMENTING_AGENCY_USER'),
    actorFor('DEPARTMENT_SUBMITTER'),
  ]);
  const companies = await getDb().select().from(schema.user).where(eq(schema.user.role, 'CORPORATE_USER'));
  const other = companies.find((u) => u.organizationId && u.organizationId !== company.organizationId && u.isActive)!;
  otherCompany = await actorFor('CORPORATE_USER', other.email);
  const [block] = await getDb().select().from(schema.administrativeUnit).where(eq(schema.administrativeUnit.unitType, 'BLOCK')).limit(1);
  blockId = block.id;
  const account = await createFundAccount(nodal, {accountName: `${TAG} account`, bankName: 'Test Bank', openingBalance: 2_000_000, openingBalanceDate: '2024-04-01'});
  accountId = account.id;
});

afterAll(async () => {
  const db = getDb();
  const agreements = await db.select({id: schema.partnership.id}).from(schema.partnership).where(inArray(schema.partnership.projectId, projects));
  if (agreements.length) await db.delete(schema.partnership).where(inArray(schema.partnership.id, agreements.map((a) => a.id)));
  await db.delete(schema.csrFundEntry).where(eq(schema.csrFundEntry.accountId, accountId));
  await db.delete(schema.csrFundEntry).where(inArray(schema.csrFundEntry.projectId, projects));
  await db.delete(schema.csrFundAccount).where(eq(schema.csrFundAccount.id, accountId));
  for (const table of [schema.financialReport, schema.milestone, schema.projectReview, schema.projectStatusHistory, schema.document]) await db.delete(table).where(inArray(table.projectId, projects));
  await db.delete(schema.project).where(inArray(schema.project.id, projects));
  for (const id of projects) await db.delete(schema.systemSetting).where(like(schema.systemSetting.key, `frozen.%.${id}`));
});

describe('a project the officer adds', () => {
  it('shows the same money to the company, the agency, the DC and the officer', async () => {
    const id = await add('shared');
    const [dc, forCompany, forAgency, companyRecord, agencyRecord] = await Promise.all([
      getDcExecutiveData(),
      projectOf(company, id),
      projectOf(agency, id),
      getOrganizationDetail(company.organizationId!),
      getOrganizationDetail(agency.organizationId!),
    ]);
    const money = {sanctioned: 500_000, released: 200_000, yetToRelease: 300_000};
    expect(dc.masterRegister.find((r) => r.id === id)).toMatchObject({sanctionedAmount: money.sanctioned, fundsReleased: money.released});
    expect(forCompany?.money).toEqual(money);
    expect(forAgency?.money).toEqual(money);
    expect(companyRecord!.projects.find((p) => p.id === id)?.money).toEqual(money);
    expect(agencyRecord!.projects.find((p) => p.id === id)?.money).toEqual(money);
    expect(await getPartnerProject(company, id)).toMatchObject({isPartner: true, money});
  });

  it('follows every correction, and a change of company', async () => {
    const id = await add('corrected');
    const save = async (patch: Partial<DirectProject>) => updateDirectProject(nodal, {...form('corrected', patch), id, version: (await getDirectProject(id))!.version});

    await save({sanctionedAmount: 800_000, releasedAmount: 350_000});
    expect((await projectOf(company, id))?.money).toEqual({sanctioned: 800_000, released: 350_000, yetToRelease: 450_000});

    await save({corporateId: otherCompany.organizationId!});
    expect(await projectOf(company, id)).toBeUndefined();
    expect(await projectOf(otherCompany, id)).toBeDefined();
    expect(await projectOf(agency, id)).toBeDefined();
  });

  it('closes to a company or agency named by mistake, also after it filed a report', async () => {
    const id = await add('wrong names');
    const report = {projectId: id, periodStart: '2024-06-01', periodEnd: '2024-09-01', csrCommitment: null, fundsReleased: '1', expenditureReported: '1', otherSchemeFunding: null, otherSchemeName: null};
    await submitFinancialReport(company, report);
    await submitFinancialReport(agency, report);
    await createMilestone(nodal, {projectId: id, title: 'Second', dueDate: '2025-01-01', ownerOrganizationId: agency.organizationId});
    const {version} = (await getDirectProject(id))!;
    await updateDirectProject(nodal, {...form('wrong names', {corporateId: otherCompany.organizationId!, agencyId: null}), id, version});

    expect(await getDirectProject(id)).toMatchObject({organizationId: otherCompany.organizationId, agencyId: null});
    expect(await isOrganizationProject(otherCompany.organizationId!, id)).toBe(true);
    expect(await isOrganizationProject(company.organizationId!, id)).toBe(false);
    expect(await isOrganizationProject(agency.organizationId!, id)).toBe(false);
  });

  it('is counted in the company list and leaves it when it is deleted', async () => {
    const countOf = async () => (await listOrganizationsWithStats('CORPORATE')).find((o) => o.id === company.organizationId)!.projectCount;
    const before = await countOf();
    const id = await add('counted');
    expect(await countOf()).toBe(before + 1);
    await deleteProject(nodal, id, 'x');
    expect(await countOf()).toBe(before);
    expect(await projectOf(company, id)).toBeUndefined();
  });

  it('adds to the money of its department', async () => {
    const before = (await deptDashboard(department)).money;
    await add('department', {targetBeneficiaries: 40});
    expect((await deptDashboard(department)).money).toEqual({
      sanctioned: before.sanctioned + 500_000,
      released: before.released + 200_000,
      yetToRelease: before.yetToRelease + 300_000,
      projects: before.projects + 1,
      beneficiaries: before.beneficiaries + 40,
    });
  });
});

describe('who may open it', () => {
  it('keeps other companies out of its internal papers', async () => {
    const id = await add('private');
    expect(await projectOf(otherCompany, id)).toBeUndefined();
    expect(await isOrganizationProject(otherCompany.organizationId!, id)).toBe(false);
    expect((await getPartnerProject(otherCompany, id))?.isPartner).not.toBe(true);

    const file = new File([new Uint8Array(Buffer.from('%PDF-1.4\n%%EOF\n'))], 'note.pdf', {type: 'application/pdf'});
    const doc = await uploadDocument(nodal, {projectId: id, documentType: 'OTHER', title: `${TAG} note`, classification: 'INTERNAL', file});
    expect((await getPartnerProject(company, id))!.documents.map((d) => d.id)).toContain(doc.id);
    expect((await getPartnerProject(otherCompany, id))?.documents.map((d) => d.id) ?? []).not.toContain(doc.id);
  });

  it('lets a department name only the agency that is already on it', async () => {
    const id = await add('department milestone', {agencyId: null});
    const milestone = {projectId: id, title: 'x', dueDate: '2025-01-01', ownerOrganizationId: agency.organizationId};
    await expect(createMilestone(department, milestone)).rejects.toThrow(/Only the nodal officer/);
    expect(await isOrganizationProject(agency.organizationId!, id)).toBe(false);
    await createMilestone(nodal, milestone);
    await createMilestone(department, {...milestone, title: 'y'});
    expect(await isOrganizationProject(agency.organizationId!, id)).toBe(true);
  });

  it('closes when the partnership is ended', async () => {
    const id = await add('ended');
    const partnership = await createPartnership(nodal, {
      projectId: id,
      agreementReference: `${TAG}-MOU`,
      effectiveDate: '2024-06-01',
      reportingSchedule: 'QUARTERLY',
      status: 'ACTIVE',
      funderOrganizationIds: [company.organizationId!],
      agencyOrganizationIds: [agency.organizationId!],
      advanceProject: false,
    });
    expect(await isOrganizationProject(company.organizationId!, id)).toBe(true);
    await updatePartnershipStatus(nodal, partnership.id, 'TERMINATED', 'x');
    expect(await isOrganizationProject(company.organizationId!, id)).toBe(false);
    expect(await isOrganizationProject(agency.organizationId!, id)).toBe(false);
  });
});

describe('a deposit the officer records', () => {
  it('counts in the total of that company only', async () => {
    const totalOf = async (actor: Actor) => (await getPartnerFundWorkspace(actor)).kpis.approvedTotal;
    const [mine, theirs] = [await totalOf(company), await totalOf(otherCompany)];
    await recordFundCredit(nodal, {accountId, entryType: 'COMPANY_RECEIPT', amount: 125_000, transactionDate: '2024-07-01', bankReference: `${TAG}-1`, sourceName: 'x', organizationId: company.organizationId!, narration: 'x'});
    expect(await totalOf(company)).toBe(mine + 125_000);
    expect(await totalOf(otherCompany)).toBe(theirs);
    expect((await getOrganizationDetail(company.organizationId!))!.depositsTotal).toBe(mine + 125_000);
  });
});
