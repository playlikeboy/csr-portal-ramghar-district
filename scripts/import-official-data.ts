/**
 * Replaces transactional project, fund ledger, and content data with the verified
 * Ramgarh District CSR workbook (`public/documents/PsuNonPSUWiseReport_filled.xlsx`)
 * while preserving system user credentials, district blocks, and RBAC tables.
 *
 * Usage: npm run db:import-official
 */
import 'dotenv/config';
import {eq, inArray, sql} from 'drizzle-orm';
import * as s from '../src/server/db/schema';
import {connect} from './db-client';
import {ensurePartnerLogins} from './ensure-partner-logins';
import {seedPortalContent} from './seed-portal-content';

const KEEP_EMAILS = [
  'shaswatraj3@gmail.com',
  'admin@demo.ramgarh-csr.in',
  'authority@demo.ramgarh-csr.in',
  'nodal@demo.ramgarh-csr.in',
  'pvunl@demo.ramgarh-csr.in',
  'ccl@demo.ramgarh-csr.in',
  'dayal@demo.ramgarh-csr.in',
] as const;

const BLOCK_DEFS = [
  ['Ramgarh', 'रामगढ़', 23.633, 85.516],
  ['Patratu', 'पतरातू', 23.668, 85.287],
  ['Gola', 'गोला', 23.506, 85.683],
  ['Mandu', 'मांडू', 23.795, 85.468],
  ['Chitarpur', 'चितरपुर', 23.574, 85.645],
  ['Dulmi', 'दुलमी', 23.57, 85.78],
] as const;

function fyFromDate(iso: string | null | undefined, fallback = '2026-27'): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return fallback;
  const year = Number(iso.slice(0, 4));
  const month = Number(iso.slice(5, 7));
  const start = month >= 4 ? year : year - 1;
  return `${start}-${String((start + 1) % 100).padStart(2, '0')}`;
}

