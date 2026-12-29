import {and, eq, inArray, like} from 'drizzle-orm';
import {afterAll, beforeAll, describe, expect, it} from 'vitest';
import type {Actor} from '@/server/authz';
import {getDb, schema} from '@/server/db';
import type {OrganizationRecord} from '@/server/organization-input';
import {createUser, deleteUser, updateUserProfile} from '@/server/services/accounts';
import {createDirectProject} from '@/server/services/direct-projects';
import {deleteDocument, editDocument, uploadDocument} from '@/server/services/documents';
import {addMeasuredValue, deleteIndicator, deleteMeasuredValue, editIndicator} from '@/server/services/impact-records';
import {deleteContactMessage, deleteDepartment} from '@/server/services/master-records';
import {createMilestone, listMilestones} from '@/server/services/milestones';
import {createImpactIndicator} from '@/server/services/monitoring-review';
import {deleteOrganization, saveOrganization} from '@/server/services/org-records';
import {addInterest, deleteInterest, deletePartnership, editInterest, editPartnership} from '@/server/services/partner-records';
import {createPartnership, listActiveOrganizations, setInterestStatus, updatePartnershipStatus} from '@/server/services/partnerships';
import {addProgressUpdate, deleteProgressUpdate} from '@/server/services/progress-records';
import {freezeProject, unfreezeProject} from '@/server/services/project-admin';
import {actorFor, directProject} from './fixtures';

const TAG = `OR-${Date.now()}`;
const MAIL = TAG.toLowerCase();
const NOBODY = /do not have permission/;
const NONE = '00000000-0000-0000-0000-000000000000';
const projects: string[] = [NONE];

let nodal: Actor;
let collector: Actor;
let auditor: Actor;
let admin: Actor;
let blockId: string;
let departmentId: string;

async function newProject(title: string): Promise<string> {
  const {id} = await createDirectProject(nodal, directProject({title: `${TAG} ${title}`, departmentId, blockId, sanctionLetterNo: `${TAG}/1`, releasedAmount: 0}));
  projects.push(id);
  await getDb().update(schema.project).set({isHistorical: false}).where(eq(schema.project.id, id));
  return id;
}

const company = (name: string, patch: Partial<OrganizationRecord> = {}): OrganizationRecord => ({
  id: null,
  kind: 'CORPORATE',
  organizationType: 'CORPORATE',
  loadedAt: null,
  isVerified: true,
  legalName: `${TAG} ${name}`,
  displayName: null,
  cin: null,
  crn: null,
  registrationReference: null,
  pan: null,
  registeredAddress: null,
  website: null,
  csrContactName: null,
  csrContactEmail: null,
  csrContactPhone: null,
  sectorsOfInterest: [],
  blockPreferences: [],
  annualCsrProgramme: null,
  experienceSummary: null,
  pastProjects: null,
  yearEstablished: null,
  ...patch,
});

const orgOf = async (id: string) => (await getDb().select().from(schema.organization).where(eq(schema.organization.id, id)))[0];
const eventOf = async (targetId: string, action: string) =>
  (await getDb().select().from(schema.auditEvent).where(and(eq(schema.auditEvent.targetId, targetId), eq(schema.auditEvent.action, action))))[0];

beforeAll(async () => {
  [nodal, collector, auditor, admin] = await Promise.all([actorFor('DISTRICT_CSR_NODAL_OFFICER'), actorFor('COMPETENT_AUTHORITY'), actorFor('AUDITOR_READ_ONLY'), actorFor('SYSTEM_ADMIN')]);
  const [block] = await getDb().select().from(schema.administrativeUnit).where(eq(schema.administrativeUnit.unitType, 'BLOCK')).limit(1);
  const [department] = await getDb().select().from(schema.department).where(eq(schema.department.active, true)).limit(1);
  blockId = block.id;
  departmentId = department.id;
});

