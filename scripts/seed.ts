/**
 * Repeatable demo seed.  Usage:  npm run db:seed   (add --reset to wipe demo data first)
 *
 * EVERYTHING created here is ILLUSTRATIVE DEMO DATA — NOT A VERIFIED DISTRICT RECORD.
 * Organizations are fictional. Amounts, beneficiaries and progress are invented for demonstration.
 * Block names come from the district's official website; centroids are approximate and unverified.
 *
 * Demo accounts share SEED_DEMO_PASSWORD (default below). Never run this against a production database.
 */
import 'dotenv/config';
import {Pool, neonConfig} from '@neondatabase/serverless';
import {drizzle} from 'drizzle-orm/neon-serverless';
import {sql} from 'drizzle-orm';
import ws from 'ws';
import * as s from '../src/server/db/schema';
import {hashPassword} from '../src/server/password';
import {ROLE_PERMISSIONS, PERMISSIONS, ROLE_LABELS} from '../src/server/rbac';

neonConfig.webSocketConstructor = ws;

const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL;
if (!url) throw new Error('DATABASE_URL is not set');
if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEMO_SEED !== 'true') {
  throw new Error('Refusing to seed demo data with NODE_ENV=production. Set ALLOW_DEMO_SEED=true for a demo environment.');
}
const DEMO_PASSWORD = process.env.SEED_DEMO_PASSWORD ?? 'Ramgarh@Demo2026';

const pool = new Pool({connectionString: url});
const db = drizzle(pool, {schema: s});
const uuid = () => crypto.randomUUID();
const d = (offsetDays: number) => {
  const x = new Date();
  x.setDate(x.getDate() + offsetDays);
  return x.toISOString().slice(0, 10);
};
const ago = (days: number) => new Date(Date.now() - days * 86400000);

async function reset() {
  console.log('Resetting all application data…');
  await db.execute(sql`TRUNCATE TABLE
    impact_observation, impact_indicator, financial_report, progress_update, milestone,
    partnership_party, partnership, interest_activity, partner_interest, project_bookmark,
    project_review, project_status_history, document, project, organization_member,
    notification, audit_event, contact_message, session, account, verification, rate_limit,
    role_permission, permission, role_definition, system_setting
    RESTART IDENTITY CASCADE`);
  await db.execute(sql`UPDATE "user" SET department_id = NULL, organization_id = NULL`);
  await db.execute(sql`DELETE FROM "user"`);
  await db.execute(sql`DELETE FROM organization`);
  await db.execute(sql`DELETE FROM department`);
  await db.execute(sql`DELETE FROM administrative_unit`);
}