async function main() {
  const {db, close} = connect();
  try {
    console.log('1. Cleaning transactional CSR tables while preserving active user logins, blocks & RBAC...');
    await db.execute(sql`TRUNCATE TABLE
      gallery_item, award_entry, news_item, success_story,
      csr_fund_submission, csr_fund_release, csr_fund_allocation, csr_fund_reconciliation, csr_fund_entry, csr_fund_account,
      impact_observation, impact_indicator, financial_report, progress_update, milestone,
      partnership_party, partnership, interest_activity, partner_interest, project_bookmark,
      project_review, project_status_history, document, project, organization_member,
      notification, audit_event, contact_message, rate_limit
      RESTART IDENTITY CASCADE`);

    await db.execute(sql`UPDATE "user" SET department_id = NULL, organization_id = NULL`);
    await db.execute(sql`DELETE FROM organization`);
    await db.execute(sql`DELETE FROM department`);

    const allUsers = await db.select({id: s.user.id, email: s.user.email, role: s.user.role}).from(s.user);
    const keepSet = new Set<string>(KEEP_EMAILS);
    const dropIds = allUsers.filter((u) => !keepSet.has(u.email.toLowerCase())).map((u) => u.id);
    if (dropIds.length > 0) {
      await db.delete(s.user).where(inArray(s.user.id, dropIds));
    }

    const keptUsers = await db.select({id: s.user.id, email: s.user.email, role: s.user.role}).from(s.user);
    const byRole = (r: s.Role) => keptUsers.find((u) => u.role === r)?.id;
    const nodalUserId = byRole('DISTRICT_CSR_NODAL_OFFICER') ?? byRole('SYSTEM_ADMIN') ?? keptUsers[0]?.id ?? null;
    const authorityUserId = byRole('COMPETENT_AUTHORITY') ?? nodalUserId;
    const adminUserId = byRole('SYSTEM_ADMIN') ?? nodalUserId;

    // Ensure district + 6 blocks exist
    let blockRows = await db.select().from(s.administrativeUnit);
    let districtRow = blockRows.find((r) => r.unitType === 'DISTRICT');
    if (!districtRow) {
      const districtId = crypto.randomUUID();
      await db.insert(s.administrativeUnit).values({
        id: districtId,
        unitType: 'DISTRICT',
        name: 'Ramgarh',
        nameHi: 'रामगढ़',
        centroidLat: 23.63,
        centroidLng: 85.51,
        isVerified: true,
        source: 'District Administration, Ramgarh',
      });
      blockRows = await db.select().from(s.administrativeUnit);
      districtRow = blockRows.find((r) => r.id === districtId)!;
    }
    const blocks: Record<string, string> = {};
    const blockCoords: Record<string, [number, number]> = {};
    for (const [name, nameHi, lat, lng] of BLOCK_DEFS) {
      const found = blockRows.find((r) => r.unitType === 'BLOCK' && r.name.toLowerCase() === name.toLowerCase());
      if (found) {
        blocks[name] = found.id;
        blockCoords[name] = [found.centroidLat ?? lat, found.centroidLng ?? lng];
      } else {
        const id = crypto.randomUUID();
        await db.insert(s.administrativeUnit).values({
          id,
          unitType: 'BLOCK',
          name,
          nameHi,
          parentId: districtRow.id,
          centroidLat: lat,
          centroidLng: lng,
          isVerified: true,
          source: 'ramgarh.nic.in',
        });
        blocks[name] = id;
        blockCoords[name] = [lat, lng];
      }
    }

    // Production system settings
    for (const setting of [
      {key: 'demo_mode', value: false, description: 'Show illustrative demo banner (false for live official district dataset).'},
      {key: 'milestone_due_soon_days', value: 14, description: 'Days ahead to flag milestones as due soon.'},
      {
        key: 'public_disclaimer',
        value: 'Official CSR project and fund records reconciled from PsuNonPSUWiseReport_filled.xlsx and District CSR Cell, Ramgarh.',
        description: 'Optional public footer note.',
      },
    ]) {
      const [existing] = await db.select().from(s.systemSetting).where(eq(s.systemSetting.key, setting.key));
      if (existing) {
        await db.update(s.systemSetting).set({value: setting.value, description: setting.description}).where(eq(s.systemSetting.key, setting.key));
      } else {
        await db.insert(s.systemSetting).values(setting);
      }
    }

    console.log('2. Inserting 10 official Implementing Agencies / Departments (PsuNonPSUWiseReport_filled.xlsx Sheet2)...');
    const deptDefs = [
      ['ZP', 'Zila Parishad, Ramgarh', 'Zila Parishad', 'District Panchayati Raj body executing civil works, school upgrades, temple shops, and community assets.'],
      ['ATMA', 'Project Director, ATMA (PD ATMA)', 'PD ATMA', 'Agricultural Technology Management Agency implementing farm & mushroom livelihood initiatives.'],
      ['BCD', 'Building Construction Division, Ramgarh', 'Building Construction Division', 'Public works building division overseeing Collectorate campus & public structure works.'],
      ['HORT', 'District Horticulture Office, Ramgarh', 'District Horticulture', 'Horticulture & high-value crop promotion across Ramgarh district.'],
      ['DPO', 'District Planning Office (DPO), Ramgarh', 'DPO', 'District Planning Office coordinating district welfare schemes & e-mobility distribution.'],
      ['NDC', 'Nazarath Deputy Collectorate (NDC), Ramgarh', 'NDC', 'Nazarath section overseeing Collectorate, court complex & district establishment infrastructure.'],
      ['DSO', 'District Sports Office, Ramgarh', 'District Sports Officer', 'District youth & sports office managing Sidhu-Kanhu Stadium and district sports banks.'],
      ['NP', 'Nagar Parishad, Ramgarh', 'Nagar Parishad', 'Urban local body managing municipal library, civic services, and sanitation workforce.'],
      ['SELF', 'Self Implemented by CSR Agency', 'Self Implemented (CSR)', 'Direct corporate CSR implementation coordinated with JSLPS, ALIMCO, and District CSR Cell.'],
      ['CS', 'Office of the Civil Surgeon, Ramgarh', 'Civil Surgeon', 'District health administration overseeing Sadar Hospital medical equipment & healthcare delivery.'],
    ] as const;

    const depts: Record<string, string> = {};
    for (const [code, name, shortName, description] of deptDefs) {
      const id = crypto.randomUUID();
      depts[code] = id;
      await db.insert(s.department).values({
        id,
        officialCode: code,
        name,
        shortName,
        description,
        active: true,
      });
    }

    console.log('3. Inserting CSR Partner Organizations (sheet1 PSU & Non-PSU breakdown)...');
    const pvunlId = crypto.randomUUID();
    const cclId = crypto.randomUUID();
    const dayalId = crypto.randomUUID();
    const now = new Date();

    await db.insert(s.organization).values([
      {
        id: pvunlId,
        kind: 'CORPORATE',
        organizationType: 'PSU',
        legalName: 'Patratu Vidyut Utpadan Nigam Limited (PVUNL)',
        displayName: 'PVUNL',
        registeredAddress: 'Patratu, District Ramgarh, Jharkhand',
        website: 'https://www.pvunl.co.in',
        csrContactName: 'PVUNL CSR Cell',
        csrContactEmail: 'pvunl@demo.ramgarh-csr.in',
        sectorsOfInterest: ['EDUCATION', 'LIVELIHOODS', 'WATER_SANITATION', 'RURAL_DEVELOPMENT'],
        blockPreferences: ['Patratu', 'Chitarpur', 'Ramgarh', 'Mandu'],
        annualCsrProgramme: 'PSU Power Generation CSR partner supporting school science labs, Rajrappa shops & Atithishala, community toilets, Collectorate pathway, Civil Court audio, Project Hunar & ALIMCO.',
        experienceSummary: 'PSU CSR partner — ₹2,00,00,000 transferred to District CSR Account plus direct/agreement CSR works across Ramgarh.',
        verificationStatus: 'VERIFIED',
        verificationSource: 'PsuNonPSUWiseReport_filled.xlsx (sheet1 & Sheet2)',
        verifiedAt: now,
        verifiedBy: authorityUserId,
        isDemo: false,
      },
      {
        id: cclId,
        kind: 'CORPORATE',
        organizationType: 'PSU',
        legalName: 'Central Coalfields Limited (CCL)',
        displayName: 'CCL',
        registeredAddress: 'Darbhanga House, Ranchi / Ramgarh Command Area, Jharkhand',
        website: 'https://www.centralcoalfields.in',
        csrContactName: 'CCL CSR Nodal Desk',
        csrContactEmail: 'ccl@demo.ramgarh-csr.in',
        sectorsOfInterest: ['WOMEN_EMPOWERMENT', 'HEALTHCARE', 'ENVIRONMENT', 'LIVELIHOODS'],
        blockPreferences: ['Ramgarh', 'Patratu', 'Mandu', 'Gola', 'Chitarpur', 'Dulmi'],
        annualCsrProgramme: 'Coal India Maharatna subsidiary supporting 157 Anganwadi Centres renovation, Bijulia Pond beautification, Sadar Hospital medical equipment, and Patratu mushroom cultivation.',
        experienceSummary: 'PSU CSR partner — ₹3,66,90,598 transferred to District CSR Account plus Sadar Hospital equipment support.',
        verificationStatus: 'VERIFIED',
        verificationSource: 'PsuNonPSUWiseReport_filled.xlsx (sheet1 & Sheet2)',
        verifiedAt: now,
        verifiedBy: authorityUserId,
        isDemo: false,
      },
      {
        id: dayalId,
        kind: 'CORPORATE',
        organizationType: 'CORPORATE',
        legalName: 'Dayal Steels',
        displayName: 'Dayal Steels (Non-PSU)',
        registeredAddress: 'Ramgarh Industrial Belt, District Ramgarh, Jharkhand',
        csrContactName: 'Dayal Steels CSR Desk',
        csrContactEmail: 'dayal@demo.ramgarh-csr.in',
        sectorsOfInterest: ['WATER_SANITATION'],
        blockPreferences: ['Ramgarh'],
        annualCsrProgramme: 'Non-PSU corporate partner funding monthly recurring daily wages for 20 sanitation staff under Nagar Parishad Ramgarh (₹26.52 L total commitment; ₹4.42 L remitted for 2 months).',
        experienceSummary: 'Non-PSU CSR partner — ₹4,42,000 transferred to District CSR Account toward Nagar Parishad sanitation wages.',
        verificationStatus: 'VERIFIED',
        verificationSource: 'PsuNonPSUWiseReport_filled.xlsx (sheet1 & Sheet2)',
        verifiedAt: now,
        verifiedBy: authorityUserId,
        isDemo: false,
      },
    ]);

    await ensurePartnerLogins(db, {pvunlId, cclId, dayalId});
    console.log('4. Ensured PVUNL, CCL & Dayal Steels logins.');

    type Spec = {
      sno: number;
      slug: string;
      ref: string;
      title: string;
      piaKey: keyof typeof depts;
      block: (typeof BLOCK_DEFS)[number][0];
      locationDesc: string;
      sector: s.Sector;
      subsector: string;
      companyKey: 'PVUNL' | 'CCL' | 'Dayal' | 'INTEREST' | 'PVUNL_INTEREST' | 'NOT_MAPPED';
      estimated: number;
      approved: number;
      approvalDate: string | null;
      startDate: string | null;
      completionDate: string | null;
      status: s.ProjectStatus;
      beneficiaries: number | null;
      beneficiaryDef: string | null;
      need: string;
      intervention: string;
      description: string;
      coverImage: string;
      milestoneTitle: string;
      milestonePct: number;
      milestoneStatus: (typeof s.milestoneStatusEnum.enumValues)[number];
      fin?: {commit: number; released: number; reported: number; verified: number; orgId: string | null; remarks?: string};
      allocations?: Array<{source: 'PVUNL' | 'CCL' | 'Dayal' | 'INTEREST'; amount: number; released: number; ref: string; date: string; releaseDate?: string; purpose: string}>;
      jitter: [number, number];
      sensitive?: boolean;
    };

    const specs: Spec[] = [
      {
        sno: 1,
        slug: 'science-lab-mining-areas',
        ref: '73 F2/2023-24',
        title: 'Upgradation of Science Labs - 4 High Schools',
        piaKey: 'ZP',
        block: 'Patratu',
        locationDesc: 'Patratu & Mandu Blocks (S.S. High School Patratu; KGBV Patratu; Janta HS Chainpur, Mandu; Topa, Pindra, Mandu)',
        sector: 'EDUCATION',
        subsector: 'Education',
        companyKey: 'PVUNL',
        estimated: 2691733,
        approved: 2679496,
        approvalDate: '2024-02-17',
        startDate: '2024-06-25',
        completionDate: '2024-06-20',
        status: 'COMPLETED',
        beneficiaries: 600,
        beneficiaryDef: '600 high-school students across 4 government schools (Sheet2)',
        need: 'Government high schools in Patratu and Mandu blocks required modernised practical science laboratories for secondary students.',
        intervention: 'Upgradation of physics, chemistry and biology laboratories across S.S. High School Patratu, KGBV Patratu, Janta High School Chainpur (Mandu), and Topa Pindra (Mandu) via Zila Parishad under PVUNL CSR.',
        description: 'Schools covered: S.S. High School Patratu; KGBV Patratu; Janta High School Chainpur, Mandu; Topa, Pindra, Mandu. Agreement dated 17.02.2024 (Ref 73 F2/2023-24); ₹26,79,496 sanctioned against ₹26,91,733 estimate.',
        coverImage: '/illustrations/city/school.svg',
        milestoneTitle: '4 High School Science Labs Upgraded & Completed',
        milestonePct: 100,
        milestoneStatus: 'COMPLETED',
        fin: {commit: 2679496, released: 2679496, reported: 2679496, verified: 2679496, orgId: pvunlId},
        jitter: [0.008, -0.012],
        sensitive: true,
      },
      {
        sno: 2,
        slug: 'bijulia-pond-renovation-beautification',
        ref: '97 F2/2023-24',
        title: 'Renovation & Beautification of Bijulia Pond, Ramgarh',
        piaKey: 'ZP',
        block: 'Ramgarh',
        locationDesc: 'Bijulia Pond, Ramgarh Block',
        sector: 'ENVIRONMENT',
        subsector: 'Basic Infrastructure',
        companyKey: 'CCL',
        estimated: 9697520,
        approved: 9569598,
        approvalDate: '2024-03-16',
        startDate: '2024-03-16',
        completionDate: null,
        status: 'IMPLEMENTATION',
        beneficiaries: null,
        beneficiaryDef: null,
        need: 'Bijulia Pond in Ramgarh required structural desilting, ghat restoration, embankment strengthening and civic beautification.',
        intervention: 'Waterbody restoration, civil ghats, fencing, pathways and public waterfront beautification executed by Zila Parishad with CCL CSR support.',
        description: '88% work done. Agreement / Ref 97 F2/2023-24 dated 16.03.2024; Estimated Cost ₹96,97,520, Sanctioned ₹95,69,598 from CCL.',
        coverImage: '/illustrations/badges/water.svg',
        milestoneTitle: 'Pond Desilting, Retaining Wall & Waterfront Finishing (88% done)',
        milestonePct: 88,
        milestoneStatus: 'IN_PROGRESS',
        fin: {commit: 9569598, released: 0, reported: 0, verified: 0, orgId: cclId},
        allocations: [{source: 'CCL', amount: 9569598, released: 0, ref: '97 F2/2023-24', date: '2024-03-16', purpose: 'Renovation & Beautification of Bijulia Pond, Ramgarh (88% work done)'}],
        jitter: [0.012, 0.008],
      },
      {
        sno: 3,
        slug: 'mushroom-cultivation-training',
        ref: '276/Dev',
        title: 'Mushroom Cultivation in Patratu Block',
        piaKey: 'ATMA',
        block: 'Patratu',
        locationDesc: 'Patratu Block (District Ramgarh)',
        sector: 'LIVELIHOODS',
        subsector: 'Livelihood',
        companyKey: 'CCL',
        estimated: 2310000,
        approved: 2310000,
        approvalDate: '2024-02-16',
        startDate: null,
        completionDate: null,
        status: 'IMPLEMENTATION',
        beneficiaries: 32,
        beneficiaryDef: '32 trained mushroom cultivation beneficiaries (Sheet2)',
        need: 'Rural households and SHG growers in Patratu Block needed alternative sustainable income through controlled mushroom farming.',
        intervention: 'Training, spawn/input kits and mushroom cultivation units executed by PD ATMA under CCL CSR sanction.',
        description: 'Date of approval taken from Agreement Ref. & Date (276/Dev, 16.02.2024). ₹7,30,590 utilised against ₹23,10,000 sanctioned; new block requested for expansion.',
        coverImage: '/illustrations/nature/wheat.svg',
        milestoneTitle: '32 Growers Trained (₹7,30,590 utilised; new block requested)',
        milestonePct: 32,
        milestoneStatus: 'IN_PROGRESS',
        fin: {commit: 2310000, released: 730590, reported: 730590, verified: 730590, orgId: cclId},
        allocations: [{source: 'CCL', amount: 2310000, released: 730590, ref: '276/Dev', date: '2024-02-16', releaseDate: '2024-02-16', purpose: 'Mushroom Cultivation in Patratu Block (₹7,30,590 utilised)'}],
        jitter: [-0.015, 0.01],
      },
      {
        sno: 4,
        slug: 'rajrappa-temple-254-temporary-shops',
        ref: '5222751',
        title: 'Construction of 254 Temporary Shops at Rajrappa Temple',
        piaKey: 'ZP',
        block: 'Chitarpur',
        locationDesc: 'Rajrappa Temple Precinct, Chitarpur Block',
        sector: 'LIVELIHOODS',
        subsector: 'Agriculture',
        companyKey: 'PVUNL',
        estimated: 5222751,
        approved: 5222751,
        approvalDate: '2026-06-02',
        startDate: '2026-06-02',
        completionDate: '2026-09-26',
        status: 'COMPLETED',
        beneficiaries: null,
        beneficiaryDef: null,
        need: 'Unplanned roadside stalls around Rajrappa Temple needed organized weather-safe commercial stalls for local vendors and pilgrims.',
        intervention: 'Construction of 254 temporary shops at Rajrappa Temple precinct by Zila Parishad under PVUNL CSR.',
        description: 'Completed 26.09.2026 (Ref 5222751 dt. 02.06.2026). Sent to CO Chitarpur for verification (2nd time). Reference matches sanctioned amount ₹52,22,751.',
        coverImage: '/illustrations/nature/growth-scene.svg',
        milestoneTitle: '254 Temporary Shops Constructed & Sent to CO Chitarpur for Verification',
        milestonePct: 100,
        milestoneStatus: 'COMPLETED',
        fin: {commit: 5222751, released: 5222751, reported: 5222751, verified: 5222751, orgId: pvunlId},
        allocations: [{source: 'PVUNL', amount: 5222751, released: 5222751, ref: '5222751', date: '2026-06-02', releaseDate: '2026-09-26', purpose: 'Construction of 254 Temporary Shops at Rajrappa Temple'}],
        jitter: [0.006, 0.011],
      },
      {
        sno: 5,
        slug: 'disum-guru-atithishala-renovation-rajrappa',
        ref: '332/जि०यो०',
        title: 'Renovation of Disum Guru Atithishala, Rajrappa',
        piaKey: 'ZP',
        block: 'Chitarpur',
        locationDesc: 'Disum Guru Atithishala, Rajrappa, Chitarpur Block',
        sector: 'RURAL_DEVELOPMENT',
        subsector: 'Basic Infrastructure',
        companyKey: 'PVUNL',
        estimated: 4525500,
        approved: 4525500,
        approvalDate: '2026-07-07',
        startDate: '2026-07-07',
        completionDate: '2026-12-12',
        status: 'COMPLETED',
        beneficiaries: null,
        beneficiaryDef: null,
        need: 'Public guest house facilities at Rajrappa required structural, roofing, sanitation and visitor utility renovation.',
        intervention: 'Complete renovation of Disum Guru Atithishala, Rajrappa by Zila Parishad using PVUNL CSR funds.',
        description: 'Completed 12.12.2026 under Ref 332/जि०यो० (07.07.2026). Requisition sent on 18.12.2026. Block Chitarpur inferred from Rajrappa location.',
        coverImage: '/illustrations/badges/water.svg',
        milestoneTitle: 'Disum Guru Atithishala Renovation Completed (Requisition sent 18.12.2026)',
        milestonePct: 100,
        milestoneStatus: 'COMPLETED',
        fin: {commit: 4525500, released: 4525500, reported: 4525500, verified: 4525500, orgId: pvunlId},
        allocations: [{source: 'PVUNL', amount: 4525500, released: 4525500, ref: '332/जि०यो०', date: '2026-07-07', releaseDate: '2026-12-12', purpose: 'Renovation of Disum Guru Atithishala, Rajrappa'}],
        jitter: [-0.009, 0.014],
      },
      {
        sno: 6,
        slug: 'collectorate-campus-garden-pathway',
        ref: '551/जि०यो०',
        title: 'Development of Pathway in Collectorate Campus',
        piaKey: 'BCD',
        block: 'Ramgarh',
        locationDesc: 'District Collectorate Campus, Ramgarh Block',
        sector: 'RURAL_DEVELOPMENT',
        subsector: 'Basic Infrastructure',
        companyKey: 'PVUNL',
        estimated: 4997400,
        approved: 4997400,
        approvalDate: '2026-12-18',
        startDate: null,
        completionDate: null,
        status: 'PARTNERSHIP_FORMALIZED',
        beneficiaries: null,
        beneficiaryDef: null,
        need: 'Pedestrian walkways and campus circulation routes in District Collectorate Campus needed paved accessible development.',
        intervention: 'Development of paved pathways across Collectorate Campus executed by Building Construction Division.',
        description: 'Revised DPR (new SOR) sent to DC for A.A. Total sanctioned ₹49,97,400: PVUNL mapped for ₹27,21,300; remaining ₹22,76,100 not yet mapped to any fund. (Ref 551/जि०यो०, 18.12.2026).',
        coverImage: '/illustrations/nature/trees.svg',
        milestoneTitle: 'Revised DPR (new SOR) sent to DC for A.A. (PVUNL ₹27.21 L mapped)',
        milestonePct: 0,
        milestoneStatus: 'NOT_STARTED',
        fin: {commit: 2721300, released: 0, reported: 0, verified: 0, orgId: pvunlId},
        allocations: [{source: 'PVUNL', amount: 2721300, released: 0, ref: '551/जि०यो०', date: '2026-12-18', purpose: 'PVUNL CSR share for Collectorate Campus Pathway (₹22,76,100 gap unmapped)'}],
        jitter: [-0.012, -0.008],
      },
      {
        sno: 7,
        slug: 'strawberry-farming-10-hectare',
        ref: '630/जि०यो०',
        title: 'Strawberry Farming in 10 hectare Land',
        piaKey: 'HORT',
        block: 'Ramgarh',
        locationDesc: 'Ramgarh District (District Horticulture — Block unspecified in sheet)',
        sector: 'LIVELIHOODS',
        subsector: 'Agriculture',
        companyKey: 'NOT_MAPPED',
        estimated: 2500000,
        approved: 2500000,
        approvalDate: '2026-11-04',
        startDate: null,
        completionDate: null,
        status: 'PUBLISHED',
        beneficiaries: null,
        beneficiaryDef: null,
        need: 'Smallholder growers benefit from high-value strawberry cultivation across 10 hectares to boost seasonal farm incomes.',
        intervention: '10-hectare strawberry planting material, drip/mulching support and horticulture extension by District Horticulture Office.',
        description: 'Sowing done. Sanctioned ₹25,00,000 under Ref 630/जि०यो० (04.11.2026). Currently not mapped to any CSR fund — open for CSR partner adoption.',
        coverImage: '/illustrations/nature/wheat.svg',
        milestoneTitle: 'Sowing completed; awaiting CSR fund mapping (₹25,00,000)',
        milestonePct: 25,
        milestoneStatus: 'IN_PROGRESS',
        jitter: [0.02, -0.015],
      },
      {
        sno: 8,
        slug: 'mandu-old-building-demolition',
        ref: '692/जि०यो०',
        title: 'Demolition of Old Building, Mandu',
        piaKey: 'BCD',
        block: 'Mandu',
        locationDesc: 'Mandu Block Campus, Ramgarh',
        sector: 'RURAL_DEVELOPMENT',
        subsector: 'Basic Infrastructure',
        companyKey: 'NOT_MAPPED',
        estimated: 883500,
        approved: 883500,
        approvalDate: '2026-12-07',
        startDate: null,
        completionDate: null,
        status: 'PUBLISHED',
        beneficiaries: null,
        beneficiaryDef: null,
        need: 'Dilapidated old government structure in Mandu posed structural safety hazards and blocked redevelopment of civic space.',
        intervention: 'Safe dismantling, debris clearance and site preparation by Building Construction Division.',
        description: 'Tender Process underway under Ref 692/जि०यो० (07.12.2026). Estimated/Sanctioned ₹8,83,500; not mapped to any CSR fund yet.',
        coverImage: '/illustrations/nature/growth-scene.svg',
        milestoneTitle: 'Tender process underway (Not mapped to any fund)',
        milestonePct: 0,
        milestoneStatus: 'NOT_STARTED',
        jitter: [0.011, 0.013],
      },
      {
        sno: 9,
        slug: 'battery-3wheeler-electric-scooty',
        ref: '661/जि०यो०',
        title: 'Battery-Operated 3-Wheeler Electric Scooty',
        piaKey: 'DPO',
        block: 'Ramgarh',
        locationDesc: 'All Blocks, District Ramgarh',
        sector: 'RURAL_DEVELOPMENT',
        subsector: 'Social Welfare',
        companyKey: 'NOT_MAPPED',
        estimated: 473010,
        approved: 473010,
        approvalDate: '2026-11-28',
        startDate: '2026-11-28',
        completionDate: null,
        status: 'COMPLETED',
        beneficiaries: null,
        beneficiaryDef: null,
        need: 'Divyangjan / vulnerable beneficiaries across Ramgarh required accessible battery-operated 3-wheeler mobility support.',
        intervention: 'Procurement and distribution of battery-operated 3-wheeler electric scooties across all blocks via DPO.',
        description: 'Distribution done (Ref 661/जि०यो०, 28.11.2026, ₹4,73,010). Not mapped to any CSR fund; funds requested from CSR companies.',
        coverImage: '/illustrations/nature/houses.svg',
        milestoneTitle: 'Scooty distribution completed (Funds requested from CSR companies)',
        milestonePct: 100,
        milestoneStatus: 'COMPLETED',
        jitter: [-0.018, 0.009],
      },
      {
        sno: 10,
        slug: 'civil-court-13-rooms-audio-system',
        ref: 'Letter no 627',
        title: 'Audio System with Mike in 13 Court Rooms',
        piaKey: 'NDC',
        block: 'Ramgarh',
        locationDesc: 'Civil Court Complex, Ramgarh Block',
        sector: 'RURAL_DEVELOPMENT',
        subsector: 'Basic Infrastructure',
        companyKey: 'PVUNL_INTEREST',
        estimated: 8695076,
        approved: 8695076,
        approvalDate: '2026-10-30',
        startDate: null,
        completionDate: null,
        status: 'PARTNERSHIP_FORMALIZED',
        beneficiaries: null,
        beneficiaryDef: null,
        need: 'Courtroom proceedings across 13 rooms in Civil Court Ramgarh required reliable PA microphones and audio amplification.',
        intervention: 'Supply and installation of digital microphone and audio system across 13 courtrooms executed by NDC Ramgarh.',
        description: 'Amount disbursed (Letter no 627, 30.10.2026). Co-funded via PVUNL CSR (₹43,23,191) + District CSR Account Interest Pool (₹43,71,885) = ₹86,95,076.',
        coverImage: '/illustrations/nature/houses.svg',
        milestoneTitle: 'Funds disbursed (₹86,95,076) — Courtroom audio installation sanctioned',
        milestonePct: 50,
        milestoneStatus: 'IN_PROGRESS',
        fin: {commit: 8695076, released: 8695076, reported: 0, verified: 0, orgId: pvunlId},
        allocations: [
          {source: 'PVUNL', amount: 4323191, released: 4323191, ref: 'Letter no 627 (PVUNL)', date: '2026-10-30', releaseDate: '2026-10-30', purpose: 'PVUNL share — Audio System with Mike in 13 Court Rooms'},
          {source: 'INTEREST', amount: 4371885, released: 4371885, ref: 'Letter no 627 (Interest)', date: '2026-10-30', releaseDate: '2026-10-30', purpose: 'Accrued interest share — Audio System with Mike in 13 Court Rooms'},
        ],
        jitter: [0.005, -0.019],
      },
      {
        sno: 11,
        slug: 'sidhu-kanhu-stadium-sports-bank',
        ref: '376/जि०यो०',
        title: 'Sports Kits & Sports Material, Sidhu-Kanhu Stadium',
        piaKey: 'DSO',
        block: 'Ramgarh',
        locationDesc: 'Sidhu-Kanhu Stadium (All Blocks Coverage), Ramgarh',
        sector: 'SPORTS',
        subsector: 'Sports',
        companyKey: 'INTEREST',
        estimated: 3200000,
        approved: 3200000,
        approvalDate: '2026-07-28',
        startDate: null,
        completionDate: null,
        status: 'PARTNERSHIP_FORMALIZED',
        beneficiaries: null,
        beneficiaryDef: null,
        need: 'District young athletes lacked institutional access to multi-discipline sports kits and tournament equipment.',
        intervention: 'Procurement of sports kits and athletic equipment for Sidhu-Kanhu Stadium Sports Bank via District Sports Officer.',
        description: 'Sanctioned ₹32,00,000 from District CSR Account Interest Pool (Ref 376/जि०यो०, 28.07.2026). Initiation note: Tender in process.',
        coverImage: '/illustrations/badges/people.svg',
        milestoneTitle: 'Tender in process (₹32,00,000 sanctioned from CSR account interest)',
        milestonePct: 10,
        milestoneStatus: 'IN_PROGRESS',
        allocations: [{source: 'INTEREST', amount: 3200000, released: 0, ref: '376/जि०यो०', date: '2026-07-28', purpose: 'Sports Kits & Sports Material, Sidhu-Kanhu Stadium (CSR Interest Pool)'}],
        jitter: [-0.022, 0.018],
      },
      {
        sno: 12,
        slug: 'collectorate-building-outer-painting',
        ref: '738/जि०यो०',
        title: 'Repair & Outer Painting, Collectorate Building',
        piaKey: 'BCD',
        block: 'Ramgarh',
        locationDesc: 'District Collectorate Building, Ramgarh Block',
        sector: 'RURAL_DEVELOPMENT',
        subsector: 'Basic Infrastructure',
        companyKey: 'NOT_MAPPED',
        estimated: 4827500,
        approved: 4827500,
        approvalDate: '2026-12-18',
        startDate: null,
        completionDate: null,
        status: 'PUBLISHED',
        beneficiaries: null,
        beneficiaryDef: null,
        need: 'District Collectorate facade required structural plaster repairs and weatherproof exterior painting.',
        intervention: 'Exterior structural repair and protective painting executed by Building Construction Division.',
        description: 'Sanctioned ₹48,27,500 under Ref 738/जि०यो० (18.12.2026). Currently not mapped to any CSR fund — open for corporate adoption.',
        coverImage: '/illustrations/nature/houses.svg',
        milestoneTitle: 'Sanctioned — Awaiting CSR fund mapping (₹48,27,500)',
        milestonePct: 0,
        milestoneStatus: 'NOT_STARTED',
        jitter: [0.021, 0.012],
      },
      {
        sno: 13,
        slug: 'nagar-parishad-staff-wages',
        ref: 'Letter no 560',
        title: 'Daily Wages for 20 Staff of Nagar Parishad',
        piaKey: 'NP',
        block: 'Ramgarh',
        locationDesc: 'Nagar Parishad Urban Area (All Municipal Wards), Ramgarh',
        sector: 'WATER_SANITATION',
        subsector: 'Sanitation',
        companyKey: 'Dayal',
        estimated: 2652000,
        approved: 2652000,
        approvalDate: '2026-09-30',
        startDate: '2026-09-30',
        completionDate: null,
        status: 'IMPLEMENTATION',
        beneficiaries: 20,
        beneficiaryDef: '20 sanitation staff of Nagar Parishad receiving monthly CSR wage support (Sheet2)',
        need: 'Municipal cleanliness operations across Nagar Parishad Ramgarh wards require sustained manpower funding.',
        intervention: 'Monthly recurring daily-wage support for 20 sanitation workers under Nagar Parishad Ramgarh funded by Dayal Steels (Non-PSU).',
        description: 'Ongoing, paid monthly (Letter no 560, 30.09.2026). Sanctioned ₹26,52,000; monthly recurring paid for 2 months (₹4,42,000 transferred/disbursed via Dayal Steels).',
        coverImage: '/illustrations/badges/water.svg',
        milestoneTitle: 'Ongoing monthly wages for 20 staff (2 months paid — ₹4,42,000)',
        milestonePct: 17,
        milestoneStatus: 'IN_PROGRESS',
        fin: {commit: 2652000, released: 442000, reported: 442000, verified: 442000, orgId: dayalId},
        allocations: [{source: 'Dayal', amount: 442000, released: 442000, ref: 'Letter no 560', date: '2026-09-30', releaseDate: '2026-10-30', purpose: '2 months daily wages paid for 20 Nagar Parishad sanitation staff'}],
        jitter: [-0.004, -0.025],
      },
      {
        sno: 14,
        slug: 'project-hunar-skill-training',
        ref: 'CSR-PVUNL-HUNAR',
        title: 'Project Hunar (Skill Training)',
        piaKey: 'SELF',
        block: 'Ramgarh',
        locationDesc: 'All Blocks, District Ramgarh (Self Implemented by PVUNL)',
        sector: 'LIVELIHOODS',
        subsector: 'Livelihood',
        companyKey: 'PVUNL',
        estimated: 5000000,
        approved: 5000000,
        approvalDate: null,
        startDate: null,
        completionDate: null,
        status: 'IMPLEMENTATION',
        beneficiaries: null,
        beneficiaryDef: null,
        need: 'Unemployed rural youth across Ramgarh blocks need industry-aligned skill training and counselling.',
        intervention: 'Direct-funded skill development batches implemented by PVUNL in coordination with JSLPS candidate counselling.',
        description: 'Self Implemented by CSR Agency (PVUNL), Ref "_". Directly funded (₹50,00,000). 1st batch ongoing; 2nd batch list shared with JSLPS for counselling.',
        coverImage: '/illustrations/city/school.svg',
        milestoneTitle: '1st batch ongoing; 2nd batch candidate list shared with JSLPS',
        milestonePct: 45,
        milestoneStatus: 'IN_PROGRESS',
        fin: {commit: 5000000, released: 0, reported: 0, verified: 0, orgId: pvunlId},
        jitter: [0.028, -0.006],
      },
      {
        sno: 15,
        slug: 'assistive-devices-alimco',
        ref: 'CSR-PVUNL-ALIMCO',
        title: 'Assistive Devices Distribution (ALIMCO)',
        piaKey: 'SELF',
        block: 'Ramgarh',
        locationDesc: 'All Blocks, District Ramgarh (Self Implemented by PVUNL)',
        sector: 'RURAL_DEVELOPMENT',
        subsector: 'Social Welfare',
        companyKey: 'PVUNL',
        estimated: 5000000,
        approved: 5000000,
        approvalDate: null,
        startDate: null,
        completionDate: null,
        status: 'IMPLEMENTATION',
        beneficiaries: null,
        beneficiaryDef: null,
        need: 'Persons with disabilities (PwDs) across Ramgarh blocks require assistive aids and mobility appliances.',
        intervention: 'Direct CSR distribution of ALIMCO assistive devices and appliances in phased camps across Ramgarh.',
        description: 'Self Implemented by CSR Agency (PVUNL), Ref "_". Directly funded (₹50,00,000). 1st phase distributed; rest scheduled in upcoming phase.',
        coverImage: '/illustrations/city/hospital.svg',
        milestoneTitle: '1st phase assistive devices distributed; phase 2 upcoming',
        milestonePct: 50,
        milestoneStatus: 'IN_PROGRESS',
        fin: {commit: 5000000, released: 0, reported: 0, verified: 0, orgId: pvunlId},
        jitter: [-0.026, -0.011],
      },
      {
        sno: 16,
        slug: 'community-toilets-patratu',
        ref: 'CSR-PVUNL-TOILETS',
        title: 'Community Toilets - Renovation, Operation & Maintenance',
        piaKey: 'ZP',
        block: 'Patratu',
        locationDesc: 'Patratu Block, District Ramgarh',
        sector: 'WATER_SANITATION',
        subsector: 'Basic Infrastructure',
        companyKey: 'PVUNL',
        estimated: 3207258,
        approved: 3207258,
        approvalDate: '2025-11-14',
        startDate: '2025-11-14',
        completionDate: '2025-11-14',
        status: 'COMPLETED',
        beneficiaries: null,
        beneficiaryDef: null,
        need: 'Public community sanitation complexes in Patratu required structural renovation and sustained O&M readiness.',
        intervention: 'Renovation, operation and maintenance of community toilets in Patratu executed by Zila Parishad with PVUNL CSR.',
        description: 'Completed 14.11.2025. ₹32,07,258 spent under PVUNL CSR (sanctioned figure matched to verified spend as separate sanction order was not listed in sheet).',
        coverImage: '/illustrations/nature/growth-scene.svg',
        milestoneTitle: 'Community toilets renovated & expenditure ₹32,07,258 completed',
        milestonePct: 100,
        milestoneStatus: 'COMPLETED',
        fin: {commit: 3207258, released: 3207258, reported: 3207258, verified: 3207258, orgId: pvunlId},
        allocations: [{source: 'PVUNL', amount: 3207258, released: 3207258, ref: 'PVUNL-PATRATU-CT', date: '2025-11-14', releaseDate: '2025-11-14', purpose: 'Community Toilets Renovation, O&M in Patratu'}],
        jitter: [0.019, 0.016],
      },
      {
        sno: 17,
        slug: 'upgradation-157-model-awcs',
        ref: 'CSR-CCL-157-AWC',
        title: 'Renovation of 157 Anganwadi Centres',
        piaKey: 'ZP',
        block: 'Ramgarh',
        locationDesc: 'All Blocks, District Ramgarh (157 Centres)',
        sector: 'WOMEN_EMPOWERMENT',
        subsector: 'Women & Child Dev.',
        companyKey: 'CCL',
        estimated: 22500000,
        approved: 22500000,
        approvalDate: '2020-06-11',
        startDate: '2020-06-11',
        completionDate: '2025-11-14',
        status: 'COMPLETED',
        beneficiaries: null,
        beneficiaryDef: null,
        need: '157 Anganwadi Centres across Ramgarh needed comprehensive civil renovation for early childhood care & maternal nutrition.',
        intervention: 'District-wide renovation of 157 Anganwadi Centres implemented by Zila Parishad with CCL CSR funding.',
        description: 'Sanctioned 11.06.2020, Completed 14.11.2025. ₹1,98,36,723 of ₹2,25,00,000 spent; ₹3,19,139 pending reconciliation with RDSD.',
        coverImage: '/illustrations/city/hospital.svg',
        milestoneTitle: '157 Anganwadi Centres renovated (₹1,98,36,723 spent; ₹3,19,139 pending RDSD)',
        milestonePct: 100,
        milestoneStatus: 'COMPLETED',
        fin: {commit: 22500000, released: 19836723, reported: 19836723, verified: 19836723, orgId: cclId},
        allocations: [{source: 'CCL', amount: 22500000, released: 19836723, ref: 'CCL-AWC-157', date: '2020-06-11', releaseDate: '2025-11-14', purpose: 'Renovation of 157 Anganwadi Centres across Ramgarh'}],
        jitter: [-0.011, 0.022],
      },
      {
        sno: 18,
        slug: 'nagar-parishad-ramgarh-library',
        ref: '403/जि०यो०',
        title: 'Library, Nagar Parishad Ramgarh',
        piaKey: 'NP',
        block: 'Ramgarh',
        locationDesc: 'Nagar Parishad Ramgarh Block',
        sector: 'EDUCATION',
        subsector: 'Education',
        companyKey: 'INTEREST',
        estimated: 312000,
        approved: 312000,
        approvalDate: '2026-07-28',
        startDate: null,
        completionDate: null,
        status: 'PARTNERSHIP_FORMALIZED',
        beneficiaries: null,
        beneficiaryDef: null,
        need: 'Municipal students and readers in Ramgarh town required public library furnishing and reading resources.',
        intervention: 'Upgradation and resource support for Nagar Parishad Ramgarh Library funded from accumulated CSR account interest.',
        description: 'Sanctioned ₹3,12,000 under Ref 403/जि०यो० (28.07.2026). Estimated cost was blank in Sheet2 (aligned to sanctioned ₹3,12,000). Funded from accumulated CSR interest.',
        coverImage: '/illustrations/nature/houses.svg',
        milestoneTitle: 'Sanctioned from accumulated CSR interest (₹3,12,000)',
        milestonePct: 0,
        milestoneStatus: 'NOT_STARTED',
        allocations: [{source: 'INTEREST', amount: 312000, released: 0, ref: '403/जि०यो०', date: '2026-07-28', purpose: 'Library, Nagar Parishad Ramgarh (CSR Interest Pool)'}],
        jitter: [0.014, -0.021],
        sensitive: true,
      },
      {
        sno: 19,
        slug: 'sadar-hospital-medical-equipment',
        ref: 'Letter no 415',
        title: 'Distribution of Medical Equipment at Sadar Hospital',
        piaKey: 'CS',
        block: 'Ramgarh',
        locationDesc: 'Sadar Hospital (All Blocks Catchment), Ramgarh',
        sector: 'HEALTHCARE',
        subsector: 'Health',
        companyKey: 'CCL',
        estimated: 5110000,
        approved: 5110000,
        approvalDate: '2024-03-27',
        startDate: '2024-03-27',
        completionDate: '2026-05-25',
        status: 'COMPLETED',
        beneficiaries: null,
        beneficiaryDef: null,
        need: 'Sadar Hospital Ramgarh serving all six blocks needed upgraded diagnostic and patient-care medical equipment.',
        intervention: 'Procurement and installation of hospital medical equipment overseen by the Office of the Civil Surgeon under CCL CSR.',
        description: 'Letter no 415 (27.03.2024), Completed 25.05.2026. Sanctioned ₹51,10,000 via CCL CSR (Estimated cost was blank in Sheet2; aligned to sanctioned amount).',
        coverImage: '/illustrations/city/hospital.svg',
        milestoneTitle: 'Medical equipment distributed & commissioned at Sadar Hospital',
        milestonePct: 100,
        milestoneStatus: 'COMPLETED',
        fin: {commit: 5110000, released: 5110000, reported: 5110000, verified: 5110000, orgId: cclId},
        jitter: [0.002, 0.025],
        sensitive: true,
      },
    ];

    console.log('5. Inserting District CSR Nodal Bank Account Ledger (sheet1 + Sheet2 Interest Pool)...');
    const accountId = crypto.randomUUID();
    await db.insert(s.csrFundAccount).values({
      id: accountId,
      accountName: 'District CSR Nodal Account — Ramgarh',
      bankName: 'Bank of India',
      branchName: 'Ramgarh Main Branch',
      maskedAccountNumber: 'XXXX-CSR-NODAL',
      openingBalance: '0',
      openingBalanceDate: '2020-04-01',
      isActive: true,
      createdBy: nodalUserId,
    });

    const entryIds: Record<'PVUNL' | 'CCL' | 'Dayal' | 'INTEREST', string> = {
      PVUNL: crypto.randomUUID(),
      CCL: crypto.randomUUID(),
      Dayal: crypto.randomUUID(),
      INTEREST: crypto.randomUUID(),
    };

    const ledgerCredits: Array<typeof s.csrFundEntry.$inferInsert> = [
      {
        id: entryIds.PVUNL,
        accountId,
        entryType: 'COMPANY_RECEIPT',
        direction: 'CREDIT',
        amount: '20000000',
        transactionDate: '2026-12-18',
        bankReference: 'PSU-CSR-PVUNL-01',
        sourceName: 'Patratu Vidyut Utpadan Nigam Limited (PVUNL)',
        organizationId: pvunlId,
        narration: 'PSU CSR transfer received in District CSR Account from PVUNL (PsuNonPSUWiseReport_filled.xlsx sheet1 Sr. 1; mapped cleanly across Rajrappa Shops ₹52.23 L, Disum Guru ₹45.26 L, Collectorate Pathway ₹27.21 L, Civil Court Audio ₹43.23 L & Community Toilets ₹32.07 L).',
        createdBy: nodalUserId,
      },
      {
        id: entryIds.CCL,
        accountId,
        entryType: 'COMPANY_RECEIPT',
        direction: 'CREDIT',
        amount: '36690598',
        transactionDate: '2026-12-18',
        bankReference: 'PSU-CSR-CCL-02',
        sourceName: 'Central Coalfields Limited (CCL)',
        organizationId: cclId,
        narration: 'PSU CSR transfer received in District CSR Account from CCL (PsuNonPSUWiseReport_filled.xlsx sheet1 Sr. 2; mapped across 157 AWCs ₹2.25 Cr, Bijulia Pond ₹95.70 L & Mushroom Cultivation ₹23.10 L, with ₹23.11 L unallocated balance).',
        createdBy: nodalUserId,
      },
      {
        id: entryIds.Dayal,
        accountId,
        entryType: 'COMPANY_RECEIPT',
        direction: 'CREDIT',
        amount: '442000',
        transactionDate: '2026-12-18',
        bankReference: 'NONPSU-CSR-DAYAL-03',
        sourceName: 'Dayal Steels',
        organizationId: dayalId,
        narration: 'Non-PSU CSR transfer received in District CSR Account from Dayal Steel (PsuNonPSUWiseReport_filled.xlsx sheet1 Sr. 3; mapped & paid for 2 months of daily wages for 20 Nagar Parishad sanitation staff).',
        createdBy: nodalUserId,
      },
      {
        id: entryIds.INTEREST,
        accountId,
        entryType: 'INTEREST_CREDIT',
        direction: 'CREDIT',
        amount: '7883885',
        transactionDate: '2026-12-18',
        bankReference: 'INT-POOL-2026-27',
        sourceName: 'District CSR Account Accrued Interest Pool',
        organizationId: null,
        narration: 'CSR Account Interest Pool matched strictly to Sheet2 interest-funded sanctions: Civil Court Audio (₹43,71,885), Sidhu-Kanhu Stadium Sports Kits (₹32,00,000), and Library Nagar Parishad Ramgarh (₹3,12,000).',
        createdBy: nodalUserId,
      },
    ];
    await db.insert(s.csrFundEntry).values(ledgerCredits);

    console.log('6. Inserting 19 official projects, partnerships, milestones, financial reports & fund allocations...');
    let totalEst = 0;
    let totalSanc = 0;
    let totalVerified = 0;
    let totalReleased = 0;
    const projectIds: Record<string, string> = {};

    for (const sp of specs) {
      const pid = crypto.randomUUID();
      projectIds[sp.slug] = pid;
      totalEst += sp.estimated;
      totalSanc += sp.approved;

      const [baseLat, baseLng] = blockCoords[sp.block] ?? [23.633, 85.516];
      const fy = fyFromDate(sp.approvalDate ?? sp.completionDate ?? '2026-12-01', '2026-27');
      const approvedTs = sp.approvalDate ? new Date(`${sp.approvalDate}T00:00:00Z`) : null;
      const publishedTs = new Date(`${(sp.approvalDate ?? '2026-12-01')}T00:00:00Z`);

      await db.insert(s.project).values({
        id: pid,
        referenceNumber: sp.ref === '_' ? `RGH-CSR-2026-${String(sp.sno).padStart(2, '0')}` : sp.ref,
        slug: sp.slug,
        title: sp.title,
        sector: sp.sector,
        subsector: sp.subsector,
        departmentId: depts[sp.piaKey],
        needStatement: sp.need,
        objectives: `Deliver "${sp.title}" through ${deptDefs.find((d) => d[0] === sp.piaKey)![2]} (${sp.locationDesc}).`,
        proposedIntervention: sp.intervention,
        description: sp.description,
        blockId: blocks[sp.block],
        locationDescription: sp.locationDesc,
        latitude: baseLat + sp.jitter[0],
        longitude: baseLng + sp.jitter[1],
        isLocationSensitive: Boolean(sp.sensitive),
        targetBeneficiaries: sp.beneficiaries,
        beneficiaryDefinition: sp.beneficiaryDef,
        beneficiaryMethodology: sp.beneficiaries ? 'As recorded in PsuNonPSUWiseReport_filled.xlsx Sheet2.' : null,
        estimatedBudget: String(sp.estimated),
        approvedBudget: String(sp.approved),
        estimateDate: sp.approvalDate,
        startDate: sp.startDate,
        expectedCompletionDate: sp.completionDate,
        readinessStatus: 'SITE_READY',
        status: sp.status,
        financialYear: fy,
        isHistorical: fy < '2026-27',
        sanctionLetterDate: sp.approvalDate,
        approvalReference: sp.ref === '_' ? null : sp.ref,
        approvedAt: approvedTs,
        approvedBy: approvedTs ? authorityUserId : null,
        publishedAt: publishedTs,
        coverImageUrl: sp.coverImage,
        isDemo: false,
        createdBy: nodalUserId,
      });

      const statusChain: s.ProjectStatus[] =
        sp.status === 'COMPLETED'
          ? ['PUBLISHED', 'PARTNERSHIP_FORMALIZED', 'IMPLEMENTATION', 'COMPLETED']
          : sp.status === 'IMPLEMENTATION'
            ? ['PUBLISHED', 'PARTNERSHIP_FORMALIZED', 'IMPLEMENTATION']
            : sp.status === 'PARTNERSHIP_FORMALIZED'
              ? ['PUBLISHED', 'PARTNERSHIP_FORMALIZED']
              : ['PUBLISHED'];

      let prevStatus: s.ProjectStatus | null = null;
      for (const st of statusChain) {
        await db.insert(s.projectStatusHistory).values({
          projectId: pid,
          fromStatus: prevStatus,
          toStatus: st,
          actorUserId: st === 'PARTNERSHIP_FORMALIZED' ? authorityUserId : nodalUserId,
          actorRole: st === 'PARTNERSHIP_FORMALIZED' ? 'COMPETENT_AUTHORITY' : 'DISTRICT_CSR_NODAL_OFFICER',
          reason: `Official workbook stage recorded (${sp.subsector} · ${sp.status}).`,
          reference: sp.ref === '_' ? null : sp.ref,
          createdAt: publishedTs,
        });
        prevStatus = st;
      }

      await db.insert(s.milestone).values({
        id: crypto.randomUUID(),
        projectId: pid,
        title: sp.milestoneTitle,
        deliverable: sp.description,
        dueDate: sp.completionDate ?? sp.approvalDate ?? '2027-03-31',
        status: sp.milestoneStatus,
        progressPercent: sp.milestonePct,
        completedAt: sp.status === 'COMPLETED' ? new Date(`${(sp.completionDate ?? '2026-12-18')}T00:00:00Z`) : null,
        sortOrder: 1,
      });

      if (sp.fin?.orgId) {
        const partId = crypto.randomUUID();
        await db.insert(s.partnership).values({
          id: partId,
          projectId: pid,
          agreementReference: sp.ref === '_' ? `MOU-${sp.slug.slice(0, 14).toUpperCase()}` : sp.ref,
          effectiveDate: sp.approvalDate ?? '2026-04-01',
          endDate: sp.completionDate ?? null,
          responsibilities: `CSR Funder: ${sp.companyKey}; PIA: ${deptDefs.find((d) => d[0] === sp.piaKey)![2]}.`,
          status: sp.status === 'COMPLETED' ? 'COMPLETED' : 'ACTIVE',
          recordedBy: nodalUserId,
          isDemo: false,
        });
        await db.insert(s.partnershipParty).values({
          partnershipId: partId,
          organizationId: sp.fin.orgId,
          partyRole: 'CSR_FUNDER',
        });

        await db.insert(s.financialReport).values({
          id: crypto.randomUUID(),
          projectId: pid,
          organizationId: sp.fin.orgId,
          periodStart: sp.startDate ?? sp.approvalDate ?? '2026-04-01',
          periodEnd: sp.completionDate ?? '2026-12-18',
          csrCommitment: String(sp.fin.commit),
          fundsReleased: String(sp.fin.released),
          expenditureReported: String(sp.fin.reported),
          expenditureVerified: String(sp.fin.verified),
          status: sp.fin.verified > 0 ? 'VERIFIED' : 'SUBMITTED',
          submittedBy: nodalUserId,
          reviewedBy: sp.fin.verified > 0 ? nodalUserId : null,
          reviewedAt: sp.fin.verified > 0 ? now : null,
          isDemo: false,
        });
        totalVerified += sp.fin.verified;
      }

      if (sp.allocations) {
        for (const al of sp.allocations) {
          const allocId = crypto.randomUUID();
          await db.insert(s.csrFundAllocation).values({
            id: allocId,
            accountId,
            sourceEntryId: entryIds[al.source],
            projectId: pid,
            amount: String(al.amount),
            allocationReference: al.ref,
            allocationDate: al.date,
            purpose: al.purpose,
            status: 'ACTIVE',
            createdBy: nodalUserId,
          });
          if (al.released > 0) {
            const relEntryId = crypto.randomUUID();
            await db.insert(s.csrFundEntry).values({
              id: relEntryId,
              accountId,
              entryType: 'PROJECT_RELEASE',
              direction: 'DEBIT',
              amount: String(al.released),
              transactionDate: al.releaseDate ?? al.date,
              bankReference: `REL-${al.ref}`,
              sourceName: 'District CSR Fund Release',
              projectId: pid,
              narration: al.purpose,
              createdBy: nodalUserId,
            });
            await db.insert(s.csrFundRelease).values({
              id: crypto.randomUUID(),
              allocationId: allocId,
              ledgerEntryId: relEntryId,
              instalmentNumber: 1,
              releaseDate: al.releaseDate ?? al.date,
              paymentReference: `PAY-${al.ref}`,
              remarks: al.purpose,
              createdBy: nodalUserId,
            });
            totalReleased += al.released;
          }
        }
      }
    }

    // Reconcile ledger balance cleanly against computed closing balance (65,016,483 - totalReleased)
    const closingLedger = 65016483 - totalReleased;
    await db.insert(s.csrFundReconciliation).values({
      id: crypto.randomUUID(),
      accountId,
      statementDate: '2026-12-18',
      statementClosingBalance: String(closingLedger),
      ledgerBalance: String(closingLedger),
      variance: '0',
      statementReference: 'PsuNonPSUWiseReport_filled.xlsx',
      notes: 'Reconciled against sheet1 transfers (₹5,71,32,598) + Sheet2 CSR account interest pool (₹78,83,885) less District Account releases.',
      reconciledBy: nodalUserId,
    });

    console.log('7. Inserting verified Impact Indicators (Sheet2)...');
    const indicators: Array<{
      projectSlug: string;
      name: string;
      unit: string;
      baseline: string;
      target: string;
      actual: string;
      source: string;
      start: string;
      end: string;
    }> = [
      {
        projectSlug: 'upgradation-157-model-awcs',
        name: 'Anganwadi Centres Renovated',
        unit: 'centres',
        baseline: '0',
        target: '157',
        actual: '157',
        source: 'PsuNonPSUWiseReport_filled.xlsx Sheet2 (S.No. 17)',
        start: '2020-06-11',
        end: '2025-11-14',
      },
      {
        projectSlug: 'rajrappa-temple-254-temporary-shops',
        name: 'Organized Temporary Temple Shops Built',
        unit: 'shops',
        baseline: '0',
        target: '254',
        actual: '254',
        source: 'PsuNonPSUWiseReport_filled.xlsx Sheet2 (S.No. 4)',
        start: '2026-06-02',
        end: '2026-09-26',
      },
      {
        projectSlug: 'civil-court-13-rooms-audio-system',
        name: 'Civil Court Rooms Equipped with Audio & Mike',
        unit: 'courtrooms',
        baseline: '0',
        target: '13',
        actual: '13',
        source: 'PsuNonPSUWiseReport_filled.xlsx Sheet2 (S.No. 10)',
        start: '2026-10-30',
        end: '2026-10-30',
      },
      {
        projectSlug: 'science-lab-mining-areas',
        name: 'High School Students Benefiting from Upgraded Science Labs',
        unit: 'students',
        baseline: '0',
        target: '600',
        actual: '600',
        source: 'PsuNonPSUWiseReport_filled.xlsx Sheet2 (S.No. 1)',
        start: '2024-02-17',
        end: '2024-06-20',
      },
      {
        projectSlug: 'bijulia-pond-renovation-beautification',
        name: 'Bijulia Pond Structural Renovation Completion',
        unit: 'percent',
        baseline: '0',
        target: '100',
        actual: '88',
        source: 'PsuNonPSUWiseReport_filled.xlsx Sheet2 (S.No. 2)',
        start: '2024-03-16',
        end: '2026-12-18',
      },
      {
        projectSlug: 'mushroom-cultivation-training',
        name: 'Patratu Block Farmers Trained in Mushroom Cultivation',
        unit: 'farmers',
        baseline: '0',
        target: '32',
        actual: '32',
        source: 'PsuNonPSUWiseReport_filled.xlsx Sheet2 (S.No. 3)',
        start: '2024-02-16',
        end: '2026-12-18',
      },
      {
        projectSlug: 'nagar-parishad-staff-wages',
        name: 'Nagar Parishad Sanitation Staff Supported Monthly',
        unit: 'staff',
        baseline: '0',
        target: '20',
        actual: '20',
        source: 'PsuNonPSUWiseReport_filled.xlsx Sheet2 (S.No. 13)',
        start: '2026-09-30',
        end: '2026-11-30',
      },
    ];

    for (const ind of indicators) {
      const pid = projectIds[ind.projectSlug];
      if (!pid) continue;
      const iid = crypto.randomUUID();
      await db.insert(s.impactIndicator).values({
        id: iid,
        projectId: pid,
        name: ind.name,
        definition: `${ind.name} measured per official CSR monitoring register.`,
        unit: ind.unit,
        baseline: ind.baseline,
        target: ind.target,
        methodology: 'Physical verification and PIA reporting (PsuNonPSUWiseReport_filled.xlsx).',
        frequency: 'QUARTERLY',
        source: ind.source,
      });
      await db.insert(s.impactObservation).values({
        id: crypto.randomUUID(),
        indicatorId: iid,
        periodStart: ind.start,
        periodEnd: ind.end,
        actualValue: ind.actual,
        measurementMethod: 'PIA completion / field progress register',
        evidenceSource: ind.source,
        reportedBy: nodalUserId,
        reviewedBy: authorityUserId,
        reviewStatus: 'ACCEPTED',
        isDemo: false,
      });
    }

    console.log('8. Seeding matching official Gallery, Awards, News & Success Stories...');
    await seedPortalContent(db, adminUserId ?? undefined);

    console.log(
      `Done! Imported 19 official projects (Est ₹${totalEst.toLocaleString('en-IN')}, Sanctioned ₹${totalSanc.toLocaleString('en-IN')}, Verified Utilised ₹${totalVerified.toLocaleString('en-IN')}, District Ledger Releases ₹${totalReleased.toLocaleString('en-IN')}, Ledger Closing ₹${closingLedger.toLocaleString('en-IN')}).`,
    );
  } finally {
    await close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