afterAll(async () => {
  const db = getDb();
  const agreements = await db.select({id: schema.partnership.id}).from(schema.partnership).where(inArray(schema.partnership.projectId, projects));
  if (agreements.length) await db.delete(schema.partnership).where(inArray(schema.partnership.id, agreements.map((a) => a.id)));
  const interests = await db.select({id: schema.partnerInterest.id}).from(schema.partnerInterest).where(inArray(schema.partnerInterest.projectId, projects));
  if (interests.length) await db.delete(schema.interestActivity).where(inArray(schema.interestActivity.interestId, interests.map((i) => i.id)));
  for (const table of [schema.partnerInterest, schema.progressUpdate, schema.financialReport, schema.impactIndicator, schema.milestone, schema.projectStatusHistory, schema.document]) {
    await db.delete(table).where(inArray(table.projectId, projects));
  }
  await db.delete(schema.project).where(inArray(schema.project.id, projects));
  await db.delete(schema.user).where(like(schema.user.email, `${MAIL}%`));
  const orgs = await db.select({id: schema.organization.id}).from(schema.organization).where(like(schema.organization.legalName, `${TAG}%`));
  if (orgs.length) await db.delete(schema.document).where(inArray(schema.document.organizationId, orgs.map((o) => o.id)));
  await db.delete(schema.organization).where(like(schema.organization.legalName, `${TAG}%`));
  await db.delete(schema.department).where(like(schema.department.name, `${TAG}%`));
  await db.delete(schema.contactMessage).where(like(schema.contactMessage.name, `${TAG}%`));
  for (const id of projects) await db.delete(schema.systemSetting).where(like(schema.systemSetting.key, `frozen.%.${id}`));
});

describe('companies and agencies', () => {
  it('adds, corrects and deletes a company, and hides it from every choice', async () => {
    const {id} = await saveOrganization(nodal, company('Alpha'));
    const added = await orgOf(id);
    expect(added).toMatchObject({kind: 'CORPORATE', verificationStatus: 'VERIFIED', verifiedBy: nodal.id});

    await saveOrganization(nodal, company('Alpha', {id, loadedAt: added.updatedAt.toISOString(), csrContactName: 'Contact'}));
    expect((await orgOf(id)).csrContactName).toBe('Contact');
    expect((await eventOf(id, 'organization.edit')).afterData).toEqual({csrContactName: 'Contact'});
    await expect(saveOrganization(nodal, company('Alpha', {id, loadedAt: '2020-01-01T00:00:00.000Z'}))).rejects.toThrow(/Someone changed this record/);

    await deleteOrganization(nodal, id, 'closed down');
    expect((await orgOf(id)).deletedAt).not.toBeNull();
    expect((await listActiveOrganizations()).map((o) => o.id)).not.toContain(id);
  });

  it('refuses a second company with the same name or CIN', async () => {
    await saveOrganization(nodal, company('Twin', {cin: `${TAG}-CIN`}));
    await expect(saveOrganization(nodal, company('twin'))).rejects.toThrow(/already in the list/);
    await expect(saveOrganization(nodal, company('Other', {cin: `${TAG}-CIN`}))).rejects.toThrow(/already uses this CIN/);
  });

  it('closes the logins of a deleted company', async () => {
    const {id} = await saveOrganization(nodal, company('Logins'));
    const login = await createUser(nodal, {name: 'Test', email: `${MAIL}-org@test.local`, role: 'CORPORATE_USER', organizationId: id, tempPassword: 'Test-pass-12345'});
    await deleteOrganization(nodal, id, 'x');
    const [u] = await getDb().select().from(schema.user).where(eq(schema.user.id, login.id));
    expect(u.isActive).toBe(false);
  });

  it('lets only the nodal officer write', async () => {
    for (const actor of [collector, auditor]) {
      await expect(saveOrganization(actor, company('Nobody'))).rejects.toThrow(NOBODY);
      await expect(deleteOrganization(actor, NONE, 'x')).rejects.toThrow(NOBODY);
    }
  });
});