async function main() {
  const [{n}] = (await db.execute(sql`SELECT count(*)::int AS n FROM project`)).rows as [{n: number}];
  if (n > 0 && !process.argv.includes('--reset')) {
    console.log(`Database already has ${n} projects. Run with --reset to recreate demo data.`);
    return;
  }
  if (process.argv.includes('--reset')) await reset();

  /* RBAC registry (mirror of src/server/rbac.ts) */
  await db.insert(s.role).values(s.ROLES.map((k) => ({key: k, label: ROLE_LABELS[k].label, description: ROLE_LABELS[k].description})));
  await db.insert(s.permission).values(Object.entries(PERMISSIONS).map(([key, description]) => ({key, description})));
  await db.insert(s.rolePermission).values(s.ROLES.flatMap((r) => ROLE_PERMISSIONS[r].map((p) => ({role: r, permission: p}))));

  /* Geography — six blocks per the district's official website. Centroids approximate, unverified. */
  const districtId = uuid();
  await db.insert(s.administrativeUnit).values({id: districtId, unitType: 'DISTRICT', name: 'Ramgarh', nameHi: 'रामगढ़', centroidLat: 23.63, centroidLng: 85.51, isVerified: false, source: 'District name: official website. Centroid approximate.'});
  const blockDefs = [
    ['Ramgarh', 'रामगढ़', 23.633, 85.516],
    ['Patratu', 'पतरातू', 23.668, 85.287],
    ['Gola', 'गोला', 23.506, 85.683],
    ['Mandu', 'मांडू', 23.795, 85.468],
    ['Chitarpur', 'चितरपुर', 23.574, 85.645],
    ['Dulmi', 'दुलमी', 23.57, 85.78],
  ] as const;
  const blocks: Record<string, string> = {};
  for (const [name, nameHi, lat, lng] of blockDefs) {
    const id = uuid();
    blocks[name] = id;
    await db.insert(s.administrativeUnit).values({id, unitType: 'BLOCK', name, nameHi, parentId: districtId, centroidLat: lat, centroidLng: lng, isVerified: false, source: 'Block list: ramgarh.nic.in. Centroid approximate — replace with verified district GIS data.'});
  }

  /* Departments (illustrative selection for the pilot) */
  const deptDefs = [
    ['EDU', 'Education Department', 'Education'],
    ['HLT', 'Health, Medical Education & Family Welfare', 'Health'],
    ['DWS', 'Drinking Water & Sanitation Department', 'Water'],
    ['RDD', 'Rural Development Department', 'Rural Dev.'],
    ['WCD', 'Women, Child Development & Social Security', 'WCD'],
    ['SKL', 'Skill Development', 'Skills'],
    ['FOR', 'Forest, Environment & Climate Change', 'Forest'],
    ['SPT', 'Sports & Youth Affairs', 'Sports'],
  ] as const;
  const depts: Record<string, string> = {};
  for (const [code, name, shortName] of deptDefs) {
    const id = uuid();
    depts[code] = id;
    await db.insert(s.department).values({id, officialCode: `DEMO-${code}`, name, shortName, description: 'Illustrative department record for the pilot demonstration.'});
  }

  /* Organizations — all fictional */
  const orgs: Record<string, string> = {};
  const orgDefs: Array<[string, typeof s.organization.$inferInsert]> = [
    ['damodar', {kind: 'CORPORATE', organizationType: 'CORPORATE', legalName: 'Damodar Valley Steelworks Ltd (Demo)', displayName: 'Damodar Valley Steelworks', cin: 'U00000JH2001DEMO01', website: 'https://example.org/damodar', sectorsOfInterest: ['EDUCATION', 'HEALTHCARE', 'WATER_SANITATION'], blockPreferences: ['Ramgarh', 'Patratu'], annualCsrProgramme: 'Indicative focus on school infrastructure and primary health (illustrative).', verificationStatus: 'VERIFIED', verificationSource: 'Demo: MCA master data check (simulated)', verifiedAt: ago(40), csrContactName: 'Ananya Rao', csrContactEmail: 'csr@damodar.example'}],
    ['chotanagpur', {kind: 'CORPORATE', organizationType: 'PSU', legalName: 'Chotanagpur Power Generation Corp (Demo)', displayName: 'Chotanagpur Power', cin: 'U00000JH1999DEMO02', website: 'https://example.org/cpgc', sectorsOfInterest: ['ENVIRONMENT', 'LIVELIHOODS', 'SPORTS'], blockPreferences: ['Patratu', 'Mandu'], verificationStatus: 'VERIFIED', verificationSource: 'Demo: MCA master data check (simulated)', verifiedAt: ago(55), csrContactName: 'Vikram Sinha', csrContactEmail: 'csr@cpgc.example'}],
    ['koyla', {kind: 'CORPORATE', organizationType: 'CORPORATE', legalName: 'Koyla Minerals & Logistics Pvt Ltd (Demo)', displayName: 'Koyla Minerals', cin: 'U00000JH2010DEMO03', sectorsOfInterest: ['NUTRITION', 'WOMEN_EMPOWERMENT', 'HEALTHCARE'], blockPreferences: ['Gola', 'Chitarpur', 'Dulmi'], verificationStatus: 'IN_REVIEW', csrContactName: 'Rahul Mehta', csrContactEmail: 'csr@koyla.example'}],
    ['sahyog', {kind: 'IMPLEMENTING_AGENCY', organizationType: 'NGO', legalName: 'Sahyog Gramin Vikas Samiti (Demo)', displayName: 'Sahyog Gramin Vikas', crn: 'CSR00DEMO001', registrationReference: 'Societies Reg. DEMO/2008/112', experienceSummary: 'Community health, nutrition and water user groups (illustrative).', yearEstablished: 2008, verificationStatus: 'VERIFIED', verificationSource: 'Demo: CSR-1 registration and 3-year activity review (simulated)', verifiedAt: ago(30), sectorsOfInterest: ['HEALTHCARE', 'NUTRITION', 'WATER_SANITATION']}],
    ['prerna', {kind: 'IMPLEMENTING_AGENCY', organizationType: 'SECTION_8_COMPANY', legalName: 'Prerna Skills Foundation (Demo)', displayName: 'Prerna Skills Foundation', crn: 'CSR00DEMO002', experienceSummary: 'Vocational training and placement linkages (illustrative).', yearEstablished: 2014, verificationStatus: 'PENDING', sectorsOfInterest: ['LIVELIHOODS', 'EDUCATION', 'WOMEN_EMPOWERMENT']}],
  ];
  for (const [key, v] of orgDefs) {
    const id = uuid();
    orgs[key] = id;
    await db.insert(s.organization).values({...v, id, isDemo: true});
  }

  /* Users — one per role (demo only) */
  const pw = await hashPassword(DEMO_PASSWORD);
  const users: Record<string, string> = {};
  const userDefs: Array<[string, string, string, s.Role, string, {departmentId?: string; organizationId?: string}]> = [
    ['nodal', 'Priya Kumari (Demo)', 'nodal@demo.ramgarh-csr.in', 'DISTRICT_CSR_NODAL_OFFICER', 'District CSR Nodal Officer', {}],
    ['authority', 'S. K. Verma (Demo)', 'authority@demo.ramgarh-csr.in', 'COMPETENT_AUTHORITY', 'Competent Authority (designated)', {}],
    ['admin', 'IT Cell Admin (Demo)', 'admin@demo.ramgarh-csr.in', 'SYSTEM_ADMIN', 'System Administrator', {}],
    ['auditor', 'Audit Officer (Demo)', 'auditor@demo.ramgarh-csr.in', 'AUDITOR_READ_ONLY', 'Internal Auditor', {}],
    ['edu_sub', 'Ramesh Mahto (Demo)', 'education@demo.ramgarh-csr.in', 'DEPARTMENT_SUBMITTER', 'District Education Office', {departmentId: depts.EDU}],
    ['edu_rev', 'Sunita Devi (Demo)', 'education.review@demo.ramgarh-csr.in', 'DEPARTMENT_REVIEWER', 'District Education Officer', {departmentId: depts.EDU}],
    ['hlt_sub', 'Dr. Amit Oraon (Demo)', 'health@demo.ramgarh-csr.in', 'DEPARTMENT_SUBMITTER', 'Office of the Civil Surgeon', {departmentId: depts.HLT}],
    ['hlt_rev', 'Dr. Neha Tirkey (Demo)', 'health.review@demo.ramgarh-csr.in', 'DEPARTMENT_REVIEWER', 'Civil Surgeon (designated)', {departmentId: depts.HLT}],
    ['dws_sub', 'Manoj Gope (Demo)', 'water@demo.ramgarh-csr.in', 'DEPARTMENT_SUBMITTER', 'Executive Engineer Office', {departmentId: depts.DWS}],
    ['dws_rev', 'Kavita Munda (Demo)', 'water.review@demo.ramgarh-csr.in', 'DEPARTMENT_REVIEWER', 'Executive Engineer (designated)', {departmentId: depts.DWS}],
    ['corp1', 'Ananya Rao (Demo)', 'csr@damodar.demo', 'CORPORATE_USER', 'Head – CSR', {organizationId: orgs.damodar}],
    ['corp2', 'Vikram Sinha (Demo)', 'csr@cpgc.demo', 'CORPORATE_USER', 'CSR Manager', {organizationId: orgs.chotanagpur}],
    ['corp3', 'Rahul Mehta (Demo)', 'csr@koyla.demo', 'CORPORATE_USER', 'CSR Lead', {organizationId: orgs.koyla}],
    ['ngo1', 'Meena Kujur (Demo)', 'programs@sahyog.demo', 'IMPLEMENTING_AGENCY_USER', 'Programme Director', {organizationId: orgs.sahyog}],
    ['ngo2', 'Arjun Das (Demo)', 'ops@prerna.demo', 'IMPLEMENTING_AGENCY_USER', 'Operations Lead', {organizationId: orgs.prerna}],
  ];
  for (const [key, name, email, role, designation, scope] of userDefs) {
    const id = uuid();
    users[key] = id;
    await db.insert(s.user).values({id, name, email, emailVerified: true, role, designation, ...scope});
    await db.insert(s.account).values({id: uuid(), accountId: id, providerId: 'credential', userId: id, password: pw});
    if (scope.organizationId) await db.insert(s.organizationMember).values({organizationId: scope.organizationId, userId: id, memberRole: 'ADMIN', isAuthorizedContact: true});
  }

  /* Projects */
  type P = {
    key: string;
    title: string;
    sector: s.Sector;
    dept: string;
    block: string;
    village: string;
    panchayat: string;
    budget: number;
    beneficiaries: number;
    status: s.ProjectStatus;
    readiness: (typeof s.READINESS)[number];
    need: string;
    intervention: string;
    months: number;
    sensitive?: boolean;
    jitter: [number, number];
  };
  const projects: P[] = [
    {key: 'smart-classrooms', title: 'Smart classrooms for 12 government high schools', sector: 'EDUCATION', dept: 'EDU', block: 'Ramgarh', village: 'Marar', panchayat: 'Marar', budget: 4800000, beneficiaries: 5400, status: 'IMPLEMENTATION', readiness: 'SITE_READY', need: 'Government high schools in the block lack digital teaching aids; board-exam pass rates in science and mathematics trail the state average (illustrative).', intervention: 'Interactive panels, content licences, solar backup and teacher training in 12 schools.', months: 12, sensitive: true, jitter: [0.01, -0.02]},
    {key: 'girls-hostel-solar', title: 'Solar power and safe drinking water for KGBV girls’ hostels', sector: 'EDUCATION', dept: 'EDU', block: 'Gola', village: 'Gola', panchayat: 'Gola', budget: 2600000, beneficiaries: 900, status: 'PUBLISHED', readiness: 'DPR_READY', need: 'Residential girls’ schools face frequent outages and rely on untreated groundwater (illustrative).', intervention: 'Rooftop solar with storage, RO+UV water units and three-year maintenance.', months: 8, sensitive: true, jitter: [0.015, 0.01]},
    {key: 'mobile-health-units', title: 'Mobile medical units for remote panchayats of Mandu', sector: 'HEALTHCARE', dept: 'HLT', block: 'Mandu', village: 'Kuju', panchayat: 'Kuju', budget: 7200000, beneficiaries: 38000, status: 'PUBLISHED', readiness: 'DPR_READY', need: 'Remote habitations are more than 15 km from the nearest functional health facility (illustrative).', intervention: 'Two equipped mobile medical units with a fixed weekly route, tele-consultation and referral linkage.', months: 24, jitter: [-0.02, 0.03]},
    {key: 'phc-labour-room', title: 'Upgrading labour rooms at two primary health centres', sector: 'HEALTHCARE', dept: 'HLT', block: 'Patratu', village: 'Patratu', panchayat: 'Patratu', budget: 3100000, beneficiaries: 2400, status: 'PARTNERSHIP_IN_PROGRESS', readiness: 'SITE_READY', need: 'Institutional deliveries are constrained by inadequate labour-room equipment (illustrative).', intervention: 'Equipment, newborn care corners and staff skill-lab training as per LaQshya guidance.', months: 10, sensitive: true, jitter: [0.02, 0.02]},
    {key: 'anemia-nutrition', title: 'Community nutrition and anaemia reduction for adolescent girls', sector: 'NUTRITION', dept: 'WCD', block: 'Chitarpur', village: 'Chitarpur', panchayat: 'Chitarpur', budget: 1850000, beneficiaries: 4200, status: 'INTEREST_RECEIVED', readiness: 'DPR_READY', need: 'High prevalence of anaemia among adolescent girls (illustrative; validate against NFHS district data).', intervention: 'Screening, IFA supplementation convergence, kitchen gardens and peer educators via Anganwadi centres.', months: 18, jitter: [-0.01, -0.015]},
    {key: 'solar-water-dulmi', title: 'Solar-powered piped water supply for 6 tolas in Dulmi', sector: 'WATER_SANITATION', dept: 'DWS', block: 'Dulmi', village: 'Dulmi', panchayat: 'Dulmi', budget: 5400000, beneficiaries: 3100, status: 'IMPLEMENTATION', readiness: 'SITE_READY', need: 'Tolas depend on seasonal hand pumps and open wells (illustrative).', intervention: 'Solar dual-pump schemes with storage, household taps and village water committee O&M.', months: 9, jitter: [0.01, 0.02]},
    {key: 'pond-rejuvenation', title: 'Rejuvenation of 15 community ponds with catchment treatment', sector: 'WATER_SANITATION', dept: 'RDD', block: 'Gola', village: 'Barlanga', panchayat: 'Barlanga', budget: 2250000, beneficiaries: 6800, status: 'DELAYED', readiness: 'SITE_READY', need: 'Siltation has reduced storage capacity of community ponds used for irrigation and livestock (illustrative).', intervention: 'Desilting, inlet/outlet structures and plantation on bunds, converging with MGNREGA.', months: 12, jitter: [-0.02, -0.01]},
    {key: 'green-patratu', title: 'Miyawaki urban forest patches and school eco-clubs', sector: 'ENVIRONMENT', dept: 'FOR', block: 'Patratu', village: 'PTPS Colony', panchayat: 'Patratu', budget: 1600000, beneficiaries: 12000, status: 'COMPLETED', readiness: 'SITE_READY', need: 'Dust and heat stress around industrial areas; limited green cover (illustrative).', intervention: 'Five dense native-species forest patches with 3-year maintenance and eco-club engagement.', months: 6, jitter: [0.025, -0.01]},
    {key: 'tasar-livelihood', title: 'Tasar silk value-chain support for women SHGs', sector: 'LIVELIHOODS', dept: 'RDD', block: 'Mandu', village: 'Chainpur', panchayat: 'Chainpur', budget: 3300000, beneficiaries: 750, status: 'PUBLISHED', readiness: 'DPR_READY', need: 'SHG members sell raw cocoons at low prices with no reeling or weaving capacity (illustrative).', intervention: 'Reeling-spinning machines, common facility centre, design training and market linkages via JSLPS.', months: 18, jitter: [0.01, -0.03]},
    {key: 'skill-centre', title: 'Industrial skills centre for mining-affected youth', sector: 'LIVELIHOODS', dept: 'SKL', block: 'Ramgarh', village: 'Ramgarh Cantt', panchayat: 'Ramgarh', budget: 6500000, beneficiaries: 1200, status: 'RECOMMENDED', readiness: 'DPR_READY', need: 'Youth lack certified skills demanded by local industry (illustrative).', intervention: 'Welding, electrician and heavy-equipment operator courses with industry placement MoUs.', months: 24, jitter: [-0.015, 0.025]},
    {key: 'women-safety-centre', title: 'One-stop support desks and legal literacy for women', sector: 'WOMEN_EMPOWERMENT', dept: 'WCD', block: 'Ramgarh', village: 'Ramgarh', panchayat: 'Ramgarh', budget: 1400000, beneficiaries: 8000, status: 'UNDER_REVIEW', readiness: 'REVIEW_NEEDED', need: 'Limited awareness of entitlements and support services (illustrative).', intervention: 'Block-level help desks, paralegal volunteers and awareness drives.', months: 12, sensitive: true, jitter: [0.02, 0.01]},
    {key: 'sports-academy', title: 'Archery and hockey training centre for rural youth', sector: 'SPORTS', dept: 'SPT', block: 'Chitarpur', village: 'Chitarpur', panchayat: 'Chitarpur', budget: 2900000, beneficiaries: 300, status: 'APPROVED_FOR_LISTING', readiness: 'DPR_READY', need: 'Talented rural youth lack equipment, coaching and nutrition support (illustrative).', intervention: 'Equipment, two coaches, a turf practice area and athlete nutrition support.', months: 24, jitter: [0.01, 0.03]},
    {key: 'anganwadi-upgrade', title: 'Model Anganwadi centres with child-friendly infrastructure', sector: 'NUTRITION', dept: 'WCD', block: 'Patratu', village: 'Bhurkunda', panchayat: 'Bhurkunda', budget: 2100000, beneficiaries: 1600, status: 'SUBMITTED', readiness: 'DPR_IN_PREPARATION', need: 'Many Anganwadi centres lack toilets, drinking water and learning material (illustrative).', intervention: 'Upgrade 20 centres to model standards with BaLA paintings and kitchen equipment.', months: 10, jitter: [-0.01, 0.01]},
    {key: 'rural-roads-lights', title: 'Solar street lighting for 40 village approach roads', sector: 'RURAL_DEVELOPMENT', dept: 'RDD', block: 'Dulmi', village: 'Ichatu', panchayat: 'Ichatu', budget: 1900000, beneficiaries: 9500, status: 'PARTNERSHIP_FORMALIZED', readiness: 'SITE_READY', need: 'Unlit approach roads affect safety, especially for women and students (illustrative).', intervention: 'Solar street lights with 5-year AMC and panchayat ownership.', months: 6, jitter: [0.02, -0.02]},
    {key: 'digital-library', title: 'Digital libraries in 10 panchayat bhawans', sector: 'EDUCATION', dept: 'EDU', block: 'Mandu', village: 'Mandu', panchayat: 'Mandu', budget: 1500000, beneficiaries: 7000, status: 'CHANGES_REQUESTED', readiness: 'CONCEPT', need: 'Students preparing for competitive exams lack reading spaces and internet access (illustrative).', intervention: 'Furnished reading rooms, e-library terminals and connectivity.', months: 8, jitter: [-0.025, 0.02]},
    {key: 'tb-nutrition', title: 'Nutrition support kits for TB patients (Ni-kshay Mitra)', sector: 'HEALTHCARE', dept: 'HLT', block: 'Gola', village: 'Gola', panchayat: 'Gola', budget: 900000, beneficiaries: 650, status: 'DRAFT', readiness: 'CONCEPT', need: 'Under-nutrition affects treatment outcomes for TB patients (illustrative).', intervention: 'Monthly nutrition kits for six months through the Ni-kshay Mitra framework.', months: 12, jitter: [0.005, 0.03]},
    {key: 'school-toilets', title: 'Functional toilets and handwashing stations in 30 schools', sector: 'WATER_SANITATION', dept: 'EDU', block: 'Chitarpur', village: 'Rajrappa', panchayat: 'Rajrappa', budget: 2700000, beneficiaries: 6200, status: 'PUBLISHED', readiness: 'SITE_READY', need: 'Non-functional toilets contribute to absenteeism, particularly among girls (illustrative).', intervention: 'Repair/construction of toilets with running water, handwashing stations and menstrual hygiene corners.', months: 7, sensitive: true, jitter: [-0.02, 0.02]},
  ];

  const ids: Record<string, string> = {};
  let seq = 1;
  const year = new Date().getFullYear();
  const statusPath: Record<s.ProjectStatus, s.ProjectStatus[]> = {
    DRAFT: ['DRAFT'],
    SUBMITTED: ['DRAFT', 'SUBMITTED'],
    UNDER_REVIEW: ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW'],
    CHANGES_REQUESTED: ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'CHANGES_REQUESTED'],
    RECOMMENDED: ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'RECOMMENDED'],
    APPROVED_FOR_LISTING: ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'RECOMMENDED', 'APPROVED_FOR_LISTING'],
    PUBLISHED: ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'RECOMMENDED', 'APPROVED_FOR_LISTING', 'PUBLISHED'],
    INTEREST_RECEIVED: ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'RECOMMENDED', 'APPROVED_FOR_LISTING', 'PUBLISHED', 'INTEREST_RECEIVED'],
    PARTNERSHIP_IN_PROGRESS: ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'RECOMMENDED', 'APPROVED_FOR_LISTING', 'PUBLISHED', 'INTEREST_RECEIVED', 'PARTNERSHIP_IN_PROGRESS'],
    PARTNERSHIP_FORMALIZED: ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'RECOMMENDED', 'APPROVED_FOR_LISTING', 'PUBLISHED', 'INTEREST_RECEIVED', 'PARTNERSHIP_IN_PROGRESS', 'PARTNERSHIP_FORMALIZED'],
    IMPLEMENTATION: ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'RECOMMENDED', 'APPROVED_FOR_LISTING', 'PUBLISHED', 'INTEREST_RECEIVED', 'PARTNERSHIP_IN_PROGRESS', 'PARTNERSHIP_FORMALIZED', 'IMPLEMENTATION'],
    DELAYED: ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'RECOMMENDED', 'APPROVED_FOR_LISTING', 'PUBLISHED', 'INTEREST_RECEIVED', 'PARTNERSHIP_IN_PROGRESS', 'PARTNERSHIP_FORMALIZED', 'IMPLEMENTATION', 'DELAYED'],
    COMPLETED: ['DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'RECOMMENDED', 'APPROVED_FOR_LISTING', 'PUBLISHED', 'INTEREST_RECEIVED', 'PARTNERSHIP_IN_PROGRESS', 'PARTNERSHIP_FORMALIZED', 'IMPLEMENTATION', 'COMPLETED'],
    CLOSED: ['DRAFT'],
    REJECTED: ['DRAFT', 'SUBMITTED', 'REJECTED'],
    ARCHIVED: ['DRAFT', 'ARCHIVED'],
  };
  const deptUsers: Record<string, {sub?: string; rev?: string}> = {EDU: {sub: users.edu_sub, rev: users.edu_rev}, HLT: {sub: users.hlt_sub, rev: users.hlt_rev}, DWS: {sub: users.dws_sub, rev: users.dws_rev}};

  for (const p of projects) {
    const id = uuid();
    ids[p.key] = id;
    const blockDef = blockDefs.find((b) => b[0] === p.block)!;
    const path = statusPath[p.status];
    const startOffset = -20 * path.length - 30;
    const published = path.includes('PUBLISHED');
    const approved = path.includes('APPROVED_FOR_LISTING');
    const du = deptUsers[p.dept] ?? {};
    await db.insert(s.project).values({
      id,
      referenceNumber: `RGH-CSR-${year}-${String(seq++).padStart(4, '0')}`,
      slug: p.key,
      title: p.title,
      sector: p.sector,
      departmentId: depts[p.dept],
      ownerUserId: du.sub ?? null,
      reviewerUserId: du.rev ?? null,
      needStatement: p.need,
      objectives: `Improve access and outcomes for ${p.beneficiaries.toLocaleString('en-IN')} target beneficiaries through ${p.intervention.toLowerCase()}`,
      proposedIntervention: p.intervention,
      description: `${p.intervention} The project is proposed by the ${deptDefs.find((x) => x[0] === p.dept)![1]} for ${p.village}, ${p.block} block. Illustrative demo record.`,
      blockId: blocks[p.block],
      panchayat: p.panchayat,
      village: p.village,
      locationDescription: `${p.village}, ${p.panchayat} panchayat, ${p.block} block (illustrative)`,
      latitude: blockDef[2] + p.jitter[0],
      longitude: blockDef[3] + p.jitter[1],
      isLocationSensitive: Boolean(p.sensitive),
      targetBeneficiaries: p.beneficiaries,
      beneficiaryDefinition: 'Direct beneficiaries (individuals) — illustrative estimate.',
      beneficiaryMethodology: 'Estimated from department enrolment / population records for the service area. Demonstration figure only.',
      estimatedBudget: String(p.budget),
      approvedBudget: approved ? String(Math.round(p.budget * 0.96)) : null,
      estimateDate: d(startOffset),
      durationMonths: p.months,
      startDate: path.includes('IMPLEMENTATION') ? d(-120) : null,
      expectedCompletionDate: path.includes('IMPLEMENTATION') ? d(-120 + p.months * 30) : null,
      readinessStatus: p.readiness,
      expectedOutputs: 'Assets created and handed over to the responsible institution; trained users; O&M arrangement in place.',
      expectedOutcomes: 'Improved service availability and utilisation (to be measured against baseline).',
      environmentalConsiderations: 'No tree felling; construction waste to be disposed as per norms; solar components with take-back.',
      operationMaintenancePlan: 'Implementing agency maintains for the warranty period; thereafter the department / user committee.',
      schemeConvergence: 'Converges with relevant state and central schemes; no duplicate funding of the same component (to be confirmed).',
      status: p.status,
      approvalReference: approved ? `DEMO/DC-RGH/CSR/${year}/${100 + seq}` : null,
      approvedAt: approved ? ago(-startOffset - 60) : null,
      approvedBy: approved ? users.authority : null,
      publishedAt: published ? ago(-startOffset - 80) : null,
      isDemo: true,
      createdBy: du.sub ?? users.nodal,
    });
    let t = -startOffset;
    let prev: s.ProjectStatus | null = null;
    for (const st of path) {
      const actor =
        st === 'DRAFT' || st === 'SUBMITTED' ? (du.sub ?? users.nodal) : st === 'UNDER_REVIEW' ? (du.rev ?? users.nodal) : st === 'APPROVED_FOR_LISTING' || st === 'REJECTED' ? users.authority : users.nodal;
      await db.insert(s.projectStatusHistory).values({
        projectId: id,
        fromStatus: prev,
        toStatus: st,
        actorUserId: actor,
        reason: st === 'CHANGES_REQUESTED' ? 'Please attach the technical estimate and clarify O&M responsibility after handover.' : st === 'RECOMMENDED' ? 'Department verification complete; need and cost reasonable.' : st === 'DELAYED' ? 'Monsoon delayed earthwork; revised schedule requested.' : null,
        reference: st === 'APPROVED_FOR_LISTING' ? `DEMO/DC-RGH/CSR/${year}/${100 + seq}` : null,
        createdAt: ago(t),
      });
      if (st === 'UNDER_REVIEW' && path.indexOf('RECOMMENDED') > -1) {
        await db.insert(s.projectReview).values({projectId: id, reviewLevel: 'DEPARTMENT', reviewerUserId: du.rev ?? users.nodal, decision: 'RECOMMEND', comments: 'Site verified; cost estimate checked against SoR (demo).', decidedAt: ago(t - 3)});
      }
      if (st === 'RECOMMENDED') await db.insert(s.projectReview).values({projectId: id, reviewLevel: 'NODAL', reviewerUserId: users.nodal, decision: 'RECOMMEND', comments: 'Recommended for listing.', isInternal: false, decidedAt: ago(t)});
      if (st === 'APPROVED_FOR_LISTING') await db.insert(s.projectReview).values({projectId: id, reviewLevel: 'COMPETENT_AUTHORITY', reviewerUserId: users.authority, decision: 'APPROVE', comments: 'Approved for listing on the district project bank.', isInternal: false, decisionReference: `DEMO/DC-RGH/CSR/${year}/${100 + seq}`, decidedAt: ago(t)});
      prev = st;
      t = Math.max(1, t - 18);
    }
  }

  /* Partner interests */
  const interest = async (project: string, org: string, contact: string, status: (typeof s.interestStatusEnum.enumValues)[number], scope: string, amount?: number) => {
    const id = uuid();
    await db.insert(s.partnerInterest).values({id, projectId: ids[project], organizationId: orgs[org], contactUserId: users[contact], interestScope: scope, proposedSupport: scope, indicativeAmount: amount ? String(amount) : null, status, assignedUserId: users.nodal, nextAction: status === 'CONVERTED' ? null : 'Schedule site visit with department and company CSR team', nextActionDue: d(7), isDemo: true});
    await db.insert(s.interestActivity).values({interestId: id, activityType: 'NOTE', occurredOn: d(-10), summary: 'Expression of interest received and acknowledged (demo).', actorUserId: users.nodal});
    return id;
  };
  const i1 = await interest('smart-classrooms', 'damodar', 'corp1', 'CONVERTED', 'Full funding of hardware and teacher training in all 12 schools.', 4600000);
  const i2 = await interest('solar-water-dulmi', 'koyla', 'corp3', 'CONVERTED', 'Funding of solar pumping and storage; agency to implement.', 5400000);
  const i3 = await interest('phc-labour-room', 'damodar', 'corp1', 'DUE_DILIGENCE', 'Equipment for one PHC in the first phase.', 1500000);
  await interest('anemia-nutrition', 'koyla', 'corp3', 'MEETING_SCHEDULED', 'Interested in screening and peer-educator component.', 900000);
  await interest('mobile-health-units', 'chotanagpur', 'corp2', 'NEW', 'Exploring support for one mobile medical unit for two years.');
  const i6 = await interest('green-patratu', 'chotanagpur', 'corp2', 'CONVERTED', 'Full support including three-year maintenance.', 1600000);
  const i7 = await interest('pond-rejuvenation', 'chotanagpur', 'corp2', 'CONVERTED', 'Catchment treatment and desilting of 15 ponds.', 2200000);
  const i8 = await interest('rural-roads-lights', 'damodar', 'corp1', 'CONVERTED', 'Solar street lights with AMC.', 1900000);
  void i3;

  /* Partnerships */
  const partnership = async (project: string, interestId: string, funder: string, agency: string | null, status: 'ACTIVE' | 'COMPLETED', ref: string) => {
    const id = uuid();
    await db.insert(s.partnership).values({id, projectId: ids[project], interestId, agreementReference: ref, effectiveDate: d(-150), endDate: d(240), responsibilities: 'Company: CSR funding as per its board-approved CSR plan. Agency: implementation and reporting. Department: technical supervision and handover. District: coordination and monitoring.', reportingSchedule: 'QUARTERLY', status, recordedBy: users.nodal, isDemo: true});
    await db.insert(s.partnershipParty).values({partnershipId: id, organizationId: orgs[funder], partyRole: 'CSR_FUNDER'});
    if (agency) await db.insert(s.partnershipParty).values({partnershipId: id, organizationId: orgs[agency], partyRole: 'IMPLEMENTING_AGENCY'});
  };
  await partnership('smart-classrooms', i1, 'damodar', 'prerna', 'ACTIVE', `DEMO-MOU/${year}/011`);
  await partnership('solar-water-dulmi', i2, 'koyla', 'sahyog', 'ACTIVE', `DEMO-MOU/${year}/014`);
  await partnership('green-patratu', i6, 'chotanagpur', 'sahyog', 'COMPLETED', `DEMO-MOU/${year - 1}/031`);
  await partnership('pond-rejuvenation', i7, 'chotanagpur', 'sahyog', 'ACTIVE', `DEMO-MOU/${year}/019`);
  await partnership('rural-roads-lights', i8, 'damodar', null, 'ACTIVE', `DEMO-MOU/${year}/022`);

  /* Milestones, progress, financials, impact for implementation-stage projects */
  const monitor = async (
    key: string,
    agency: string,
    ms: Array<[string, number, s.ProjectStatus extends never ? never : (typeof s.milestoneStatusEnum.enumValues)[number], number]>,
    fin: {commit: number; released: number; reported: number; verified: number; other?: number},
    indicators: Array<[string, string, string, number, number, number]>,
  ) => {
    const pid = ids[key];
    const msIds: string[] = [];
    let order = 0;
    for (const [title, due, status, pct] of ms) {
      const id = uuid();
      msIds.push(id);
      await db.insert(s.milestone).values({id, projectId: pid, title, deliverable: `${title} — evidence: photographs, completion certificate`, ownerOrganizationId: orgs[agency], dueDate: d(due), status, progressPercent: pct, completedAt: status === 'COMPLETED' ? ago(Math.max(1, -due)) : null, sortOrder: order++});
    }
    await db.insert(s.progressUpdate).values({projectId: pid, milestoneId: msIds[0], organizationId: orgs[agency], periodStart: d(-90), periodEnd: d(-60), narrative: 'Site handover completed, vendor selected through a transparent process and material mobilised (demo).', physicalProgressValue: '25', physicalProgressUnit: 'percent of works', milestoneProgressPercent: 100, status: 'ACCEPTED', submittedBy: users[agency === 'sahyog' ? 'ngo1' : 'ngo2'], reviewedBy: users.nodal, reviewedAt: ago(55), reviewComment: 'Evidence verified during field visit (demo).', isDemo: true});
    await db.insert(s.progressUpdate).values({projectId: pid, milestoneId: msIds[1], organizationId: orgs[agency], periodStart: d(-60), periodEnd: d(-30), narrative: 'Installation underway at most sites; remaining sites scheduled next month (demo).', physicalProgressValue: '55', physicalProgressUnit: 'percent of works', milestoneProgressPercent: 60, status: 'SUBMITTED', submittedBy: users[agency === 'sahyog' ? 'ngo1' : 'ngo2'], isDemo: true});
    await db.insert(s.financialReport).values({projectId: pid, organizationId: orgs[agency], periodStart: d(-180), periodEnd: d(-30), csrCommitment: String(fin.commit), fundsReleased: String(fin.released), expenditureReported: String(fin.reported), expenditureVerified: String(fin.verified), otherSchemeFunding: fin.other ? String(fin.other) : null, otherSchemeName: fin.other ? 'MGNREGA convergence (illustrative)' : null, status: fin.verified > 0 ? 'VERIFIED' : 'SUBMITTED', submittedBy: users[agency === 'sahyog' ? 'ngo1' : 'ngo2'], reviewedBy: fin.verified > 0 ? users.nodal : null, reviewedAt: fin.verified > 0 ? ago(20) : null, isDemo: true});
    for (const [name, unit, def, baseline, target, actual] of indicators) {
      const iid = uuid();
      await db.insert(s.impactIndicator).values({id: iid, projectId: pid, name, definition: def, unit, baseline: String(baseline), target: String(target), methodology: 'Counted from attendance / service registers verified on a sample basis by the department (demo).', frequency: 'QUARTERLY', source: 'Implementing agency report; department verification'});
      await db.insert(s.impactObservation).values({indicatorId: iid, periodStart: d(-90), periodEnd: d(-1), actualValue: String(actual), measurementMethod: 'Register count', evidenceSource: 'Quarterly progress report (demo)', reportedBy: users[agency === 'sahyog' ? 'ngo1' : 'ngo2'], reviewedBy: users.nodal, reviewStatus: 'ACCEPTED', isDemo: true});
    }
  };
  await monitor('smart-classrooms', 'prerna', [['Site readiness & vendor selection', -75, 'COMPLETED', 100], ['Installation in 12 schools', -5, 'AT_RISK', 60], ['Teacher training (48 teachers)', 25, 'NOT_STARTED', 0], ['Handover & O&M arrangement', 90, 'NOT_STARTED', 0]], {commit: 4600000, released: 2300000, reported: 1980000, verified: 1650000}, [['Schools with functional smart classrooms', 'schools', 'Schools where panels are installed and used for at least 10 periods a week', 0, 12, 7], ['Students reached', 'students', 'Students enrolled in classes 9–10 in covered schools', 0, 5400, 3150]]);
  await monitor('solar-water-dulmi', 'sahyog', [['Hydro-geological survey & DPR vetting', -100, 'COMPLETED', 100], ['Solar pumping systems installed', -20, 'COMPLETED', 100], ['Household tap connections', 30, 'IN_PROGRESS', 45], ['Water committee training', 70, 'NOT_STARTED', 0]], {commit: 5400000, released: 3600000, reported: 3410000, verified: 3100000, other: 450000}, [['Households with tap connection', 'households', 'Households with a functional household tap delivering water daily', 0, 620, 280], ['Drinking water facilities established', 'facilities', 'Solar dual-pump schemes commissioned', 0, 6, 6]]);
  await monitor('pond-rejuvenation', 'sahyog', [['Pond survey and community consent', -140, 'COMPLETED', 100], ['Desilting of 15 ponds', -40, 'DELAYED', 40], ['Bund plantation', 40, 'NOT_STARTED', 0]], {commit: 2200000, released: 900000, reported: 760000, verified: 600000, other: 800000}, [['Ponds rejuvenated', 'ponds', 'Ponds with desilting and inlet/outlet completed', 0, 15, 6]]);
  await monitor('green-patratu', 'sahyog', [['Site preparation', -200, 'COMPLETED', 100], ['Plantation of 5 patches', -150, 'COMPLETED', 100], ['Survival audit (year 1)', -10, 'COMPLETED', 100]], {commit: 1600000, released: 1600000, reported: 1580000, verified: 1580000}, [['Saplings planted', 'saplings', 'Native saplings planted in Miyawaki patches', 0, 15000, 15000], ['Plantation survival rate', 'percent', 'Share of saplings alive at the 12-month audit', 0, 85, 91]]);

  /* System settings */
  await db.insert(s.systemSetting).values([
    {key: 'demo_mode', value: true, description: 'Show demo banner and labels.'},
    {key: 'milestone_due_soon_days', value: 14, description: 'Days ahead to flag milestones as due soon.'},
    {key: 'public_disclaimer', value: 'Ramgarh CSR Connect is a proposed platform under discussion. It is not an official Government of Jharkhand system and implies no endorsement, approval, or funding commitment.', description: 'Disclaimer shown in the public footer.'},
  ]);

  console.log('Seed complete.');
  console.log(`Demo accounts (password: ${DEMO_PASSWORD}):`);
  for (const [, name, email, role] of userDefs) console.log(`  ${role.padEnd(28)} ${email.padEnd(40)} ${name}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
