/**
 * Wipes all existing demo/test/operational records in the database and imports the
 * official Ramgarh CSR dataset from `public/documents/CSR-status.xlsx` alongside
 * `District_CSR_Management_Portal_Concept_Note.docx`.
 *
 * Preserves active core administrative logins (SYSTEM_ADMIN, COMPETENT_AUTHORITY,
 * DISTRICT_CSR_NODAL_OFFICER), Ramgarh District & its 6 Blocks (`administrative_unit`),
 * and RBAC lookup definitions.
 */
import 'dotenv/config';
import {eq, notInArray, sql} from 'drizzle-orm';
import * as s from '../src/server/db/schema';
import {connect} from './db-client';
import {ensurePartnerLogins} from './ensure-partner-logins';
import {seedPortalContent} from './seed-portal-content';

const KEEP_EMAILS = [
  'shaswatraj3@gmail.com',
  'admin@demo.ramgarh-csr.in',
  'authority@demo.ramgarh-csr.in',
  'nodal@demo.ramgarh-csr.in',
];

async function run() {
  const {db, close} = connect();

  console.log('Cleaning existing operational, demo, and test data...');

  // 1. Delete Fund Ledger & dependent transaction records
  await db.execute(sql`DELETE FROM csr_fund_submission`);
  await db.execute(sql`DELETE FROM csr_fund_release`);
  await db.execute(sql`DELETE FROM csr_fund_allocation`);
  await db.execute(sql`UPDATE csr_fund_entry SET reversal_of_id = NULL WHERE reversal_of_id IS NOT NULL`);
  await db.execute(sql`DELETE FROM csr_fund_entry`);
  await db.execute(sql`DELETE FROM csr_fund_reconciliation`);
  await db.execute(sql`DELETE FROM csr_fund_account`);
  await db.execute(sql`DELETE FROM district_fund_entry`);

  // 2. Delete Project-related & Partner engagement tables
  await db.execute(sql`DELETE FROM interest_activity`);
  await db.execute(sql`DELETE FROM partnership_party`);
  await db.execute(sql`DELETE FROM partnership`);
  await db.execute(sql`DELETE FROM partner_interest`);
  await db.execute(sql`DELETE FROM impact_observation`);
  await db.execute(sql`DELETE FROM impact_indicator`);
  await db.execute(sql`DELETE FROM progress_update`);
  await db.execute(sql`DELETE FROM financial_report`);
  await db.execute(sql`DELETE FROM milestone`);
  await db.execute(sql`DELETE FROM project_review`);
  await db.execute(sql`DELETE FROM project_status_history`);
  await db.execute(sql`DELETE FROM project_bookmark`);
  await db.execute(sql`DELETE FROM document`);
  await db.execute(sql`DELETE FROM project`);

  // 3. Delete Portal public content
  await db.execute(sql`DELETE FROM gallery_item`);
  await db.execute(sql`DELETE FROM award_entry`);
  await db.execute(sql`DELETE FROM news_item`);
  await db.execute(sql`DELETE FROM success_story`);

  // 4. Delete Organizations & Departments cleanly
  await db.execute(sql`UPDATE "user" SET department_id = NULL, organization_id = NULL`);
  await db.execute(sql`DELETE FROM organization_member`);
  await db.execute(sql`DELETE FROM organization`);
  await db.execute(sql`DELETE FROM department`);

  // 5. Clean logs, messages, verification & non-core demo/E2E user accounts
  await db.execute(sql`DELETE FROM contact_message`);
  await db.execute(sql`DELETE FROM notification`);
  await db.execute(sql`DELETE FROM audit_event`);
  await db.execute(sql`DELETE FROM rate_limit`);
  await db.execute(sql`DELETE FROM verification`);
  await db.delete(s.user).where(notInArray(s.user.email, KEEP_EMAILS));

  // Ensure settings reflect production Concept Note defaults
  await db
    .insert(s.systemSetting)
    .values({
      key: 'home_success_stories_enabled',
      value: true,
      description: 'Controls visibility of the Success Stories highlight section on the landing page.',
    })
    .onConflictDoUpdate({target: s.systemSetting.key, set: {value: true, updatedAt: new Date()}});
  await db
    .insert(s.systemSetting)
    .values({
      key: 'demo_mode',
      value: false,
      description: 'Live production official dataset mode.',
    })
    .onConflictDoUpdate({target: s.systemSetting.key, set: {value: false, updatedAt: new Date()}});

  // Resolve preserved actors & administrative blocks
  const existingUsers = await db.select().from(s.user);
  const dcUser = existingUsers.find((u) => u.role === 'COMPETENT_AUTHORITY') ?? existingUsers[0];
  const nodalUser = existingUsers.find((u) => u.role === 'DISTRICT_CSR_NODAL_OFFICER') ?? dcUser;
  const adminUser = existingUsers.find((u) => u.role === 'SYSTEM_ADMIN') ?? dcUser;
  if (!dcUser || !nodalUser || !adminUser) {
    throw new Error('No administrative user found in database. Create an admin/authority user first.');
  }

  const blockRows = await db
    .select()
    .from(s.administrativeUnit)
    .where(eq(s.administrativeUnit.unitType, 'BLOCK'));
  const blockByName = new Map(blockRows.map((b) => [b.name.toLowerCase(), b]));
  const getBlock = (name: string) => {
    const b = blockByName.get(name.toLowerCase()) ?? blockByName.get('ramgarh');
    if (!b) throw new Error(`Missing block "${name}" in administrative_unit.`);
    return b;
  };

  console.log('Inserting official Implementing Departments & PIAs (CSR-status.xlsx Sheet 2)...');
  const deptSpecs = [
    {code: 'RGH-ZP', shortName: 'Zila Parishad', name: 'Zila Parishad, Ramgarh', desc: 'District council executing rural schools, science labs, and Rajrappa infrastructure works.'},
    {code: 'RGH-DSWO', shortName: 'DSWO / RDSD', name: 'DSWO & Executive Engineer, Special Division (RDSD)', desc: 'District Social Welfare Office & Special Division overseeing 157 Model AWCs.'},
    {code: 'RGH-ATMA', shortName: 'PD ATMA', name: 'Project Director ATMA, Ramgarh', desc: 'Agricultural Technology Management Agency implementing mining-area mushroom cultivation.'},
    {code: 'RGH-NP', shortName: 'Nagar Parishad', name: 'Nagar Parishad, Ramgarh', desc: 'Municipal authority managing Nagar Parishad Library and sanitation staff deployment.'},
    {code: 'RGH-DTO', shortName: 'DTO Ramgarh', name: 'District Transport Officer (DTO), Ramgarh', desc: 'Transport office nodal PIA for the Automatic Driving Testing Track.'},
    {code: 'RGH-DSO', shortName: 'District Sports', name: 'District Sport Officer, Ramgarh', desc: 'Sports office executing Sidhu-Kanhu Stadium Sports Bank material & kits.'},
    {code: 'RGH-DEV', shortName: 'Dev. Section', name: 'District Development Section (Zila Vikas Shakha)', desc: 'District development wing coordinating Bijulia Pond and Nemra/Barlanga telecom infrastructure.'},
    {code: 'RGH-NDC', shortName: 'NDC Ramgarh', name: 'Nazarath Deputy Collector (NDC), Ramgarh', desc: 'District Nazarath branch executing Civil Court 13-room audio modernisation.'},
    {code: 'RGH-BCD', shortName: 'BCD Ramgarh', name: 'Building Construction Department (BCD), Ramgarh', desc: 'Engineering division executing Collectorate Campus Garden pathway works.'},
    {code: 'RGH-HORT', shortName: 'Horticulture', name: 'District Horticulture Office, Ramgarh', desc: 'Horticulture division implementing 10-hectare Strawberry Farming project.'},
    {code: 'RGH-JNV', shortName: 'JNV Ramgarh', name: 'Jawahar Navodaya Vidyalaya (JNV), Ramgarh', desc: 'Residential school campus where JNV fire safety equipment installation completed.'},
  ] as const;

  const deptIdByCode = new Map<string, string>();
  for (const d of deptSpecs) {
    const id = crypto.randomUUID();
    await db.insert(s.department).values({
      id,
      officialCode: d.code,
      shortName: d.shortName,
      name: d.name,
      description: d.desc,
      active: true,
    });
    deptIdByCode.set(d.code, id);
  }

  console.log('Inserting Funding Agencies & External Implementing Agencies (Concept Note Sec. 2)...');
  const pvunlId = crypto.randomUUID();
  const cclId = crypto.randomUUID();
  const dayalId = crypto.randomUUID();
  const rajnishId = crypto.randomUUID();

  await db.insert(s.organization).values([
    {
      id: pvunlId,
      kind: 'CORPORATE',
      organizationType: 'PSU',
      legalName: 'Patratu Vidyut Utpadan Nigam Ltd. (PVUNL)',
      displayName: 'PVUNL',
      registeredAddress: 'Patratu, District Ramgarh, Jharkhand',
      sectorsOfInterest: ['LIVELIHOODS', 'RURAL_DEVELOPMENT', 'SPORTS'],
      blockPreferences: ['Patratu', 'Ramgarh', 'Chitarpur'],
      annualCsrProgramme: 'Power generation PSU CSR programme supporting district infrastructure & community livelihoods.',
      experienceSummary: 'Deposited ₹2,00,00,000 in District CSR Fund; funds re-allotted to Rajrappa 254 Shops (₹52.23 L), Disum Guru Atithishala (₹45.26 L), Civil Court Audio System (₹43.23 L share), and Collectorate Pathway (₹27.21 L).',
      verificationStatus: 'VERIFIED',
      verificationSource: 'Official CSR Status Sheet (Ramgarh)',
      verifiedAt: new Date('2021-06-22T00:00:00Z'),
      verifiedBy: nodalUser.id,
      isDemo: false,
    },
    {
      id: cclId,
      kind: 'CORPORATE',
      organizationType: 'PSU',
      legalName: 'Central Coalfields Limited (CCL)',
      displayName: 'CCL',
      registeredAddress: 'Darbhanga House, Ranchi / Mining Areas, Ramgarh District, Jharkhand',
      sectorsOfInterest: ['WOMEN_EMPOWERMENT', 'LIVELIHOODS', 'ENVIRONMENT', 'RURAL_DEVELOPMENT'],
      blockPreferences: ['Ramgarh', 'Gola', 'Patratu', 'Mandu'],
      annualCsrProgramme: 'Coal PSU CSR supporting Model Anganwadi Centres, Bijulia Pond, Mushroom Farming, and mining-area infrastructure.',
      experienceSummary: 'Total sanctioned CSR portfolio in register ₹5.01 Cr across 157 Model AWCs (₹2.25 Cr), Mobile Tower at Barlanga Thana/Nemra (₹1.56 Cr), Bijulia Pond (₹96.98 L), and Mushroom Cultivation (₹23.10 L).',
      verificationStatus: 'VERIFIED',
      verificationSource: 'Official CSR Status Sheet (Ramgarh)',
      verifiedAt: new Date('2020-05-02T00:00:00Z'),
      verifiedBy: nodalUser.id,
      isDemo: false,
    },
    {
      id: dayalId,
      kind: 'CORPORATE',
      organizationType: 'CORPORATE',
      legalName: 'Dayal Steels',
      displayName: 'Dayal Steels',
      registeredAddress: 'Ramgarh Industrial Belt, District Ramgarh, Jharkhand',
      sectorsOfInterest: ['WATER_SANITATION'],
      blockPreferences: ['Ramgarh'],
      annualCsrProgramme: 'Municipal sanitation support in Nagar Parishad, Ramgarh.',
      experienceSummary: 'Sanctioned and received ₹2,21,000 for daily wages of cleaning staff at Nagar Parishad, Ramgarh (Letter no. 560; ₹4,42,000 pending confirmation in Sheet 1).',
      verificationStatus: 'VERIFIED',
      verificationSource: 'Official CSR Status Sheet (Ramgarh)',
      verifiedAt: new Date('2026-09-30T00:00:00Z'),
      verifiedBy: nodalUser.id,
      isDemo: false,
    },
    {
      id: rajnishId,
      kind: 'IMPLEMENTING_AGENCY',
      organizationType: 'OTHER',
      legalName: 'Rajnish Electrical',
      displayName: 'Rajnish Electrical',
      registeredAddress: 'Ramgarh District, Jharkhand',
      sectorsOfInterest: ['ENVIRONMENT', 'RURAL_DEVELOPMENT'],
      blockPreferences: ['Ramgarh'],
      experienceSummary: 'Designated external Project Implementing Agency (PIA) for Renovation & Beautification of Bijulia Pond, Ramgarh (Ref: 97 F2/2023-24; 80% work completed).',
      verificationStatus: 'VERIFIED',
      verificationSource: 'CSR Projects Status Sheet 2 (S.No. 10)',
      verifiedAt: new Date('2024-03-16T00:00:00Z'),
      verifiedBy: nodalUser.id,
      isDemo: false,
    },
  ]);

  await ensurePartnerLogins(db, {pvunlId, cclId, dayalId});

  console.log('Inserting 15 official CSR projects from CSR-status.xlsx...');

  interface ProjectSpec {
    ref: string;
    slug: string;
    title: string;
    sector: s.Sector;
    subsector: string;
    deptCode: string;
    blockName: string;
    village: string | null;
    locationDesc: string;
    status: s.ProjectStatus;
    readiness: (typeof s.READINESS)[number];
    fy: string;
    sanctionDate: string;
    approvalRef: string;
    estimatedBudget: number;
    approvedBudget: number | null;
    committedAmount: number;
    releasedAmount: number;
    utilisedAmount: number;
    pendingAmountText: string;
    targetBeneficiaries: number | null;
    beneficiaryDefinition: string | null;
    funderOrgId: string | null;
    secondaryInterestCreditShare?: number;
    agencyOrgId?: string | null;
    progressPercent: number;
    milestoneTitle: string;
    needStatement: string;
    statusRemark: string;
    coverImageUrl: string | null;
    isHistorical: boolean;
  }

  const projects: ProjectSpec[] = [
    {
      ref: 'CSR-RGH-01',
      slug: 'jnv-fire-safety-equipments',
      title: 'Installation of Fire Safety Equipments in JNV',
      sector: 'EDUCATION',
      subsector: 'School Safety Infrastructure',
      deptCode: 'RGH-JNV',
      blockName: 'Ramgarh',
      village: null,
      locationDesc: 'Jawahar Navodaya Vidyalaya (JNV) campus, Ramgarh',
      status: 'COMPLETED',
      readiness: 'SITE_READY',
      fy: '2024-25',
      sanctionDate: '2024-09-23',
      approvalRef: '15/Dev (23/09/2024)',
      estimatedBudget: 325300,
      approvedBudget: 325300,
      committedAmount: 325300,
      releasedAmount: 325300,
      utilisedAmount: 325300,
      pendingAmountText: '₹0 pending',
      targetBeneficiaries: null,
      beneficiaryDefinition: 'Residential students and teaching staff of JNV Ramgarh',
      funderOrgId: null,
      progressPercent: 100,
      milestoneTitle: 'Fire safety equipment supply, installation, and commissioning at JNV',
      needStatement: 'Campus fire-safety compliance and emergency preparedness at Jawahar Navodaya Vidyalaya, Ramgarh (Ref: 15/Dev, dt. 23/09/2024).',
      statusRemark: 'Completed — ₹3,25,300 approved and 100% utilised with zero pending balance.',
      coverImageUrl: null,
      isHistorical: true,
    },
    {
      ref: 'CSR-RGH-02',
      slug: 'automatic-driving-testing-track',
      title: 'Development of Automatic Driving Testing Track',
      sector: 'LIVELIHOODS',
      subsector: 'Skill & Road Transport Testing Infrastructure (PVUNL Receipt)',
      deptCode: 'RGH-DTO',
      blockName: 'Ramgarh',
      village: null,
      locationDesc: 'District Transport Officer (DTO), Ramgarh (land identification pending)',
      status: 'DELAYED',
      readiness: 'REVIEW_NEEDED',
      fy: '2021-22',
      sanctionDate: '2021-06-22',
      approvalRef: 'DTO Proposal (22/06/2021)',
      estimatedBudget: 20000000,
      approvedBudget: null,
      committedAmount: 0,
      releasedAmount: 0,
      utilisedAmount: 0,
      pendingAmountText: 'Land not identified; PVUNL ₹2,00,00,000 re-allocated across 4 district works (₹1,67,92,742) & ₹32,07,258 Sheet 1 spent.',
      targetBeneficiaries: null,
      beneficiaryDefinition: 'Licensed commercial & heavy vehicle drivers across Ramgarh',
      funderOrgId: pvunlId,
      progressPercent: 0,
      milestoneTitle: 'Suitable land parcel identification & DPR clearance',
      needStatement: 'Automated driving testing facility proposed through DTO (22/06/2021) backed by ₹2,00,00,000 received from PVUNL (Patratu Vidyut Utpadan Nigam Ltd.).',
      statusRemark: 'Land not identified — awaiting suitable land; Sheet 1 records ₹1,67,92,742 allotted to Rajrappa Temporary Shops, Disum Guru Atithishala, Civil Court Audio System, and Collectorate Pathway plus ₹32,07,258 spent.',
      coverImageUrl: null,
      isHistorical: true,
    },
    {
      ref: 'CSR-RGH-03',
      slug: 'mushroom-cultivation-training',
      title: 'Mushroom Cultivation Training in Mining Affected Areas',
      sector: 'LIVELIHOODS',
      subsector: 'Agri-Livelihoods & Skill Training',
      deptCode: 'RGH-ATMA',
      blockName: 'Ramgarh',
      village: null,
      locationDesc: 'Mining-affected villages across Ramgarh district (implemented by PD ATMA)',
      status: 'IMPLEMENTATION',
      readiness: 'SITE_READY',
      fy: '2023-24',
      sanctionDate: '2024-02-16',
      approvalRef: '276/Dev (16/02/2024)',
      estimatedBudget: 2310000,
      approvedBudget: 810000,
      committedAmount: 1500000,
      releasedAmount: 1500000,
      utilisedAmount: 1500000,
      pendingAmountText: 'Sheet 2 remaining estimate/approval gap ₹-6,90,000; ₹7,35,900 utilised directly by PD ATMA',
      targetBeneficiaries: 32,
      beneficiaryDefinition: '32 trained beneficiaries recorded in CSR-status Sheet 1 Remarks',
      funderOrgId: cclId,
      progressPercent: 65,
      milestoneTitle: 'Phase 1 mushroom cultivation training & input distribution (32 beneficiaries)',
      needStatement: 'Sustainable farm-linked livelihood diversification in coal-mining affected areas of Ramgarh via CCL CSR funding (Ref: 276/Dev, dt. 16/02/2024).',
      statusRemark: 'First phase completed — ₹15,00,000 received from CCL & ₹15,00,000 accounted under utilised head; 32 beneficiaries trained with ₹7,35,900 utilised by PD ATMA.',
      coverImageUrl: '/gallery/ramgarh-aamotsav-fair.jpg',
      isHistorical: true,
    },
    {
      ref: 'CSR-RGH-04',
      slug: 'science-lab-mining-areas',
      title: 'Upgradation of Science Lab in Mining Affected Areas',
      sector: 'EDUCATION',
      subsector: 'Secondary STEM & Laboratory Infrastructure',
      deptCode: 'RGH-ZP',
      blockName: 'Mandu',
      village: null,
      locationDesc: 'Government schools in mining-affected belt, Ramgarh district (PIA: Zila Parishad)',
      status: 'COMPLETED',
      readiness: 'SITE_READY',
      fy: '2023-24',
      sanctionDate: '2024-03-02',
      approvalRef: '155/Dev (02/03/2024)',
      estimatedBudget: 2691733,
      approvedBudget: 2691733,
      committedAmount: 2691733,
      releasedAmount: 2691733,
      utilisedAmount: 2691733,
      pendingAmountText: '₹0 pending',
      targetBeneficiaries: null,
      beneficiaryDefinition: 'Science stream students in mining-affected belt schools',
      funderOrgId: null,
      progressPercent: 100,
      milestoneTitle: 'Science laboratory equipment installation & Zila Parishad handover',
      needStatement: 'Strengthening practical science laboratory infrastructure across mining-affected schools of Ramgarh through Zila Parishad (Ref: 155/Dev).',
      statusRemark: 'Completed — ₹26,91,733 approved and 100% utilised with zero pending amount.',
      coverImageUrl: null,
      isHistorical: true,
    },
    {
      ref: 'CSR-RGH-05',
      slug: 'mobile-tower-barlanga-nemra-gola',
      title: 'Installation of Mobile Tower at Barlanga Thana (Nemra, Gola)',
      sector: 'RURAL_DEVELOPMENT',
      subsector: 'Basic Infrastructure · Digital Connectivity (Model 3 Direct Execution)',
      deptCode: 'RGH-DEV',
      blockName: 'Gola',
      village: 'Nemra',
      locationDesc: 'Barlanga Thana / Nemra, Gola Block, Ramgarh',
      status: 'COMPLETED',
      readiness: 'SITE_READY',
      fy: '2024-25',
      sanctionDate: '2024-08-04',
      approvalRef: '579/Dev (04/08/2024)',
      estimatedBudget: 15604170,
      approvedBudget: 0,
      committedAmount: 3121000,
      releasedAmount: 3121000,
      utilisedAmount: 0,
      pendingAmountText: '₹31,21,000 received from CCL pending in Sheet 1; BSNL installed tower from its own funds (Sheet 2).',
      targetBeneficiaries: null,
      beneficiaryDefinition: 'Residents & Barlanga Thana connectivity coverage across Nemra, Gola',
      funderOrgId: cclId,
      progressPercent: 100,
      milestoneTitle: 'Tower installation completed directly by BSNL',
      needStatement: 'Telecom connectivity gap in Barlanga Thana / Nemra, Gola Block originally sanctioned at ₹1,56,04,170 with CCL CSR receipt of ₹31,21,000 (Ref: 579/Dev).',
      statusRemark: 'Completed via direct BSNL implementation from its own funds; ₹31,21,000 CCL receipt remains unspent/pending reconciliation in Sheet 1.',
      coverImageUrl: null,
      isHistorical: true,
    },
    {
      ref: 'CSR-RGH-06',
      slug: 'upgradation-157-model-awcs',
      title: 'Upgradation into Model Anganwadi Centres (157 AWCs)',
      sector: 'WOMEN_EMPOWERMENT',
      subsector: 'Women & Child Development (Sheet 1)',
      deptCode: 'RGH-DSWO',
      blockName: 'Ramgarh',
      village: null,
      locationDesc: '157 Anganwadi Centres across Ramgarh district (DSWO & Executive Engineer, Special Division / RDSD)',
      status: 'COMPLETED',
      readiness: 'SITE_READY',
      fy: '2020-21',
      sanctionDate: '2020-05-02',
      approvalRef: 'CCL-AWC-157 (02/05/2020)',
      estimatedBudget: 22500000,
      approvedBudget: 19836723,
      committedAmount: 22500000,
      releasedAmount: 19836723,
      utilisedAmount: 19517584,
      pendingAmountText: '₹3,19,139 pending with agency RDSD; ₹26,63,277 balance against ₹2.25 Cr CCL receipt',
      targetBeneficiaries: null,
      beneficiaryDefinition: '157 Model Anganwadi Centres benefiting mothers & children across Ramgarh',
      funderOrgId: cclId,
      progressPercent: 100,
      milestoneTitle: '157 Model AWCs upgraded & Utilisation Certificate (UC) submitted to CCL',
      needStatement: 'District-wide renovation and Model AWC upgradation of 157 Anganwadi Centres funded by Central Coalfields Limited (₹2,25,00,000 received).',
      statusRemark: 'Completed — 157 AWCs upgraded. UC submitted to CCL; ₹1,95,17,584 utilised out of ₹1,98,36,723 approved with ₹3,19,139 pending with RDSD.',
      coverImageUrl: '/gallery/ramgarh-nikshay-mitra.jpg',
      isHistorical: true,
    },
    {
      ref: 'CSR-RGH-07',
      slug: 'sidhu-kanhu-stadium-sports-bank',
      title: 'Provision of Sports Kits & Material for Running Sports Bank at Sidhu-Kanhu Stadium, Ramgarh',
      sector: 'SPORTS',
      subsector: 'Sports Bank & Athlete Equipment',
      deptCode: 'RGH-DSO',
      blockName: 'Ramgarh',
      village: null,
      locationDesc: 'Sidhu-Kanhu Stadium, Ramgarh HQ',
      status: 'PARTNERSHIP_FORMALIZED',
      readiness: 'SITE_READY',
      fy: '2026-27',
      sanctionDate: '2026-07-20',
      approvalRef: 'Ref: 376/जि०यो० (20/07/2026)',
      estimatedBudget: 5338650,
      approvedBudget: 0,
      committedAmount: 5338650,
      releasedAmount: 0,
      utilisedAmount: 0,
      pendingAmountText: '₹53,38,650 sanctioned & allotted from District CSR Interest Accrued Pool',
      targetBeneficiaries: null,
      beneficiaryDefinition: 'District athletes & youth sports trainees using Sidhu-Kanhu Stadium',
      funderOrgId: null,
      secondaryInterestCreditShare: 5338650,
      progressPercent: 10,
      milestoneTitle: 'Procurement of sports kits & Sports Bank setup at Sidhu-Kanhu Stadium',
      needStatement: 'Establish a well-equipped Sports Bank providing sports kits and training material at Sidhu-Kanhu Stadium through District Sport Officer (Ref: 376/जि०यो०, dt. 20/07/2026).',
      statusRemark: 'Sanctioned — Implementation to commence; ₹53,38,650 allocated from Interest Accrued in District CSR Nodal Account (Sheet 1 Sr. 8 & 9.1).',
      coverImageUrl: '/gallery/ramgarh-sports-day.jpg',
      isHistorical: false,
    },
    {
      ref: 'CSR-RGH-08',
      slug: 'nagar-parishad-ramgarh-library',
      title: 'Nagar Parishad, Ramgarh Library',
      sector: 'RURAL_DEVELOPMENT',
      subsector: 'Basic Infrastructure · Civic Public Library',
      deptCode: 'RGH-NP',
      blockName: 'Ramgarh',
      village: null,
      locationDesc: 'Nagar Parishad, Ramgarh Town',
      status: 'COMPLETED',
      readiness: 'SITE_READY',
      fy: '2026-27',
      sanctionDate: '2026-07-21',
      approvalRef: 'Ref: 403/जि०यो० (21/07/2026)',
      estimatedBudget: 312000,
      approvedBudget: 312000,
      committedAmount: 312000,
      releasedAmount: 312000,
      utilisedAmount: 312000,
      pendingAmountText: '₹0 pending — Amount Disbursed',
      targetBeneficiaries: null,
      beneficiaryDefinition: 'Students, competitive exam aspirants, and citizens using Nagar Parishad Library',
      funderOrgId: null,
      secondaryInterestCreditShare: 312000,
      progressPercent: 100,
      milestoneTitle: 'Nagar Parishad Library resources & fund disbursement completed',
      needStatement: 'Upgrade and resource support for the public library under Executive Officer, Nagar Parishad, Ramgarh (Ref: 403/जि०यो०, dt. 21/07/2026), funded from District CSR Accrued Interest.',
      statusRemark: 'Amount Disbursed (₹3,12,000 fully released and utilised from Interest Accrued Pool; Sheet 1 Sr. 7 & 9.2).',
      coverImageUrl: '/gallery/ramgarh-block-office.jpg',
      isHistorical: false,
    },
    {
      ref: 'CSR-RGH-09',
      slug: 'nagar-parishad-cleaning-staff-wages',
      title: 'Daily Wages for Cleaning Staff (14/20 Staff), Nagar Parishad, Ramgarh',
      sector: 'WATER_SANITATION',
      subsector: 'Sanitation & Municipal Cleanliness',
      deptCode: 'RGH-NP',
      blockName: 'Ramgarh',
      village: null,
      locationDesc: 'Nagar Parishad Municipal Area, Ramgarh',
      status: 'COMPLETED',
      readiness: 'SITE_READY',
      fy: '2026-27',
      sanctionDate: '2026-09-30',
      approvalRef: 'Ref: Letter no 560',
      estimatedBudget: 0,
      approvedBudget: null,
      committedAmount: 221000,
      releasedAmount: 221000,
      utilisedAmount: 221000,
      pendingAmountText: 'Sheet 2 Amount Dispersed (₹2,21,000); Sheet 1 notes ₹4,42,000 pending confirmation from Dayal Steels.',
      targetBeneficiaries: 14,
      beneficiaryDefinition: '14–20 municipal cleaning staff recorded across CSR-status Sheets 1 & 2',
      funderOrgId: dayalId,
      progressPercent: 100,
      milestoneTitle: 'Cleaning staff wage disbursement under Nagar Parishad, Ramgarh',
      needStatement: 'Municipal sanitation workforce wage support via Dayal Steels CSR contribution (Letter no. 560). Sheet 1 notes 20 cleaning staff and ₹4,42,000 pending financial confirmation; Sheet 2 records ₹2,21,000 utilised/dispersed for 14 cleaning staff.',
      statusRemark: 'Amount Dispersed — ₹2,21,000 utilised; financial reconciliation details awaited from CSR agency (Dayal Steels).',
      coverImageUrl: null,
      isHistorical: false,
    },
    {
      ref: 'CSR-RGH-10',
      slug: 'bijulia-pond-renovation-beautification',
      title: 'Renovation & Beautification of Bijulia Pond, Ramgarh',
      sector: 'ENVIRONMENT',
      subsector: 'Basic Infrastructure & Urban Water Body Conservation',
      deptCode: 'RGH-DEV',
      blockName: 'Ramgarh',
      village: 'Bijulia',
      locationDesc: 'Bijulia Pond, Ramgarh Municipal Area (External PIA: Rajnish Electrical)',
      status: 'IMPLEMENTATION',
      readiness: 'SITE_READY',
      fy: '2023-24',
      sanctionDate: '2024-03-16',
      approvalRef: '97 F2/2023-24 (16/03/2024)',
      estimatedBudget: 9697520,
      approvedBudget: 9569598,
      committedAmount: 9569598,
      releasedAmount: 9569598,
      utilisedAmount: 2848519,
      pendingAmountText: '₹67,21,079 allotted / pending release upon finishing milestones',
      targetBeneficiaries: null,
      beneficiaryDefinition: 'Urban residents & groundwater recharge catchment around Bijulia Pond, Ramgarh',
      funderOrgId: cclId,
      agencyOrgId: rajnishId,
      progressPercent: 80,
      milestoneTitle: '80% structural & basement work complete (finishing & waterfront work balance ₹67,21,079)',
      needStatement: 'Comprehensive desilting, retaining wall, and public waterfront beautification of Bijulia Pond in Ramgarh funded by CCL (Ref: 97 F2/2023-24, dt. 16/03/2024).',
      statusRemark: 'Work Done - 80% (80% basement work complete; ₹28,48,519 utilised out of ₹95,69,598 approved, ₹67,21,079 balance pending).',
      coverImageUrl: '/gallery/patratu-dam.webp',
      isHistorical: true,
    },
    {
      ref: 'CSR-RGH-11',
      slug: 'rajrappa-temple-254-temporary-shops',
      title: "Construction of 254 Temporary Shops (8'×8') at Rajrappa Temple",
      sector: 'LIVELIHOODS',
      subsector: 'Pilgrim Vendor Infrastructure (PVUNL Allocation)',
      deptCode: 'RGH-ZP',
      blockName: 'Chitarpur',
      village: 'Rajrappa',
      locationDesc: 'Rajrappa Temple Complex, Chitarpur Block, Ramgarh',
      status: 'COMPLETED',
      readiness: 'SITE_READY',
      fy: '2026-27',
      sanctionDate: '2026-06-02',
      approvalRef: 'Ref: 5222751 (02/06/2026)',
      estimatedBudget: 5222751,
      approvedBudget: 5222751,
      committedAmount: 5222751,
      releasedAmount: 0,
      utilisedAmount: 0,
      pendingAmountText: '₹52,22,751 allocated from PVUNL CSR fund; awaiting utilisation booking in Sheet 2',
      targetBeneficiaries: 254,
      beneficiaryDefinition: '254 shop stalls constructed for local temple vendors & SHGs (8×8 ft shops)',
      funderOrgId: pvunlId,
      progressPercent: 100,
      milestoneTitle: 'Construction of 254 temporary vendor stalls at Rajrappa Temple complete',
      needStatement: 'Structured, hygienic vendor rehabilitation with 254 standardized 8×8 ft stalls around Rajrappa Temple executed by Zila Parishad under PVUNL CSR allotment (Ref: 5222751, dt. 02/06/2026).',
      statusRemark: 'Completed (Work physically completed; ₹52,22,751 allotted from PVUNL corpus awaiting utilisation booking in Sheet 2).',
      coverImageUrl: '/gallery/rajrappa-temple.webp',
      isHistorical: false,
    },
    {
      ref: 'CSR-RGH-12',
      slug: 'collectorate-campus-garden-pathway',
      title: 'Development of Pathway in Collectorate Campus Garden in Ramgarh',
      sector: 'RURAL_DEVELOPMENT',
      subsector: 'Civic Campus Infrastructure (PVUNL Allocation)',
      deptCode: 'RGH-BCD',
      blockName: 'Ramgarh',
      village: null,
      locationDesc: 'Collectorate Campus Garden, Ramgarh HQ',
      status: 'PARTNERSHIP_FORMALIZED',
      readiness: 'SITE_READY',
      fy: '2026-27',
      sanctionDate: '2026-09-30',
      approvalRef: 'Ref: Letter no 551 (30/09/2026)',
      estimatedBudget: 2721300,
      approvedBudget: 2721300,
      committedAmount: 2721300,
      releasedAmount: 0,
      utilisedAmount: 0,
      pendingAmountText: '₹27,21,300 allotted from PVUNL CSR fund; implementation to commence',
      targetBeneficiaries: null,
      beneficiaryDefinition: 'Visiting citizens & staff at Ramgarh District Collectorate complex',
      funderOrgId: pvunlId,
      progressPercent: 10,
      milestoneTitle: 'BCD engineering layout & Collectorate Campus Garden pathway execution',
      needStatement: 'Development of accessible pedestrian pathway and campus garden landscaping at Ramgarh Collectorate via BCD under PVUNL CSR allotment (Ref: Letter no. 551, dt. 30/09/2026).',
      statusRemark: 'Sanctioned — Implementation to commence (₹27,21,300 approved & allotted from PVUNL CSR fund).',
      coverImageUrl: '/gallery/ramgarh-damodar-plantation.jpg',
      isHistorical: false,
    },
    {
      ref: 'CSR-RGH-13',
      slug: 'civil-court-13-rooms-audio-system',
      title: 'Supply and Installation of Audio System with Mike in 13 Court Rooms of Civil Court, Ramgarh',
      sector: 'RURAL_DEVELOPMENT',
      subsector: 'Judicial Public Infrastructure (PVUNL + Interest Pool)',
      deptCode: 'RGH-NDC',
      blockName: 'Ramgarh',
      village: null,
      locationDesc: 'Civil Court Complex, Ramgarh HQ (13 Court Rooms)',
      status: 'COMPLETED',
      readiness: 'SITE_READY',
      fy: '2026-27',
      sanctionDate: '2026-11-02',
      approvalRef: 'Ref: Letter no 627 (02/11/2026)',
      estimatedBudget: 8695076,
      approvedBudget: 8695076,
      committedAmount: 4323191,
      releasedAmount: 4323191,
      utilisedAmount: 4323191,
      pendingAmountText: '₹0 pending — 100% utilised (PVUNL ₹43,23,191 + District CSR Interest ₹43,71,885)',
      targetBeneficiaries: null,
      beneficiaryDefinition: '13 Court Rooms serving litigants, advocates, and judicial officers in Ramgarh',
      funderOrgId: pvunlId,
      secondaryInterestCreditShare: 4371885,
      progressPercent: 100,
      milestoneTitle: 'Installation & acoustic testing across all 13 Civil Court rooms',
      needStatement: 'Supply and installation of courtroom microphone and public address audio systems across 13 Civil Court rooms in Ramgarh through NDC (Letter no. 627, dt. 02/11/2026), co-funded by PVUNL (₹43,23,191) and Interest Accrued Pool (₹43,71,885).',
      statusRemark: 'Completed — ₹86,95,076 (100%) fully utilised and verified with zero pending balance.',
      coverImageUrl: '/gallery/ramgarh-block-office.jpg',
      isHistorical: false,
    },
    {
      ref: 'CSR-RGH-14',
      slug: 'disum-guru-atithishala-renovation-rajrappa',
      title: 'Renovation of Disum Guru Atithishala, Rajrappa',
      sector: 'RURAL_DEVELOPMENT',
      subsector: 'Pilgrim & Public Accommodation (PVUNL Allocation)',
      deptCode: 'RGH-ZP',
      blockName: 'Chitarpur',
      village: 'Rajrappa',
      locationDesc: 'Disum Guru Atithishala, Rajrappa, Chitarpur Block, Ramgarh',
      status: 'COMPLETED',
      readiness: 'SITE_READY',
      fy: '2026-27',
      sanctionDate: '2026-07-07',
      approvalRef: 'Ref: 332/जि०यो० (07/07/2026)',
      estimatedBudget: 4525500,
      approvedBudget: 4525500,
      committedAmount: 4525500,
      releasedAmount: 0,
      utilisedAmount: 0,
      pendingAmountText: '₹45,25,500 allotted from PVUNL CSR fund; awaiting utilisation booking in Sheet 2',
      targetBeneficiaries: null,
      beneficiaryDefinition: 'Visiting pilgrims and official guests staying at Disum Guru Atithishala, Rajrappa',
      funderOrgId: pvunlId,
      progressPercent: 100,
      milestoneTitle: 'Civil & electrical renovation of Disum Guru Atithishala completed',
      needStatement: 'Comprehensive renovation of Disum Guru Atithishala at Rajrappa executed by Zila Parishad under PVUNL CSR allotment (Ref: 332/जि०यो०, dt. 07/07/2026).',
      statusRemark: 'Completed (Work physically completed; ₹45,25,500 approved and allotted from PVUNL corpus awaiting utilisation booking in Sheet 2).',
      coverImageUrl: '/gallery/damodar-rajrappa.webp',
      isHistorical: false,
    },
    {
      ref: 'CSR-RGH-15',
      slug: 'strawberry-farming-10-hectare',
      title: 'Strawberry Farming in 10 Hectare Land',
      sector: 'LIVELIHOODS',
      subsector: 'High-Value Horticulture & Farmer Income',
      deptCode: 'RGH-HORT',
      blockName: 'Ramgarh',
      village: null,
      locationDesc: '10 Hectare horticultural clusters across Ramgarh district (PIA: District Horticulture)',
      status: 'PUBLISHED',
      readiness: 'DPR_READY',
      fy: '2026-27',
      sanctionDate: '2026-11-04',
      approvalRef: 'Ref: 630/जि०यो० (04/11/2026)',
      estimatedBudget: 2500000,
      approvedBudget: 2500000,
      committedAmount: 0,
      releasedAmount: 0,
      utilisedAmount: 0,
      pendingAmountText: '₹25,00,000 approved — open for CSR Funding Company mapping (Model 2)',
      targetBeneficiaries: null,
      beneficiaryDefinition: 'Farmer clusters cultivating 10 hectares of high-value strawberry crops across Ramgarh',
      funderOrgId: null,
      progressPercent: 10,
      milestoneTitle: 'Farmer cluster selection & 10-hectare strawberry plantation rollout',
      needStatement: 'Promotion of commercial strawberry cultivation over 10 hectares through District Horticulture Office under administrative sanction Ref: 630/जि०यो० (dt. 04/11/2026). Available for CSR corporate mapping under Portal Model 2 (Sanctioned Project-to-Company Mapping).',
      statusRemark: 'Sanctioned — Implementation to commence (₹25,00,000 approved estimate; awaiting CSR funding partner / release).',
      coverImageUrl: '/gallery/ramgarh-aamotsav-fair.jpg',
      isHistorical: false,
    },
  ];

  const projectIdBySlug = new Map<string, string>();
  for (const spec of projects) {
    const projectId = crypto.randomUUID();
    const block = getBlock(spec.blockName);
    const deptId = deptIdByCode.get(spec.deptCode)!;
    const approvedDateObj = new Date(`${spec.sanctionDate}T00:00:00Z`);

    await db.insert(s.project).values({
      id: projectId,
      referenceNumber: spec.ref,
      slug: spec.slug,
      title: spec.title,
      sector: spec.sector,
      subsector: spec.subsector,
      departmentId: deptId,
      ownerUserId: nodalUser.id,
      reviewerUserId: nodalUser.id,
      needStatement: spec.needStatement,
      objectives: spec.milestoneTitle,
      proposedIntervention: spec.statusRemark,
      description: `${spec.needStatement}\n\nCurrent Official Status (17/11/2026): ${spec.statusRemark}\nFinancial Status: ${spec.pendingAmountText}`,
      district: 'Ramgarh',
      blockId: block.id,
      village: spec.village,
      locationDescription: spec.locationDesc,
      isLocationSensitive: false,
      targetBeneficiaries: spec.targetBeneficiaries,
      beneficiaryDefinition: spec.beneficiaryDefinition,
      beneficiaryMethodology: spec.targetBeneficiaries ? 'As recorded in CSR-status.xlsx' : null,
      estimatedBudget: String(spec.estimatedBudget),
      approvedBudget: spec.approvedBudget !== null ? String(spec.approvedBudget) : null,
      estimateDate: spec.sanctionDate,
      startDate: spec.sanctionDate,
      readinessStatus: spec.readiness,
      expectedOutputs: spec.milestoneTitle,
      expectedOutcomes: spec.beneficiaryDefinition,
      status: spec.status,
      financialYear: spec.fy,
      isHistorical: spec.isHistorical,
      sanctionLetterDate: spec.sanctionDate,
      approvalReference: spec.approvalRef,
      approvedAt: approvedDateObj,
      approvedBy: dcUser.id,
      publishedAt: approvedDateObj,
      coverImageUrl: spec.coverImageUrl,
      isDemo: false,
      createdBy: dcUser.id,
    });
    projectIdBySlug.set(spec.slug, projectId);

    // Status History
    await db.insert(s.projectStatusHistory).values({
      projectId,
      fromStatus: null,
      toStatus: spec.status,
      actorUserId: dcUser.id,
      actorRole: dcUser.role,
      reason: spec.statusRemark,
      reference: spec.approvalRef,
      createdAt: approvedDateObj,
    });

    // Primary Milestone matching official Sheet 2 progress
    await db.insert(s.milestone).values({
      projectId,
      title: spec.milestoneTitle,
      deliverable: spec.pendingAmountText,
      ownerOrganizationId: spec.agencyOrgId ?? null,
      dueDate: spec.sanctionDate,
      status:
        spec.status === 'COMPLETED'
          ? 'COMPLETED'
          : spec.status === 'DELAYED'
            ? 'DELAYED'
            : spec.status === 'IMPLEMENTATION'
              ? 'IN_PROGRESS'
              : 'NOT_STARTED',
      progressPercent: spec.progressPercent,
      completedAt: spec.status === 'COMPLETED' ? approvedDateObj : null,
      sortOrder: 1,
    });

    // Partnerships (Concept Note Section 5D: Funding + Implementing Agency mapping)
    if (spec.funderOrgId || spec.agencyOrgId) {
      const partnershipId = crypto.randomUUID();
      await db.insert(s.partnership).values({
        id: partnershipId,
        projectId,
        agreementReference: spec.approvalRef,
        effectiveDate: spec.sanctionDate,
        responsibilities: spec.statusRemark,
        reportingSchedule: 'QUARTERLY',
        status: spec.status === 'COMPLETED' ? 'COMPLETED' : 'ACTIVE',
        recordedBy: nodalUser.id,
        isDemo: false,
      });
      if (spec.funderOrgId) {
        await db.insert(s.partnershipParty).values({
          partnershipId,
          organizationId: spec.funderOrgId,
          partyRole: 'CSR_FUNDER',
        });
      }
      if (spec.agencyOrgId) {
        await db.insert(s.partnershipParty).values({
          partnershipId,
          organizationId: spec.agencyOrgId,
          partyRole: 'IMPLEMENTING_AGENCY',
        });
      }
    }

    // Financial Reports summing cleanly to Sheet 2 Totals (Estimate 10.24 Cr, Approved 5.72 Cr, Utilised 3.61 Cr)
    if (spec.committedAmount > 0 || spec.releasedAmount > 0 || spec.utilisedAmount > 0) {
      await db.insert(s.financialReport).values({
        projectId,
        organizationId: spec.funderOrgId,
        periodStart: spec.sanctionDate,
        periodEnd: '2026-11-17',
        csrCommitment: String(spec.committedAmount),
        fundsReleased: String(spec.releasedAmount),
        expenditureReported: String(spec.utilisedAmount),
        expenditureVerified: String(spec.utilisedAmount),
        otherSchemeName: spec.funderOrgId ? null : 'District CSR Interest Accrued Pool',
        status: spec.utilisedAmount > 0 ? 'VERIFIED' : 'SUBMITTED',
        submittedBy: nodalUser.id,
        reviewedBy: dcUser.id,
        reviewedAt: new Date('2026-11-17T00:00:00Z'),
        reviewComment: spec.statusRemark,
        isDemo: false,
      });
    }
    if (spec.secondaryInterestCreditShare && spec.funderOrgId) {
      const val = spec.secondaryInterestCreditShare;
      await db.insert(s.financialReport).values({
        projectId,
        organizationId: null,
        periodStart: spec.sanctionDate,
        periodEnd: '2026-11-17',
        csrCommitment: String(val),
        fundsReleased: String(val),
        expenditureReported: String(val),
        expenditureVerified: String(val),
        otherSchemeName: 'District CSR Interest Accrued Pool (Sheet 1 Sr. 9)',
        status: 'VERIFIED',
        submittedBy: nodalUser.id,
        reviewedBy: dcUser.id,
        reviewedAt: new Date('2026-11-17T00:00:00Z'),
        reviewComment: `₹${val.toLocaleString('en-IN')} supplemented from District CSR Accrued Interest Pool (co-funded alongside PVUNL share).`,
        isDemo: false,
      });
    }
  }

  // Verify portfolio sums match CSR-status.xlsx Sheet 2 exact totals
  const [{estSum, appSum}] = (
    await db.execute(sql`SELECT COALESCE(SUM(estimated_budget),0)::bigint AS "estSum", COALESCE(SUM(approved_budget),0)::bigint AS "appSum" FROM project`)
  ).rows as [{estSum: string; appSum: string}];
  const [{verSum}] = (
    await db.execute(sql`SELECT COALESCE(SUM(expenditure_verified),0)::bigint AS "verSum" FROM financial_report`)
  ).rows as [{verSum: string}];
  console.log(`Portfolio check -> Count=${projects.length}, Estimate=₹${Number(estSum).toLocaleString('en-IN')}, Approved=₹${Number(appSum).toLocaleString('en-IN')}, Utilised=₹${Number(verSum).toLocaleString('en-IN')}`);

  console.log('Inserting District CSR Nodal Bank Account Ledger (CSR-status.xlsx Sheet 1 + Interest Pool)...');
  const accountId = crypto.randomUUID();
  await db.insert(s.csrFundAccount).values({
    id: accountId,
    accountName: 'District CSR Fund Nodal Account — Collectorate, Ramgarh',
    bankName: 'District CSR Treasury / Nodal Bank Account',
    branchName: 'Ramgarh HQ',
    maskedAccountNumber: 'RAMGARH-CSR-NODAL',
    openingBalance: '0.00',
    openingBalanceDate: '2020-04-01',
    isActive: true,
    createdBy: dcUser.id,
  });

  // 7 Official Credit Entries from CSR-status.xlsx Sheet 1 (Total Credits = ₹6,69,34,133)
  const creditPvunlId = crypto.randomUUID();
  const creditCclAwcId = crypto.randomUUID();
  const creditCclMushroomId = crypto.randomUUID();
  const creditCclPondId = crypto.randomUUID();
  const creditCclTowerId = crypto.randomUUID();
  const creditDayalId = crypto.randomUUID();
  const creditInterestId = crypto.randomUUID();

  await db.insert(s.csrFundEntry).values([
    {
      id: creditPvunlId,
      accountId,
      entryType: 'COMPANY_RECEIPT',
      direction: 'CREDIT',
      amount: '20000000',
      transactionDate: '2021-06-22',
      bankReference: 'PVUNL-CSR-2021-2CR',
      sourceName: 'PVUNL (Patratu Vidyut Utpadan Nigam Ltd.)',
      organizationId: pvunlId,
      narration: 'CSR corpus received from PVUNL (₹2,00,00,000) originally mapped for Automatic Driving Testing Track; re-allocated across 4 sanctioned works (₹1,67,92,742) and ₹32,07,258 Sheet 1 spent.',
      createdBy: dcUser.id,
    },
    {
      id: creditCclAwcId,
      accountId,
      entryType: 'COMPANY_RECEIPT',
      direction: 'CREDIT',
      amount: '22500000',
      transactionDate: '2020-05-02',
      bankReference: 'CCL-CSR-AWC-157',
      sourceName: 'Central Coalfields Limited (CCL)',
      organizationId: cclId,
      narration: 'CSR grant received from CCL (₹2,25,00,000) for Renovation & Upgradation of 157 Model Anganwadi Centres (₹1,98,36,723 approved/released; ₹26,63,277 balance).',
      createdBy: dcUser.id,
    },
    {
      id: creditCclMushroomId,
      accountId,
      entryType: 'COMPANY_RECEIPT',
      direction: 'CREDIT',
      amount: '1500000',
      transactionDate: '2024-02-16',
      bankReference: 'CCL-276/Dev',
      sourceName: 'Central Coalfields Limited (CCL)',
      organizationId: cclId,
      narration: 'Part receipt from CCL (₹15,00,000 against ₹23,10,000 sanction) for Mushroom Cultivation Training through PD ATMA.',
      createdBy: dcUser.id,
    },
    {
      id: creditCclPondId,
      accountId,
      entryType: 'COMPANY_RECEIPT',
      direction: 'CREDIT',
      amount: '9569598',
      transactionDate: '2024-03-16',
      bankReference: 'CCL-97-F2/2023-24',
      sourceName: 'Central Coalfields Limited (CCL)',
      organizationId: cclId,
      narration: 'Receipt from CCL (₹95,69,598 against ₹96,97,520 sanction) for Renovation & Beautification of Bijulia Pond, Ramgarh.',
      createdBy: dcUser.id,
    },
    {
      id: creditCclTowerId,
      accountId,
      entryType: 'COMPANY_RECEIPT',
      direction: 'CREDIT',
      amount: '3121000',
      transactionDate: '2024-08-04',
      bankReference: 'CCL-579/Dev',
      sourceName: 'Central Coalfields Limited (CCL)',
      organizationId: cclId,
      narration: 'Initial CSR tranche received from CCL (₹31,21,000 against ₹1,56,04,170 sanction) for Barlanga Thana / Nemra Mobile Tower (BSNL subsequently installed tower from its own funds; balance unutilised).',
      createdBy: dcUser.id,
    },
    {
      id: creditDayalId,
      accountId,
      entryType: 'COMPANY_RECEIPT',
      direction: 'CREDIT',
      amount: '221000',
      transactionDate: '2026-09-30',
      bankReference: 'DAYAL-LTR-560',
      sourceName: 'Dayal Steels',
      organizationId: dayalId,
      narration: 'CSR receipt from Dayal Steels (₹2,21,000) for daily wages of cleaning staff at Nagar Parishad, Ramgarh (₹4,42,000 confirmation pending in Sheet 1).',
      createdBy: dcUser.id,
    },
    {
      id: creditInterestId,
      accountId,
      entryType: 'INTEREST_CREDIT',
      direction: 'CREDIT',
      amount: '10022535',
      transactionDate: '2026-07-01',
      bankReference: 'CSR-NODAL-INTEREST-POOL',
      sourceName: 'Interest Accrued in District CSR Account',
      narration: 'Accumulated bank interest on unutilised District CSR balances (₹1,00,22,535) allotted to Sidhu-Kanhu Stadium Sports Bank (₹53,38,650), Nagar Parishad Library (₹3,12,000), and Civil Court Audio System (₹43,71,885).',
      createdBy: dcUser.id,
    },
  ]);

  // Allocations & Releases helper
  const allocSpecs = [
    // PVUNL 5 allocations = exact ₹2,00,00,000
    {
      sourceId: creditPvunlId,
      slug: 'rajrappa-temple-254-temporary-shops',
      amount: 5222751,
      released: 0,
      ref: 'Ref: 5222751 (PVUNL #1)',
      date: '2026-06-02',
      purpose: "Construction of 254 Temporary Shops (8'×8') at Rajrappa Temple",
    },
    {
      sourceId: creditPvunlId,
      slug: 'disum-guru-atithishala-renovation-rajrappa',
      amount: 4525500,
      released: 0,
      ref: 'Ref: 332/जि०यो० (PVUNL #2)',
      date: '2026-07-07',
      purpose: 'Renovation of Disum Guru Atithishala, Rajrappa',
    },
    {
      sourceId: creditPvunlId,
      slug: 'civil-court-13-rooms-audio-system',
      amount: 4323191,
      released: 4323191,
      ref: 'Letter 627 (PVUNL Share)',
      date: '2026-11-02',
      purpose: 'PVUNL CSR share for audio system with mike in 13 Civil Court rooms, Ramgarh',
    },
    {
      sourceId: creditPvunlId,
      slug: 'collectorate-campus-garden-pathway',
      amount: 2721300,
      released: 0,
      ref: 'Letter 551 (PVUNL #4)',
      date: '2026-09-30',
      purpose: 'Development of Pathway in Collectorate Campus Garden in Ramgarh',
    },
    {
      sourceId: creditPvunlId,
      slug: 'automatic-driving-testing-track',
      amount: 3207258,
      released: 3207258,
      ref: 'PVUNL-SHEET1-SPENT',
      date: '2022-03-31',
      purpose: 'Expenditure recorded under original PVUNL head (Sheet 1 Spent: ₹32,07,258)',
    },
    // Interest Accrued 3 allocations = exact ₹1,00,22,535
    {
      sourceId: creditInterestId,
      slug: 'sidhu-kanhu-stadium-sports-bank',
      amount: 5338650,
      released: 0,
      ref: 'Ref: 376/जि०यो० (Interest #1)',
      date: '2026-07-20',
      purpose: 'Sports kits and sports material for Sports Bank at Sidhu-Kanhu Stadium, Ramgarh',
    },
    {
      sourceId: creditInterestId,
      slug: 'nagar-parishad-ramgarh-library',
      amount: 312000,
      released: 312000,
      ref: 'Ref: 403/जि०यो० (Interest #2)',
      date: '2026-07-21',
      purpose: 'Nagar Parishad, Ramgarh Library (Amount Disbursed)',
    },
    {
      sourceId: creditInterestId,
      slug: 'civil-court-13-rooms-audio-system',
      amount: 4371885,
      released: 4371885,
      ref: 'Letter 627 (Interest #3)',
      date: '2026-11-02',
      purpose: 'Accrued Interest balance share for audio system in 13 Civil Court rooms, Ramgarh',
    },
    // CCL allocations
    {
      sourceId: creditCclAwcId,
      slug: 'upgradation-157-model-awcs',
      amount: 19836723,
      released: 19836723,
      ref: 'CCL-AWC-RDSD-RELEASE',
      date: '2021-03-31',
      purpose: 'Release to DSWO / RDSD for 157 Model AWCs (₹3,19,139 pending with RDSD; ₹26,63,277 unallocated balance)',
    },
    {
      sourceId: creditCclMushroomId,
      slug: 'mushroom-cultivation-training',
      amount: 1500000,
      released: 1500000,
      ref: '276/Dev (CCL Release)',
      date: '2024-02-16',
      purpose: 'Phase 1 mushroom cultivation training implemented via PD ATMA (32 beneficiaries)',
    },
    {
      sourceId: creditCclPondId,
      slug: 'bijulia-pond-renovation-beautification',
      amount: 9569598,
      released: 2848519,
      ref: '97 F2/2023-24 (CCL Release)',
      date: '2024-03-16',
      purpose: 'Renovation & Beautification of Bijulia Pond (₹28.49 L released, ₹67.21 L reserved pending completion)',
    },
    // Dayal Steels allocation
    {
      sourceId: creditDayalId,
      slug: 'nagar-parishad-cleaning-staff-wages',
      amount: 221000,
      released: 221000,
      ref: 'Letter 560 (Dayal Steels)',
      date: '2026-09-30',
      purpose: 'Daily wages for cleaning staff, Nagar Parishad, Ramgarh (Amount Dispersed)',
    },
  ];

  for (const al of allocSpecs) {
    const allocId = crypto.randomUUID();
    const pid = projectIdBySlug.get(al.slug)!;
    await db.insert(s.csrFundAllocation).values({
      id: allocId,
      accountId,
      sourceEntryId: al.sourceId,
      projectId: pid,
      amount: String(al.amount),
      allocationReference: al.ref,
      allocationDate: al.date,
      purpose: al.purpose,
      status: 'ACTIVE',
      createdBy: dcUser.id,
    });
    if (al.released > 0) {
      const debitEntryId = crypto.randomUUID();
      await db.insert(s.csrFundEntry).values({
        id: debitEntryId,
        accountId,
        entryType: 'PROJECT_RELEASE',
        direction: 'DEBIT',
        amount: String(al.released),
        transactionDate: al.date,
        bankReference: al.ref,
        sourceName: 'District CSR Fund Release',
        projectId: pid,
        narration: al.purpose,
        createdBy: dcUser.id,
      });
      await db.insert(s.csrFundRelease).values({
        allocationId: allocId,
        ledgerEntryId: debitEntryId,
        instalmentNumber: 1,
        releaseDate: al.date,
        paymentReference: al.ref,
        remarks: al.purpose,
        createdBy: dcUser.id,
      });
    }
  }

  console.log('Inserting Impact Indicators grounded strictly in CSR-status.xlsx...');
  const indicatorSpecs = [
    {
      slug: 'upgradation-157-model-awcs',
      name: 'Anganwadi Centres Upgraded into Model AWCs',
      definition: 'Total Anganwadi Centres upgraded across Ramgarh with CCL CSR support (UC submitted).',
      unit: 'centres',
      baseline: 0,
      target: 157,
      actual: 157,
      periodStart: '2020-05-02',
      periodEnd: '2026-11-17',
      source: 'CSR-status.xlsx Sheet 2 (S.No. 6)',
    },
    {
      slug: 'rajrappa-temple-254-temporary-shops',
      name: "Temporary Shops (8'×8') Constructed at Rajrappa Temple",
      definition: 'Standardized vendor stalls constructed by Zila Parishad under PVUNL CSR allocation.',
      unit: 'shops',
      baseline: 0,
      target: 254,
      actual: 254,
      periodStart: '2026-06-02',
      periodEnd: '2026-11-17',
      source: 'CSR-status.xlsx Sheet 2 (S.No. 11)',
    },
    {
      slug: 'civil-court-13-rooms-audio-system',
      name: 'Civil Court Rooms Equipped with Audio & Mike System',
      definition: 'Court rooms at Civil Court Ramgarh upgraded under Letter No. 627.',
      unit: 'court rooms',
      baseline: 0,
      target: 13,
      actual: 13,
      periodStart: '2026-11-02',
      periodEnd: '2026-11-17',
      source: 'CSR-status.xlsx Sheet 2 (S.No. 13)',
    },
    {
      slug: 'bijulia-pond-renovation-beautification',
      name: 'Bijulia Pond Structural & Basement Completion',
      definition: 'Physical completion percentage reported in Sheet 1 & Sheet 2.',
      unit: 'percent',
      baseline: 0,
      target: 100,
      actual: 80,
      periodStart: '2024-03-16',
      periodEnd: '2026-11-17',
      source: 'CSR-status.xlsx Sheet 2 (S.No. 10)',
    },
    {
      slug: 'mushroom-cultivation-training',
      name: 'Farmers Trained in Mushroom Cultivation (Phase 1)',
      definition: 'Beneficiaries trained under PD ATMA in mining-affected areas.',
      unit: 'beneficiaries',
      baseline: 0,
      target: 32,
      actual: 32,
      periodStart: '2024-02-16',
      periodEnd: '2026-11-17',
      source: 'CSR-status.xlsx Sheet 1 (Sr. 4)',
    },
    {
      slug: 'strawberry-farming-10-hectare',
      name: 'Horticulture Area Planned for Strawberry Cultivation',
      definition: 'Sanctioned plantation coverage area under District Horticulture (Ref 630/जि०यो०).',
      unit: 'hectares',
      baseline: 0,
      target: 10,
      actual: 0,
      periodStart: '2026-11-04',
      periodEnd: '2026-11-17',
      source: 'CSR-status.xlsx Sheet 2 (S.No. 15)',
    },
  ];

  for (const ind of indicatorSpecs) {
    const indId = crypto.randomUUID();
    const pid = projectIdBySlug.get(ind.slug)!;
    await db.insert(s.impactIndicator).values({
      id: indId,
      projectId: pid,
      name: ind.name,
      definition: ind.definition,
      unit: ind.unit,
      baseline: String(ind.baseline),
      target: String(ind.target),
      methodology: 'Verified physical verification & PIA reporting recorded in District CSR Status register',
      frequency: 'QUARTERLY',
      source: ind.source,
    });
    await db.insert(s.impactObservation).values({
      indicatorId: indId,
      periodStart: ind.periodStart,
      periodEnd: ind.periodEnd,
      actualValue: String(ind.actual),
      measurementMethod: 'District CSR Cell review',
      evidenceSource: ind.source,
      reportedBy: nodalUser.id,
      reviewedBy: dcUser.id,
      reviewStatus: 'ACCEPTED',
      isDemo: false,
    });
  }

  console.log('Seeding official gallery, awards, news, and success stories...');
  await seedPortalContent(db, adminUser.id);

  console.log('Done! Official CSR-status.xlsx & Concept Note data imported cleanly.');
  await close();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