describe('interests and partnerships', () => {
  const terms = {interestScope: 'FULL', proposedSupport: null, indicativeAmount: '100000', nextAction: null, nextActionDue: null};

  it('records an interest for a company, turns it into a partnership and undoes both in order', async () => {
    const projectId = await newProject('partners');
    const {id: funder} = await saveOrganization(nodal, company('Funder'));
    const {id: agency} = await saveOrganization(nodal, company('Agency', {kind: 'IMPLEMENTING_AGENCY', organizationType: 'NGO'}));
    const {id: interestId} = await addInterest(nodal, {...terms, projectId, organizationId: funder});
    await expect(addInterest(nodal, {...terms, projectId, organizationId: funder})).rejects.toThrow(/already has an open interest/);
    await expect(deleteOrganization(nodal, funder, 'x')).rejects.toThrow(/1 open interest/);

    const [interest] = await getDb().select().from(schema.partnerInterest).where(eq(schema.partnerInterest.id, interestId));
    await editInterest(nodal, interestId, interest.updatedAt.toISOString(), {...terms, indicativeAmount: '250000'});
    expect((await eventOf(interestId, 'interest.edit')).afterData).toMatchObject({indicativeAmount: '250000'});

    const agreement = {agreementReference: `${TAG}/MOU`, effectiveDate: '2025-01-01', endDate: null, responsibilities: null, reportingSchedule: 'QUARTERLY' as const};
    const partnershipId = (await createPartnership(nodal, {...agreement, projectId, interestId, funderOrganizationIds: [funder], agencyOrganizationIds: [], status: 'ACTIVE', advanceProject: false})).id;
    await expect(deleteInterest(nodal, interestId, 'x')).rejects.toThrow(/Delete that partnership first/);

    const [stored] = await getDb().select().from(schema.partnership).where(eq(schema.partnership.id, partnershipId));
    await expect(editPartnership(nodal, partnershipId, stored.updatedAt.toISOString(), {...agreement, endDate: '2024-01-01'}, [funder], [])).rejects.toThrow(/end date/);
    await editPartnership(nodal, partnershipId, stored.updatedAt.toISOString(), {...agreement, endDate: '2026-01-01'}, [funder], [agency]);
    const parties = await getDb().select().from(schema.partnershipParty).where(eq(schema.partnershipParty.partnershipId, partnershipId));
    expect(parties.map((p) => p.organizationId).sort()).toEqual([funder, agency].sort());
    await expect(deleteOrganization(nodal, agency, 'x')).rejects.toThrow(/1 project/);

    await getDb().update(schema.project).set({status: 'PARTNERSHIP_FORMALIZED'}).where(eq(schema.project.id, projectId));
    await deletePartnership(nodal, partnershipId, 'entered twice');
    const [project] = await getDb().select().from(schema.project).where(eq(schema.project.id, projectId));
    expect(project.status).toBe('INTEREST_RECEIVED');
    const [open] = await getDb().select().from(schema.partnerInterest).where(eq(schema.partnerInterest.id, interestId));
    expect(open.status).toBe('DUE_DILIGENCE');
    await deleteInterest(nodal, interestId, 'entered twice');
    expect(await getDb().select().from(schema.partnerInterest).where(eq(schema.partnerInterest.id, interestId))).toEqual([]);
  });

  it('does not bring back the records of a deleted company', async () => {
    const projectId = await newProject('gone');
    const {id: funder} = await saveOrganization(nodal, company('Gone'));
    const {id: interestId} = await addInterest(nodal, {...terms, projectId, organizationId: funder});
    const {id: partnershipId} = await createPartnership(nodal, {
      projectId, agreementReference: `${TAG}/GONE`, effectiveDate: '2025-01-01', reportingSchedule: 'QUARTERLY', status: 'ACTIVE', funderOrganizationIds: [funder], agencyOrganizationIds: [], advanceProject: false,
    });
    await setInterestStatus(nodal, interestId, 'CLOSED', 'withdrew');
    await updatePartnershipStatus(nodal, partnershipId, 'TERMINATED', 'withdrew');
    await deleteOrganization(nodal, funder, 'closed down');
    await expect(updatePartnershipStatus(nodal, partnershipId, 'ACTIVE', 'again')).rejects.toThrow(/was deleted/);
    await expect(setInterestStatus(nodal, interestId, 'ACKNOWLEDGED', '')).rejects.toThrow(/was deleted/);
  });

  it('lets only the nodal officer write', async () => {
    await expect(addInterest(collector, {...terms, projectId: NONE, organizationId: NONE})).rejects.toThrow(NOBODY);
    await expect(deleteInterest(auditor, NONE, 'x')).rejects.toThrow(NOBODY);
    await expect(deletePartnership(collector, NONE, 'x')).rejects.toThrow(NOBODY);
  });
});

describe('impact and progress', () => {
  it('edits an indicator, adds and deletes a value, and deletes the indicator with its values', async () => {
    const projectId = await newProject('impact');
    const terms = {name: 'Children', definition: 'Enrolled', unit: 'children', baseline: 10, target: 100, methodology: 'Register', frequency: 'QUARTERLY' as const, disaggregation: null, source: null};
    const id = await createImpactIndicator(nodal, {...terms, projectId});
    const [stored] = await getDb().select().from(schema.impactIndicator).where(eq(schema.impactIndicator.id, id));
    await editIndicator(nodal, id, stored.updatedAt.toISOString(), {...terms, target: 120});
    expect(Object.keys((await eventOf(id, 'impact.indicator_edit')).afterData as object)).toEqual(['target']);

    const value = {indicatorId: id, periodStart: '2025-01-01', periodEnd: '2025-03-31', actualValue: 40, measurementMethod: null, evidenceSource: null};
    await expect(addMeasuredValue(nodal, {...value, periodEnd: '2999-01-01'})).rejects.toThrow(/future/);
    await addMeasuredValue(nodal, value);
    await addMeasuredValue(nodal, {...value, actualValue: 60});
    const rows = await getDb().select().from(schema.impactObservation).where(eq(schema.impactObservation.indicatorId, id));
    expect(rows.map((r) => r.reviewStatus)).toEqual(['ACCEPTED', 'ACCEPTED']);
    await deleteMeasuredValue(nodal, rows[0].id, 'wrong');
    await deleteIndicator(nodal, id, 'wrong');
    expect(await getDb().select().from(schema.impactObservation).where(eq(schema.impactObservation.indicatorId, id))).toEqual([]);
    await expect(addMeasuredValue(collector, value)).rejects.toThrow(NOBODY);
  });

  it('records progress at once, moves the milestone, and refuses a frozen project', async () => {
    const projectId = await newProject('progress');
    const other = await newProject('progress other');
    await createMilestone(nodal, {projectId, title: 'Foundation', dueDate: '2027-01-01'});
    const [milestone] = await listMilestones(projectId);
    const input = {projectId, milestoneId: milestone.id, periodStart: '2025-01-01', periodEnd: '2025-02-01', narrative: 'Foundation laid', milestoneProgressPercent: 100};

    await expect(addProgressUpdate(nodal, {...input, projectId: other})).rejects.toThrow(/milestone of this project/);
    await expect(addProgressUpdate(nodal, {...input, periodEnd: '2024-01-01'})).rejects.toThrow(/after the start/);
    await expect(addProgressUpdate(collector, input)).rejects.toThrow(NOBODY);
    await addProgressUpdate(nodal, input);
    expect((await listMilestones(projectId))[0]).toMatchObject({progressPercent: 100, status: 'COMPLETED'});
    const [update] = await getDb().select().from(schema.progressUpdate).where(eq(schema.progressUpdate.projectId, projectId));
    expect(update).toMatchObject({status: 'ACCEPTED', submittedBy: nodal.id, reviewedBy: nodal.id});

    await expect(addProgressUpdate(nodal, {...input, milestoneProgressPercent: 40})).rejects.toThrow(/already at 100%/);

    await freezeProject(nodal, projectId, 'audit');
    await expect(addProgressUpdate(nodal, input)).rejects.toThrow(/is frozen/);
    await expect(deleteProgressUpdate(nodal, update.id, 'x')).rejects.toThrow(/is frozen/);
    await unfreezeProject(nodal, projectId);
    await deleteProgressUpdate(nodal, update.id, 'entered twice');
    expect(await getDb().select().from(schema.progressUpdate).where(eq(schema.progressUpdate.projectId, projectId))).toEqual([]);
  });
});

describe('documents', () => {
  const file = new File(['a,b\n1,2\n'], 'a.csv', {type: 'text/csv'});

  it('edits and deletes a document, but keeps one that proves an entry', async () => {
    const projectId = await newProject('documents');
    const doc = await uploadDocument(nodal, {projectId, documentType: 'OTHER', title: 'Sheet', classification: 'INTERNAL', file});
    await editDocument(nodal, doc.id, {title: 'Statement', documentType: 'FINANCIAL_STATEMENT', classification: 'PUBLIC'});
    const read = async () => (await getDb().select().from(schema.document).where(eq(schema.document.id, doc.id)))[0];
    expect(await read()).toMatchObject({title: 'Statement', documentType: 'FINANCIAL_STATEMENT', classification: 'PUBLIC'});

    const indicatorId = await createImpactIndicator(nodal, {projectId, name: 'n', definition: 'd', unit: 'u', baseline: null, target: null, methodology: 'm', frequency: 'QUARTERLY', disaggregation: null, source: null});
    await getDb().insert(schema.impactObservation).values({indicatorId, periodStart: '2025-01-01', periodEnd: '2025-02-01', actualValue: '1', evidenceDocumentId: doc.id});
    await expect(deleteDocument(nodal, doc.id, 'x')).rejects.toThrow(/proof/);
    await getDb().delete(schema.impactObservation).where(eq(schema.impactObservation.indicatorId, indicatorId));

    await expect(deleteDocument(collector, doc.id, 'x')).rejects.toThrow(NOBODY);
    await deleteDocument(nodal, doc.id, 'wrong file');
    expect((await read()).deletedAt).not.toBeNull();
    await expect(editDocument(nodal, doc.id, {title: 'x', documentType: 'OTHER', classification: 'INTERNAL'})).rejects.toThrow(/no longer in the list/);
  });
});

describe('departments, messages and logins', () => {
  it('deletes a department only while nothing uses it', async () => {
    await expect(deleteDepartment(nodal, departmentId, 'x')).rejects.toThrow(/switch it to inactive/);
    const [d] = await getDb().insert(schema.department).values({name: `${TAG} Dept`}).returning();
    await expect(deleteDepartment(collector, d.id, 'x')).rejects.toThrow(NOBODY);
    await deleteDepartment(nodal, d.id, 'typing mistake');
    expect(await getDb().select().from(schema.department).where(eq(schema.department.id, d.id))).toEqual([]);
  });

  it('deletes a message without keeping its text', async () => {
    const [m] = await getDb().insert(schema.contactMessage).values({name: `${TAG} Citizen`, email: `${MAIL}-c@test.local`, subject: 'GENERAL', message: 'private words'}).returning();
    await expect(deleteContactMessage(admin, m.id, 'spam')).rejects.toThrow(NOBODY);
    await deleteContactMessage(nodal, m.id, 'spam');
    const event = await eventOf(m.id, 'contact.delete');
    expect(JSON.stringify(event)).not.toMatch(/private words|Citizen|test\.local/);
  });

  it('edits a login, ends its sessions on a new email, and deletes it only before it has worked', async () => {
    const make = (n: string) => createUser(admin, {name: 'Test', email: `${MAIL}-${n}@test.local`, role: 'AUDITOR_READ_ONLY', tempPassword: 'Test-pass-12345'});
    const [first, second] = [await make('one'), await make('two')];
    const profile = {name: 'New Name', designation: 'Auditor', phone: null};
    await getDb().insert(schema.session).values({id: `${TAG}-s`, token: `${TAG}-t`, userId: first.id, expiresAt: new Date(Date.now() + 60_000)});

    await expect(updateUserProfile(admin, first.id, {...profile, email: `${MAIL}-two@test.local`})).rejects.toThrow(/already exists/);
    await updateUserProfile(admin, first.id, {...profile, email: `${MAIL}-NEW@test.local`});
    const [u] = await getDb().select().from(schema.user).where(eq(schema.user.id, first.id));
    expect(u).toMatchObject({name: 'New Name', email: `${MAIL}-new@test.local`, designation: 'Auditor'});
    expect(await getDb().select().from(schema.session).where(eq(schema.session.userId, first.id))).toEqual([]);
    await expect(updateUserProfile(admin, admin.id, {...profile, email: `${MAIL}-me@test.local`})).rejects.toThrow(/account page/);

    await expect(deleteUser(admin, admin.id, 'x')).rejects.toThrow(/your own account/);
    await expect(deleteUser(admin, nodal.id, 'x')).rejects.toThrow(/work on record/);
    await expect(deleteUser(collector, first.id, 'x')).rejects.toThrow(NOBODY);
    await deleteUser(admin, first.id, 'never used');
    expect(await getDb().select().from(schema.user).where(eq(schema.user.id, first.id))).toEqual([]);

    await getDb().insert(schema.auditEvent).values({actorUserId: second.id, action: 'report.export', targetType: 'report', targetId: null});
    await expect(deleteUser(admin, second.id, 'x')).rejects.toThrow(/work on record/);
    await getDb().delete(schema.auditEvent).where(eq(schema.auditEvent.actorUserId, second.id));
  });
});
