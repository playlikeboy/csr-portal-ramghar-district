/**
 * Feature coverage beyond the critical journeys: every test drives the real UI as the relevant role and
 * then proves the result was persisted (reload, or check from another role's view).
 *
 *   E2E_BASE_URL=https://… npx playwright test e2e/features.spec.ts
 *
 * Records created here are labelled "E2E <stamp>". Settings changed here are restored in a finally block.
 * Sessions are cached per role (in the OS temp dir) so the run signs in as few times as possible; sign-in is rate limited.
 * Set FEATURES_RESUME=1 to reuse the shared state (project id, interest id, …) of the previous run while debugging one test.
 */
import {test, expect, type Browser, type BrowserContext, type Page, type APIResponse, type Locator} from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {PASSWORD, USERS, field, hydrated, dismissGuide, open, choose, runAction, expectText, expectStatus} from './helpers';

const ACCOUNTS = {...USERS, admin: 'admin@demo.ramgarh-csr.in'} as const;
type Role = keyof typeof ACCOUNTS;

const HOST = new URL(process.env.E2E_BASE_URL ?? 'http://localhost:3100').host.replace(/[^\w.-]/g, '_');
const AUTH_DIR = path.join(os.tmpdir(), 'ramgarh-e2e-features-auth', HOST);
const STATE_FILE = path.join(os.tmpdir(), 'ramgarh-e2e-features-state.json');
fs.mkdirSync(AUTH_DIR, {recursive: true});

type State = {
  /** Test-runner process id: Playwright restarts the worker after a failed test, and the new worker must keep the run's state. */
  runner: number;
  stamp: string;
  title: string;
  village: string;
  projectId: string;
  projectSlug: string;
  interestId: string;
  partnershipId: string;
  indicatorName: string;
  newOrgName: string;
  newOrgEmail: string;
  /** Server-action requests captured from privileged roles, replayed later as unprivileged roles. */
  actions: Record<string, {url: string; id: string; body: string; contentType: string; routerState?: string}>;
};
const previous: State | null = fs.existsSync(STATE_FILE) ? JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')) : null;
const resume = !!previous && (process.env.FEATURES_RESUME === '1' || previous.runner === process.ppid);
const S: State = resume
  ? JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'))
  : (() => {
      const stamp = Date.now().toString(36);
      return {
        runner: process.ppid,
        stamp,
        title: `E2E feature check water tank ${stamp}`,
        village: `E2E Tola ${stamp}`,
        projectId: '',
        projectSlug: '',
        interestId: '',
        partnershipId: '',
        indicatorName: `E2E households with tap ${stamp}`,
        newOrgName: `E2E Seva Trust ${stamp}`,
        newOrgEmail: `e2e-${stamp}@example.org`,
        actions: {},
      };
    })();
const save = () => fs.writeFileSync(STATE_FILE, JSON.stringify(S, null, 2));
const TEMP_PASSWORD = `E2eTemp${S.stamp}9x`;
const NEW_USER_EMAIL = `e2e-user-${S.stamp}@demo.ramgarh-csr.in`;

const WORKSPACE = /\/(admin|department|corporate|agency)\//;
const today = () => new Date().toISOString().slice(0, 10);
const daysFromNow = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

/* ───────────── sessions ───────────── */

/** Signs in through the login form with any email. Returns 'ok' | 'rejected' (wrong / inactive). */
async function signInEmail(page: Page, email: string, password = PASSWORD): Promise<'ok' | 'rejected'> {
  await page.context().clearCookies();
  await page.goto('/login', {waitUntil: 'domcontentloaded'});
  await hydrated(page);
  await field(page, 'Email address').fill(email);
  await field(page, 'Password').fill(password);
  const throttled = page.getByText(/Too many (attempts|tries)/);
  const wrong = page.getByText('The email or password is wrong, or the account is not active.');
  for (let attempt = 0; ; attempt++) {
    await page.getByRole('button', {name: 'Sign in', exact: true}).click();
    await Promise.race([
      page.waitForURL(WORKSPACE, {timeout: 120_000}),
      throttled.waitFor({timeout: 120_000}),
      wrong.waitFor({timeout: 120_000}),
    ]).catch(() => undefined);
    if (WORKSPACE.test(page.url())) break;
    if (await wrong.isVisible().catch(() => false)) return 'rejected';
    if (attempt >= 3) throw new Error(`Sign-in for ${email} still rate limited.`);
    await page.waitForTimeout(65_000);
  }
  await dismissGuide(page);
  return 'ok';
}

const contexts: BrowserContext[] = [];
test.afterEach(async () => {
  save();
  while (contexts.length) await contexts.pop()!.close().catch(() => undefined);
});

/** A page signed in as `role`, reusing a cached session when it is still valid. */
async function as(browser: Browser, role: Role): Promise<Page> {
  const file = path.join(AUTH_DIR, `${role}.json`);
  const ctx = await browser.newContext(fs.existsSync(file) ? {storageState: file} : {});
  contexts.push(ctx);
  const page = await ctx.newPage();
  if (fs.existsSync(file)) {
    await page.goto('/workspace', {waitUntil: 'domcontentloaded'});
    if (WORKSPACE.test(page.url())) {
      await dismissGuide(page);
      return page;
    }
  }
  expect(await signInEmail(page, ACCOUNTS[role])).toBe('ok');
  await ctx.storageState({path: file});
  return page;
}

async function anon(browser: Browser): Promise<Page> {
  const ctx = await browser.newContext();
  contexts.push(ctx);
  return ctx.newPage();
}

/* ───────────── small UI helpers ───────────── */

/** Types an ISO date into an Astryx DateInput. */
async function fillDate(scope: Page | Locator, label: string, iso: string) {
  const input = field(scope, label);
  await input.click();
  await input.fill(iso);
  await input.press('Enter');
  await input.press('Tab').catch(() => undefined);
}

/** NumberInput commits its value on blur. */
async function fillNumber(scope: Page | Locator, label: string, value: string) {
  const input = field(scope, label);
  await input.fill(value);
  await input.press('Tab');
}

/** Records the next server-action POST the page makes (to replay later as another role). */
function captureNextAction(page: Page, key: string) {
  const handler = (req: import('@playwright/test').Request) => {
    const id = req.headers()['next-action'];
    if (req.method() === 'POST' && id && !S.actions[key]) {
      S.actions[key] = {url: req.url(), id, body: req.postData() ?? '', contentType: req.headers()['content-type'] ?? 'text/plain;charset=UTF-8', routerState: req.headers()['next-router-state-tree']};
      page.off('request', handler);
    }
  };
  page.on('request', handler);
}

/** Replays a captured server action with this page's cookies. */
async function replayAction(page: Page, key: string): Promise<{status: number; text: string}> {
  const a = S.actions[key];
  expect(a, `server action "${key}" was captured earlier in the run`).toBeTruthy();
  const res = await page.request.post(a.url, {
    headers: {'Next-Action': a.id, 'Content-Type': a.contentType, Accept: 'text/x-component', ...(a.routerState ? {'Next-Router-State-Tree': a.routerState} : {})},
    data: a.body,
    maxRedirects: 0,
  });
  return {status: res.status(), text: await res.text()};
}

const MIN_PDF = Buffer.from(
  '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n',
);

async function uploadDoc(page: Page, opts: {name: string; title: string; bytes: Buffer; mime?: string; classification?: 'Public' | 'Internal' | 'Restricted'}) {
  await page.locator('input[type=file]').first().setInputFiles({name: opts.name, mimeType: opts.mime ?? 'application/pdf', buffer: opts.bytes});
  await field(page, 'Title').fill(opts.title);
  if (opts.classification) await choose(page, page, 'Who can see it', new RegExp(`^${opts.classification}`));
  await page.getByRole('button', {name: 'Upload document', exact: true}).click();
}

async function docHref(page: Page, title: string): Promise<string> {
  const link = page.getByRole('link', {name: title, exact: true}).first();
  await expect(link).toBeVisible({timeout: 60_000});
  const href = (await link.getAttribute('href'))!;
  expect(href).toMatch(/^\/api\/documents\/[0-9a-f-]{36}$/);
  return href;
}

function expectFile(body: Buffer, format: 'pdf' | 'csv' | 'xlsx', what: string) {
  expect(body.length, `${what} is not empty`).toBeGreaterThan(format === 'csv' ? 20 : 200);
  if (format === 'pdf') expect(body.subarray(0, 5).toString('latin1'), `${what} is a PDF`).toBe('%PDF-');
  if (format === 'xlsx') expect(body.subarray(0, 2).toString('latin1'), `${what} is a zip/xlsx`).toBe('PK');
  if (format === 'csv') expect(body.toString('utf8').split(/\r?\n/).filter(Boolean).length, `${what} has a header and rows`).toBeGreaterThan(1);
}

/** Parses CSV text into rows (RFC 4180 quoting). */
function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cur = '';
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') (cur += '"'), i++;
      else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ',') row.push(cur), (cur = '');
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cur), rows.push(row), (row = []), (cur = '');
    } else cur += c;
  }
  if (cur || row.length) row.push(cur), rows.push(row);
  return rows.filter((r) => r.some((x) => x.trim()));
}

/** Count text "N of M projects" on /projects. */
async function projectCount(page: Page): Promise<{n: number; all: number}> {
  const t = await page.getByText(/^\d[\d,]* of \d[\d,]* projects$/).first().textContent();
  const m = t!.replace(/,/g, '').match(/^(\d+) of (\d+)/)!;
  return {n: Number(m[1]), all: Number(m[2])};
}

/* ═════════════════════════════ tests ═════════════════════════════ */

test.describe('Ramgarh CSR Connect — feature coverage', () => {
  test('setup: a fresh project is proposed, reviewed, approved and published', async ({browser}) => {
    test.skip(!!S.projectSlug, 'resumed: project already published');
    // Department submitter: proposal wizard with a unique village (used by the filter tests).
    const sub = await as(browser, 'submitter');
    await open(sub, '/department/projects/new');
    const next = sub.getByRole('button', {name: 'Next', exact: true});
    await field(sub, 'Project title').fill(S.title);
    await choose(sub, sub, 'Sector', /^Water/);
    await next.click();
    await field(sub, 'Need / problem statement').fill('Hamlet has no safe drinking water source within 1 km; illustrative E2E record.');
    await field(sub, 'Objectives').fill('Provide piped drinking water to every household in the tola.');
    await field(sub, 'Proposed intervention').fill('Build a 10,000 litre overhead tank with solar pump and household taps.');
    await next.click();
    await choose(sub, sub, 'Block', /^Ramgarh$/);
    await field(sub, 'Panchayat').fill(`E2E Panchayat ${S.stamp}`);
    await field(sub, 'Village / tola').fill(S.village);
    await next.click();
    await field(sub, 'Target beneficiaries').fill('180');
    await field(sub, 'How was the number estimated?').fill('Household survey by the panchayat secretary.');
    await next.click();
    await field(sub, 'Estimated project cost').fill('750000');
    await field(sub, 'Expected duration').fill('6');
    await next.click();
    await field(sub, 'Operation & maintenance plan').fill('Village water committee collects a user fee for pump upkeep.');
    await next.click();
    await sub.getByRole('button', {name: 'Save & submit for review', exact: true}).click();
    await sub.waitForURL(/\/department\/projects\/[0-9a-f-]{36}$/, {timeout: 120_000});
    S.projectId = new URL(sub.url()).pathname.split('/').pop()!;
    save();

    const rev = await as(browser, 'reviewer');
    await open(rev, `/department/projects/${S.projectId}`);
    await runAction(rev, 'Start department review');
    await expectStatus(rev, 'Under review');
    await open(rev, `/department/projects/${S.projectId}?view=review`);
    await field(rev, 'Verification remarks').fill(`Verified on site (E2E ${S.stamp}).`);
    await rev.getByRole('button', {name: 'Verify & recommend to district', exact: true}).click();
    await expectText(rev, `Verified on site (E2E ${S.stamp}).`);

    const nodal = await as(browser, 'nodal');
    await open(nodal, `/admin/projects/${S.projectId}?tab=review`);
    await runAction(nodal, 'Recommend to competent authority', {reason: 'Recommended (E2E).'});
    await expectStatus(nodal, 'Recommended');

    const auth = await as(browser, 'authority');
    await open(auth, `/admin/projects/${S.projectId}?tab=review`);
    captureNextAction(auth, 'decide');
    await runAction(auth, 'Record approval for listing', {reason: 'Approved (E2E).', reference: `E2E/DC/${S.stamp}`});
    await expectStatus(auth, 'Approved for listing');

    await open(nodal, `/admin/projects/${S.projectId}?tab=review`);
    await runAction(nodal, 'Publish to project directory');
    await expectStatus(nodal, 'Open for partnership');

    // Visible on the public directory.
    const pub = await anon(browser);
    await pub.goto(`/projects?q=${S.stamp}`);
    const link = pub.getByRole('link', {name: new RegExp(`^Open project:.*${S.stamp}`)}).first();
    await expect(link).toBeAttached();
    S.projectSlug = (await link.getAttribute('href'))!.split('/').pop()!;
  });

  /* ── 8. Bookmarks ── */
  test('8. corporate saves (bookmarks) a project; it persists in /corporate/saved and can be removed', async ({browser}) => {
    const page = await as(browser, 'corporate');
    await open(page, `/corporate/projects/${S.projectId}`);
    await expectText(page, S.title);
    const saveBtn = page.getByRole('button', {name: 'Save', exact: true}).first();
    await saveBtn.click();
    await expect(page.getByRole('button', {name: 'Saved', exact: true}).first()).toBeVisible();
    await open(page, '/corporate/saved');
    await expectText(page, S.title);
    await page.reload();
    await expectText(page, S.title);
    // Un-save from the project page, then the shortlist no longer lists it.
    await open(page, `/corporate/projects/${S.projectId}`);
    await page.getByRole('button', {name: 'Saved', exact: true}).first().click();
    await expect(page.getByRole('button', {name: 'Save', exact: true}).first()).toBeVisible();
    await open(page, '/corporate/saved');
    await expect(page.getByText(S.title)).toHaveCount(0);
    // Save again so the record stays bookmarked.
    await open(page, `/corporate/projects/${S.projectId}`);
    await page.getByRole('button', {name: 'Save', exact: true}).first().click();
    await expect(page.getByRole('button', {name: 'Saved', exact: true}).first()).toBeVisible();
  });

  /* ── 3. Partner interests pipeline + partnership ── */
  test('3a. corporate expresses interest; nodal moves it through its statuses', async ({browser}) => {
    const corp = await as(browser, 'corporate');
    if (!S.interestId) {
      await open(corp, `/corporate/projects/${S.projectId}`);
      await corp.getByRole('button', {name: 'Express interest', exact: true}).first().click();
      const dialog = corp.getByRole('dialog');
      await field(dialog, 'What would you like to discuss?').fill(`Fund the overhead tank and taps (E2E ${S.stamp}).`);
      await dialog.getByRole('checkbox').first().check();
      await dialog.getByRole('button', {name: 'Submit interest', exact: true}).click();
      await expect(dialog).toBeHidden({timeout: 60_000});
    }
    await open(corp, '/corporate/interests');
    await expectText(corp, S.title);

    const nodal = await as(browser, 'nodal');
    await open(nodal, `/admin/partner-interests?q=${S.stamp}`);
    const link = nodal.locator('a[href^="/admin/partner-interests/"]').first();
    await expect(link).toBeAttached();
    S.interestId = (await link.getAttribute('href'))!.split('/').pop()!.split('?')[0];
    save();
    await open(nodal, `/admin/partner-interests/${S.interestId}`);

    for (const [to, label] of [
      ['ACKNOWLEDGED', 'Acknowledged'],
      ['MEETING_SCHEDULED', 'Meeting scheduled'],
      ['DUE_DILIGENCE', 'Due diligence'],
    ] as const) {
      const log = new RegExp(`→ ${to}: E2E ${S.stamp} ${to}`);
      if (await nodal.getByText(log).count()) continue; // resumed run
      if (to === 'ACKNOWLEDGED') captureNextAction(nodal, 'interestStatus');
      await choose(nodal, nodal, 'Move to', new RegExp(`^${label}$`));
      await field(nodal, 'Note').fill(`E2E ${S.stamp} ${to}`);
      await nodal.getByRole('button', {name: 'Update status', exact: true}).click();
      await expect(nodal.getByText(log).first()).toBeVisible({timeout: 60_000});
      await nodal.reload();
      await hydrated(nodal);
      await expect(nodal.getByText(log).first()).toBeVisible();
    }
    // The list reflects the persisted stage.
    await open(nodal, `/admin/partner-interests?q=${S.stamp}`);
    await expect(nodal.getByRole('row').filter({hasText: S.stamp}).first()).toContainText('Due diligence');
  });

  test('9. notifications reach the corporate user for the interest update and can be marked read', async ({browser}) => {
    const corp = await as(browser, 'corporate');
    await open(corp, '/notifications');
    const item = corp.getByRole('listitem').filter({hasText: `E2E ${S.stamp} ACKNOWLEDGED`}).first();
    await expect(item).toBeVisible();
    await expect(item).toContainText('Expression of interest: acknowledged');
    const unreadBefore = Number((await corp.getByText(/^Unread \(\d+\)$/).first().textContent())!.match(/\d+/)![0]);
    const markRead = item.getByRole('button', {name: 'Mark read', exact: true});
    if (await markRead.count()) {
      await markRead.click();
      await expect(item.getByRole('button', {name: 'Mark read', exact: true})).toHaveCount(0, {timeout: 60_000});
      await corp.reload();
      await hydrated(corp);
      const reloaded = corp.getByRole('listitem').filter({hasText: `E2E ${S.stamp} ACKNOWLEDGED`}).first();
      await expect(reloaded.getByRole('button', {name: 'Mark read', exact: true})).toHaveCount(0);
      const unreadAfter = Number((await corp.getByText(/^Unread \(\d+\)$/).first().textContent())!.match(/\d+/)![0]);
      expect(unreadAfter).toBe(unreadBefore - 1);
    }
    // Mark all read → unread view empties.
    await corp.getByRole('button', {name: 'Mark all as read', exact: true}).click();
    await expect(corp.getByText('Unread (0)')).toBeVisible({timeout: 60_000});
    await corp.reload();
    await expect(corp.getByText('Unread (0)')).toBeVisible();

    // Nodal officer got the "interest received" notification for the new interest.
    const nodal = await as(browser, 'nodal');
    await open(nodal, '/notifications?type=INTEREST_RECEIVED');
    await expect(nodal.getByRole('listitem').first()).toBeVisible();
  });

  test('3b. nodal records a partnership from the interest; it shows for corporate and agency', async ({browser}) => {
    const nodal = await as(browser, 'nodal');
    const ref = `E2E/MoU/${S.stamp}`;
    if (!S.partnershipId) {
      await open(nodal, `/admin/partnerships/new?interest=${S.interestId}`);
      await expect(nodal.getByText(new RegExp(S.stamp)).first()).toBeVisible(); // project pre-selected from the interest
      await field(nodal, 'Implementing agency').click();
      await nodal.getByRole('option', {name: /Sahyog/}).first().click();
      await nodal.keyboard.press('Escape');
      await field(nodal, 'Agreement / MoU reference').fill(ref);
      await fillDate(nodal, 'Effective date', today());
      await nodal.getByRole('button', {name: 'Record partnership', exact: true}).click();
      await nodal.waitForURL(/\/admin\/partnerships\/[0-9a-f-]{36}$/, {timeout: 120_000});
      S.partnershipId = new URL(nodal.url()).pathname.split('/').pop()!;
      save();
    }
    await open(nodal, '/admin/partnerships');
    await expectText(nodal, ref);
    await open(nodal, `/admin/partner-interests/${S.interestId}`);
    await expectText(nodal, 'Converted to a partnership record');
    await open(nodal, `/admin/projects/${S.projectId}`);
    await expectStatus(nodal, 'Partnership formalized');

    const corp = await as(browser, 'corporate');
    await open(corp, '/corporate/partnerships');
    await expectText(corp, ref);
    const agency = await as(browser, 'agency');
    await open(agency, '/agency/projects');
    await expectText(agency, S.title);
  });

  /* ── 4. Milestones ── */
  test('4. nodal creates and updates a milestone; the progress shows in monitoring', async ({browser}) => {
    const nodal = await as(browser, 'nodal');
    const ms = `E2E milestone tank foundation ${S.stamp}`;
    await open(nodal, `/admin/partnerships/${S.partnershipId}`);
    if (!(await nodal.getByText(ms).count())) {
      await nodal.getByRole('button', {name: 'Add milestone', exact: true}).first().click();
      const dialog = nodal.getByRole('dialog');
      await field(dialog, 'Title').fill(ms);
      await field(dialog, 'Deliverable and evidence expected').fill('Foundation cast; photographs and measurement book entry.');
      await fillDate(dialog, 'Due date', daysFromNow(60));
      await dialog.getByRole('button', {name: 'Add milestone', exact: true}).click();
      await expect(dialog).toBeHidden({timeout: 60_000});
    }
    await nodal.reload();
    await hydrated(nodal);
    const row = nodal.getByRole('row').filter({hasText: ms});
    await expect(row).toBeVisible();
    await row.getByRole('button', {name: 'Update', exact: true}).click();
    const dialog = nodal.getByRole('dialog');
    await choose(dialog, nodal, 'Status', /^In progress$/);
    await field(dialog, 'Progress').fill('40');
    await dialog.getByRole('button', {name: 'Save changes', exact: true}).click();
    await expect(dialog).toBeHidden({timeout: 60_000});
    await nodal.reload();
    await expect(nodal.getByRole('row').filter({hasText: ms})).toContainText('40%');
    await expect(nodal.getByRole('row').filter({hasText: ms})).toContainText('In progress');

    // Monitoring → milestones view for the project.
    await open(nodal, `/admin/monitoring?view=milestones&project=${S.projectId}`);
    await expectText(nodal, ms);
    await expect(nodal.getByRole('progressbar', {name: `${ms} progress`})).toHaveAttribute('aria-valuenow', '40');
    // Project work item → average milestone progress.
    await open(nodal, `/admin/projects/${S.projectId}?tab=milestones`);
    await expect(nodal.getByRole('progressbar', {name: 'Average milestone progress'})).toHaveAttribute('aria-valuenow', '40');
    // Public project page reflects it too (work done 40%).
    const pub = await anon(browser);
    await pub.goto(`/projects?q=${S.stamp}&view=list`);
    await expect(pub.getByRole('row').filter({hasText: S.title})).toContainText('40%');
  });

  /* ── 2. Agency financial + impact reporting, with district review ── */
  test('2a. agency submits an impact observation; nodal defines the indicator and accepts the observation', async ({browser}) => {
    const nodal = await as(browser, 'nodal');
    await open(nodal, `/admin/impact?q=${encodeURIComponent(S.stamp)}`);
    if (!(await nodal.getByRole('heading', {name: S.indicatorName}).count())) {
      await nodal.getByRole('button', {name: 'Define indicator', exact: true}).click();
      const d = nodal.getByRole('dialog');
      await field(d, 'Project').click();
      await nodal.keyboard.type(S.stamp);
      await nodal.getByRole('option', {name: new RegExp(S.stamp)}).first().click();
      await field(d, 'Indicator name').fill(S.indicatorName);
      await field(d, 'Definition').fill('Households in the tola with a working household tap.');
      await field(d, 'Unit').fill('households');
      await field(d, 'Baseline').fill('0');
      await field(d, 'Target').fill('40');
      await field(d, 'Methodology').fill('Door-to-door count by the agency, sample-checked by the department.');
      await d.getByRole('button', {name: 'Save indicator', exact: true}).click();
      await expect(d).toBeHidden({timeout: 60_000});
      await nodal.reload();
    }
    await expect(nodal.getByRole('heading', {name: S.indicatorName})).toBeVisible();

    const agency = await as(browser, 'agency');
    await open(agency, '/agency/impact');
    await choose(agency, agency, 'Indicator', new RegExp(S.indicatorName));
    await field(agency, 'Actual value').fill('12');
    await field(agency, 'How was this measured?').fill(`Door-to-door count (E2E ${S.stamp}).`);
    await field(agency, 'Evidence source').fill(`Survey sheet E2E ${S.stamp}`);
    await agency.getByRole('button', {name: 'Submit observation', exact: true}).click();
    const row = () => agency.getByRole('row').filter({hasText: S.indicatorName});
    await expect(row()).toContainText('12 households', {timeout: 60_000});
    await agency.reload();
    await expect(row()).toContainText('12 households');
    await expect(row()).toContainText('Submitted');

    await open(nodal, `/admin/impact?q=${encodeURIComponent(S.stamp)}`);
    await expect(nodal.getByText(`Evidence: Survey sheet E2E ${S.stamp}`).first()).toBeVisible();
    captureNextAction(nodal, 'reviewObservation');
    await nodal.getByRole('button', {name: 'Accept', exact: true}).first().click();
    const dialog = nodal.getByRole('dialog');
    await field(dialog, 'Review remarks').fill(`Sample-checked (E2E ${S.stamp}).`);
    await dialog.getByRole('button', {name: 'Accept', exact: true}).click();
    await expect(dialog).toBeHidden({timeout: 60_000});
    await nodal.reload();
    await expect(nodal.getByText(/^12 \(to /).first()).toBeVisible(); // "Latest accepted" now set

    await open(agency, '/agency/impact');
    await expect(agency.getByRole('row').filter({hasText: S.indicatorName})).toContainText('Accepted');
  });

  test('2b. agency submits financial reports; nodal returns one and verifies another', async ({browser}) => {
    const agency = await as(browser, 'agency');
    const agencyRow = (scheme: string) => agency.getByRole('row').filter({hasText: scheme}).first();
    const submit = async (scheme: string, released: string, spent: string) => {
      await open(agency, '/agency/financials');
      if (await agency.getByRole('row').filter({hasText: scheme}).count()) return; // resumed run
      await choose(agency, agency, 'Project', new RegExp(S.stamp));
      await fillNumber(agency, 'Funds released / received (₹ lakh)', released);
      await fillNumber(agency, 'Expenditure incurred (₹ lakh)', spent);
      await fillNumber(agency, 'Other scheme funding (₹ lakh)', '0.5');
      await field(agency, 'Scheme name').fill(scheme);
      await agency.getByRole('button', {name: 'Submit financial report', exact: true}).click();
      await expect(agency.getByText('Report submitted', {exact: true})).toBeVisible({timeout: 60_000});
      await agency.reload();
      await expect(agencyRow(scheme)).toContainText('Submitted');
    };
    const schemeA = `E2E scheme A ${S.stamp}`;
    const schemeB = `E2E scheme B ${S.stamp}`;
    await submit(schemeA, '3', '2');
    await submit(schemeB, '4', '3');

    const nodal = await as(browser, 'nodal');
    const nodalRow = (scheme: string) => nodal.getByRole('row').filter({hasText: scheme}).first();
    // Return report A.
    await open(nodal, `/admin/financials?q=${encodeURIComponent(schemeA)}`);
    if (!(await nodalRow(schemeA).textContent())!.includes('Returned')) {
      await nodalRow(schemeA).getByRole('button', {name: 'Return', exact: true}).click();
      const d = nodal.getByRole('dialog');
      await field(d, 'What must be corrected').fill(`Attach the utilisation certificate (E2E ${S.stamp}).`);
      await d.getByRole('button', {name: 'Return report', exact: true}).click();
      await expect(d).toBeHidden({timeout: 60_000});
      await nodal.reload();
    }
    await expect(nodalRow(schemeA)).toContainText('Returned');
    // Verify report B (reported ₹3 lakh; verify ₹2.5 lakh).
    await open(nodal, `/admin/financials?q=${encodeURIComponent(schemeB)}`);
    if (!(await nodalRow(schemeB).textContent())!.includes('Verified')) {
      await nodalRow(schemeB).getByRole('button', {name: 'Verify', exact: true}).click();
      const d = nodal.getByRole('dialog');
      await fillNumber(d, 'Expenditure verified (₹)', '250000');
      await d.getByRole('button', {name: 'Record verification', exact: true}).click();
      await expect(d).toBeHidden({timeout: 60_000});
      await nodal.reload();
    }
    await expect(nodalRow(schemeB)).toContainText('Verified');
    await expect(nodalRow(schemeB)).toContainText('2,50,000');

    await open(agency, '/agency/financials');
    await expect(agencyRow(schemeA)).toContainText('Returned');
    await expect(agencyRow(schemeA)).toContainText('utilisation certificate');
    await expect(agencyRow(schemeB)).toContainText('Verified');
    await expect(agencyRow(schemeB)).toContainText('2,50,000');
  });

  /* ── 1. Documents (R2) ── */
  test('1. documents: upload to R2, authorized download with exact bytes, and denial for others', async ({browser}) => {
    const nodal = await as(browser, 'nodal');
    const restrictedTitle = `E2E restricted estimate ${S.stamp}`;
    const publicTitle = `E2E public DPR ${S.stamp}`;
    const restrictedBytes = Buffer.concat([MIN_PDF, Buffer.from(`% restricted ${S.stamp}\n`)]);
    const publicBytes = Buffer.concat([MIN_PDF, Buffer.from(`% public ${S.stamp}\n`)]);

    await open(nodal, `/admin/projects/${S.projectId}?tab=documents`);
    // Server-side validation: a fake PDF is rejected.
    await uploadDoc(nodal, {name: 'fake.pdf', title: `E2E fake ${S.stamp}`, bytes: Buffer.from('not a pdf at all')});
    await expectText(nodal, 'The file is not a valid PDF.');

    if (!(await nodal.getByRole('link', {name: restrictedTitle}).count())) {
      await open(nodal, `/admin/projects/${S.projectId}?tab=documents`);
      await uploadDoc(nodal, {name: 'estimate.pdf', title: restrictedTitle, bytes: restrictedBytes, classification: 'Restricted'});
      await expect(nodal.getByRole('link', {name: restrictedTitle})).toBeVisible({timeout: 60_000});
    }
    if (!(await nodal.getByRole('link', {name: publicTitle}).count())) {
      await uploadDoc(nodal, {name: 'dpr.pdf', title: publicTitle, bytes: publicBytes, classification: 'Public'});
      await expect(nodal.getByRole('link', {name: publicTitle})).toBeVisible({timeout: 60_000});
    }
    await nodal.reload();
    const restrictedHref = await docHref(nodal, restrictedTitle);
    const publicHref = await docHref(nodal, publicTitle);

    const check = async (res: APIResponse, bytes: Buffer) => {
      expect(res.status()).toBe(200);
      expect(res.headers()['content-type']).toBe('application/pdf');
      expect(res.headers()['content-disposition']).toContain('attachment');
      expect(Buffer.compare(await res.body(), bytes)).toBe(0);
    };
    await check(await nodal.request.get(restrictedHref), restrictedBytes);
    // Clicking the link in the UI downloads the same file.
    const dl = nodal.waitForEvent('download');
    await nodal.getByRole('link', {name: restrictedTitle}).first().click();
    const file = await (await dl).path();
    expect(Buffer.compare(fs.readFileSync(file), restrictedBytes)).toBe(0);

    // Anonymous visitor: public document yes, restricted no.
    const pub = await anon(browser);
    await check(await pub.request.get(publicHref), publicBytes);
    expect((await pub.request.get(restrictedHref)).status()).toBe(404);
    await pub.goto(`/projects/${S.projectSlug}`);
    await expect(pub.getByRole('link', {name: publicTitle})).toBeVisible();
    await expect(pub.getByRole('link', {name: restrictedTitle})).toHaveCount(0);
    // Corporate funder and implementing agency are partners but restricted documents stay internal.
    const corp = await as(browser, 'corporate');
    expect((await corp.request.get(restrictedHref)).status()).toBe(404);
    // The owning department's submitter cannot read RESTRICTED documents (reviewers only).
    const sub = await as(browser, 'submitter');
    expect((await sub.request.get(restrictedHref)).status()).toBe(404);

    // Organization document uploaded by the agency: visible to itself and the district, not to another org.
    const agency = await as(browser, 'agency');
    const orgTitle = `E2E registration certificate ${S.stamp}`;
    const orgBytes = Buffer.concat([MIN_PDF, Buffer.from(`% org ${S.stamp}\n`)]);
    await open(agency, '/agency/documents');
    if (!(await agency.getByRole('link', {name: orgTitle}).count())) {
      await uploadDoc(agency, {name: 'registration.pdf', title: orgTitle, bytes: orgBytes});
      await expect(agency.getByRole('link', {name: orgTitle})).toBeVisible({timeout: 60_000});
    }
    await agency.reload();
    const orgHref = await docHref(agency, orgTitle);
    await check(await agency.request.get(orgHref), orgBytes);
    await check(await nodal.request.get(orgHref), orgBytes);
    expect((await corp.request.get(orgHref)).status()).toBe(404);
    expect((await pub.request.get(orgHref)).status()).toBe(404);
    // Upload API refuses a corporate user attaching a document to another organization.
    const forbidden = await corp.request.post('/api/documents', {
      multipart: {file: {name: 'x.pdf', mimeType: 'application/pdf', buffer: MIN_PDF}, documentType: 'OTHER', title: 'E2E should be refused', organizationId: '00000000-0000-4000-8000-000000000000'},
    });
    expect(forbidden.status()).toBe(403);
  });

  /* ── 5. User administration ── */
  test('5. super admin creates a user, changes role, deactivates; sign-in follows; role matrix page', async ({browser}) => {
    const admin = await as(browser, 'admin');
    await open(admin, `/admin/users?q=${encodeURIComponent(NEW_USER_EMAIL)}`);
    if (!(await admin.getByRole('row').filter({hasText: NEW_USER_EMAIL}).count())) {
      await admin.getByRole('button', {name: 'Add user', exact: true}).click();
      const d = admin.getByRole('dialog');
      await field(d, 'Full name').fill(`E2E Officer ${S.stamp}`);
      await field(d, 'Official email').fill(NEW_USER_EMAIL);
      await choose(d, admin, 'Role', /^Department submitter/);
      await choose(d, admin, 'Department', /Education/);
      await field(d, 'Temporary password').fill(TEMP_PASSWORD);
      await d.getByRole('button', {name: 'Create user', exact: true}).click();
      await expect(d.getByText('User created', {exact: true})).toBeVisible({timeout: 60_000});
      await d.getByRole('button', {name: 'Done', exact: true}).click();
      await admin.reload();
    }
    const row = () => admin.getByRole('row').filter({hasText: NEW_USER_EMAIL});
    await expect(row()).toContainText('Department submitter');

    // The new user can sign in and lands in the department workspace.
    const u = await anon(browser);
    expect(await signInEmail(u, NEW_USER_EMAIL, TEMP_PASSWORD)).toBe('ok');
    expect(u.url()).toMatch(/\/department\//);

    // Change role → auditor; after signing in again the user lands in the admin workspace, read-only.
    await hydrated(admin);
    await row().getByRole('button', {name: 'Manage'}).click();
    await admin.getByRole('menuitem', {name: /^Change role/}).click();
    let d = admin.getByRole('dialog');
    await choose(d, admin, 'New role', /^Auditor/);
    await field(d, 'Reason (recorded in the audit trail)').fill(`E2E role change ${S.stamp}`);
    await d.getByRole('button', {name: 'Change role', exact: true}).click();
    await expect(d).toBeHidden({timeout: 60_000});
    await admin.reload();
    await expect(row()).toContainText('Auditor');
    expect(await signInEmail(u, NEW_USER_EMAIL, TEMP_PASSWORD)).toBe('ok');
    expect(u.url()).toMatch(/\/admin\//);
    await u.goto('/admin/settings');
    await expect(u).toHaveURL(/\/access-denied/);

    // Deactivate → sign-in refused, existing session ended.
    await hydrated(admin);
    await row().getByRole('button', {name: 'Manage'}).click();
    await admin.getByRole('menuitem', {name: /^Deactivate/}).click();
    d = admin.getByRole('dialog');
    await d.getByRole('button', {name: 'Deactivate', exact: true}).click();
    await expect(d).toBeHidden({timeout: 60_000});
    await admin.reload();
    await expect(row()).toContainText(/Inactive|Deactivated/);
    await u.goto('/admin/dashboard');
    await expect(u).toHaveURL(/\/login/);
    expect(await signInEmail(u, NEW_USER_EMAIL, TEMP_PASSWORD)).toBe('rejected');

    // Permission matrix.
    await open(admin, '/admin/users/roles');
    await expect(admin.getByRole('heading', {name: 'Permission matrix'}).first()).toBeVisible();
    await expectText(admin, 'Record competent-authority decision (approve for listing / reject)');
    await expectText(admin, 'Competent authority');
  });

  /* ── 6. Organization registration and verification ── */
  test('6. a new agency registers via /register; nodal verifies it; status changes for the org', async ({browser}) => {
    const page = await anon(browser);
    const fresh = !fs.existsSync(path.join(AUTH_DIR, `org-${S.stamp}.json`));
    if (!(await (async () => fs.existsSync(path.join(AUTH_DIR, `org-${S.stamp}.json`)))())) {
      await page.goto('/register?kind=agency');
      await hydrated(page);
      await field(page, 'Legal name').fill(S.newOrgName);
      await field(page, 'Your name').fill(`E2E Coordinator ${S.stamp}`);
      await field(page, 'Work email').fill(S.newOrgEmail);
      await field(page, 'Password').fill(TEMP_PASSWORD);
      await field(page, 'Confirm password').fill(TEMP_PASSWORD);
      await page.getByRole('checkbox', {name: /I accept the terms of use/}).check();
      await page.getByRole('button', {name: 'Create account', exact: true}).click();
      await page.waitForURL(/\/agency\/dashboard/, {timeout: 120_000});
      await page.context().storageState({path: path.join(AUTH_DIR, `org-${S.stamp}.json`)});
    } else {
      await page.context().addCookies(JSON.parse(fs.readFileSync(path.join(AUTH_DIR, `org-${S.stamp}.json`), 'utf8')).cookies);
    }
    await open(page, '/agency/profile');
    if (fresh) await expectText(page, 'Verification pending');

    const nodal = await as(browser, 'nodal');
    await open(nodal, `/admin/implementing-agencies?q=${encodeURIComponent(S.newOrgName)}`);
    const link = nodal.getByRole('link', {name: S.newOrgName, exact: true}).first();
    await expect(link).toBeVisible();
    await open(nodal, (await link.getAttribute('href'))!);
    await choose(nodal, nodal, 'Outcome', /^Verified$/);
    await field(nodal, 'Source / evidence checked').fill(`Registration certificate checked (E2E ${S.stamp})`);
    await nodal.getByRole('button', {name: 'Save verification outcome', exact: true}).click();
    await expectText(nodal, 'Verification status recorded.');
    await nodal.reload();
    await expect(nodal.getByText('Verified', {exact: true}).first()).toBeVisible();
    await expectText(nodal, `Registration certificate checked (E2E ${S.stamp})`);

    await open(page, '/agency/profile');
    await expectText(page, 'Verified');
    await expect(page.getByText('Verification pending')).toHaveCount(0);
  });

  /* ── 7. Contact form → inbox ── */
  test('7. public contact message appears in the admin inbox', async ({browser}) => {
    const page = await anon(browser);
    const msg = `E2E contact message ${S.stamp}: please add Gola block water projects.`;
    await page.goto('/contact');
    await hydrated(page);
    await field(page, 'Your name').fill(`E2E Visitor ${S.stamp}`);
    await field(page, 'Email address').fill(`e2e-contact-${S.stamp}@example.org`);
    await field(page, 'Message').fill(msg);
    await page.getByRole('button', {name: 'Send message', exact: true}).click();
    await expectText(page, /Thank you\. Your message has reached the District CSR Cell\.|Message sent\./);

    for (const role of ['admin', 'nodal'] as const) {
      const p = await as(browser, role);
      await open(p, `/admin/inbox?q=${encodeURIComponent(S.stamp)}`);
      await expectText(p, msg);
    }
  });

  /* ── 10. Password reset request ── */
  test('10. forgot-password returns the success screen', async ({browser}) => {
    const page = await anon(browser);
    await page.goto('/forgot-password');
    await hydrated(page);
    await field(page, 'Email address').fill(ACCOUNTS.auditor);
    const resp = page.waitForResponse((r) => r.url().includes('/api/auth/') && r.request().method() === 'POST');
    await page.getByRole('button', {name: 'Send reset link', exact: true}).click();
    const r = await resp;
    test.info().annotations.push({type: 'reset-request', description: `${r.url()} → HTTP ${r.status()}`});
    await expectText(page, 'If an account exists for that email, we have sent a reset link.');
  });

  /* ── 11. Settings ── */
  test('11. admin saves the public disclaimer, it shows in the public footer, then it is restored', async ({browser}) => {
    const admin = await as(browser, 'admin');
    await open(admin, '/admin/settings');
    const box = field(admin, 'Public disclaimer');
    const original = await box.inputValue();
    const changed = `E2E disclaimer ${S.stamp}: illustrative platform; figures are reported by partners.`;
    const saveBtn = admin.getByRole('button', {name: 'Save', exact: true}).nth(2);
    try {
      await box.fill(changed);
      await saveBtn.click();
      await expectText(admin, 'Setting saved.');
      await admin.reload();
      await expect(field(admin, 'Public disclaimer')).toHaveValue(changed);
      const pub = await anon(browser);
      await pub.goto('/');
      await expect(pub.getByText(changed, {exact: true})).toBeVisible();
      await pub.goto('/projects');
      await expect(pub.getByText(changed, {exact: true})).toBeVisible();
    } finally {
      await open(admin, '/admin/settings');
      const b = field(admin, 'Public disclaimer');
      if ((await b.inputValue()) !== original) {
        await b.fill(original);
        await admin.getByRole('button', {name: 'Save', exact: true}).nth(2).click();
        await expectText(admin, 'Setting saved.');
      }
    }
    await admin.reload();
    await expect(field(admin, 'Public disclaimer')).toHaveValue(original);
  });

  test('11b. the other saved settings take effect (contact-page support note, milestone due-soon window)', async ({browser}) => {
    const admin = await as(browser, 'admin');
    const SETTINGS = {due: {label: 'Milestone “due soon” window (days)', nth: 0}, note: {label: 'Support contact note', nth: 3}} as const;
    const setValue = async (k: keyof typeof SETTINGS, value: string) => {
      await open(admin, '/admin/settings');
      const box = field(admin, SETTINGS[k].label);
      if ((await box.inputValue()) === value) return;
      await box.fill(value);
      if (k === 'due') await box.press('Tab');
      await admin.getByRole('button', {name: 'Save', exact: true}).nth(SETTINGS[k].nth).click();
      await expectText(admin, 'Setting saved.');
    };
    await open(admin, '/admin/settings');
    const original = {due: await field(admin, SETTINGS.due.label).inputValue(), note: await field(admin, SETTINGS.note.label).inputValue()};
    const note = `E2E support note ${S.stamp}: District CSR Cell, Collectorate, Ramgarh.`;
    try {
      await setValue('note', note);
      await setValue('due', '75');
      await admin.reload();
      await expect(field(admin, SETTINGS.note.label)).toHaveValue(note);
      await expect(field(admin, SETTINGS.due.label)).toHaveValue('75');
      // "Shown on the contact page."
      const pub = await anon(browser);
      await pub.goto('/contact');
      await expect(pub.getByText(note, {exact: true}), 'support_contact_note is shown on /contact').toBeVisible();
      // Our milestone is due in 60 days: with a 75-day window it must count as "due soon".
      const nodal = await as(browser, 'nodal');
      await open(nodal, `/admin/monitoring?view=milestones&project=${S.projectId}&timing=DUE_SOON`);
      await expect(nodal.getByText(`E2E milestone tank foundation ${S.stamp}`).first(), 'milestone_due_soon_days drives the due-soon window').toBeVisible();
    } finally {
      await setValue('note', original.note);
      await setValue('due', original.due);
    }
  });

  /* ── 12. Reports ── */
  test('12a. every report type × format downloads a valid file from /admin/reports', async ({browser}) => {
    const nodal = await as(browser, 'nodal');
    await open(nodal, '/admin/reports');
    const types = ['Project portfolio report', 'Block-wise report', 'Sector-wise report', 'Department-wise report', 'Organization-wise report', 'Financial report', 'Physical progress report', 'Impact assessment report', 'Delayed projects report', 'Quarterly summary', 'Annual summary'];
    const LABEL = {pdf: 'PDF', xlsx: 'Excel', csv: 'CSV'} as const;
    for (const t of types) {
      const card = nodal.locator('div').filter({has: nodal.getByRole('heading', {name: t, exact: true})}).filter({has: nodal.getByRole('link', {name: 'CSV'})}).last();
      for (const f of ['pdf', 'xlsx', 'csv'] as const) {
        const dl = nodal.waitForEvent('download');
        await card.getByRole('link', {name: LABEL[f], exact: true}).click();
        const d = await dl;
        expect(d.suggestedFilename(), `${t} ${f}`).toMatch(new RegExp(`\\.${f}$`));
        expectFile(fs.readFileSync((await d.path())!), f, `${t} (${f})`);
      }
    }
  });

  test('12b. department and public report pages download valid files', async ({browser}) => {
    const sub = await as(browser, 'submitter');
    await open(sub, '/department/reports');
    const links = sub.getByRole('link', {name: /^(PDF|Excel|CSV)$/});
    const n = await links.count();
    expect(n).toBeGreaterThan(0);
    for (let i = 0; i < n; i++) {
      const dl = sub.waitForEvent('download');
      await links.nth(i).click();
      const d = await dl;
      const ext = d.suggestedFilename().split('.').pop() as 'pdf' | 'csv' | 'xlsx';
      expectFile(fs.readFileSync((await d.path())!), ext, `department ${d.suggestedFilename()}`);
    }
    const pub = await anon(browser);
    await pub.goto('/reports');
    await hydrated(pub);
    const pl = pub.locator('a[href^="/api/reports/public"]');
    const pn = await pl.count();
    expect(pn).toBeGreaterThanOrEqual(12);
    for (let i = 0; i < pn; i++) {
      const dl = pub.waitForEvent('download');
      await pl.nth(i).click();
      const d = await dl;
      const ext = d.suggestedFilename().split('.').pop() as 'pdf' | 'csv' | 'xlsx';
      expectFile(fs.readFileSync((await d.path())!), ext, `public ${d.suggestedFilename()}`);
    }
  });

  test('12c. the public CSV export from /projects honours the directory filters', async ({browser}) => {
    const pub = await anon(browser);
    const cases = [`village=${encodeURIComponent(S.village)}`, 'funding=SEEKING', 'schedule=NOT_STARTED', 'budgetBand=lt10l'];
    for (const qs of cases) {
      await pub.goto(`/projects?${qs}`);
      await hydrated(pub);
      const {n} = await projectCount(pub);
      const dl = pub.waitForEvent('download');
      await pub.getByRole('link', {name: /Download/}).first().click();
      const d = await dl;
      const rows = parseCsv(fs.readFileSync((await d.path())!, 'utf8'));
      const header = rows.findIndex((r) => r.includes('Reference'));
      const refs = rows.slice(header + 1).filter((r) => /^[A-Z]+[-/]/.test(r[0] ?? ''));
      expect.soft(refs.length, `CSV rows for /projects?${qs} must equal the ${n} projects shown`).toBe(n);
    }
  });

  /* ── 13. Filters ── */
  test('13. public filters really filter on /projects, /map and /impact', async ({browser}) => {
    const pub = await anon(browser);
    await pub.goto('/projects?view=list');
    const {all} = await projectCount(pub);

    // Village: exactly our project, and the card shows the village.
    await pub.goto(`/projects?village=${encodeURIComponent(S.village)}`);
    expect((await projectCount(pub)).n).toBe(1);
    await expect(pub.getByText(new RegExp(S.village)).first()).toBeVisible();

    // Funding / schedule / progress: each listed row shows the matching label.
    const LIST_CHECKS: Array<[string, RegExp]> = [
      ['funding=SEEKING', /Looking for funds/],
      ['funding=FUNDED', /CSR funded/],
      ['schedule=NOT_STARTED', /Not started yet/],
      ['schedule=ON_TRACK', /On track/],
      ['progress=none', /^—$|^0%$/],
      ['progress=p25to50', /^(2[6-9]|[34]\d|50)%$/],
    ];
    for (const [qs, re] of LIST_CHECKS) {
      await pub.goto(`/projects?view=list&${qs}`);
      const {n} = await projectCount(pub);
      expect(n, qs).toBeLessThanOrEqual(all);
      const rows = pub.locator('tbody tr');
      const shown = await rows.count();
      expect(shown, `${qs}: rows shown`).toBe(Math.min(n, 9));
      for (let i = 0; i < shown; i++) {
        const cells = rows.nth(i).locator('td');
        const text = qs.startsWith('progress') ? (await cells.nth(5).locator('span, p').first().textContent())!.trim() : (await rows.nth(i).textContent())!;
        expect(text, `${qs} row ${i}`).toMatch(re);
      }
    }
    // Our project (40% done, partnership recorded) is found by its own derived values.
    await pub.goto(`/projects?view=list&q=${S.stamp}&progress=p25to50&schedule=ON_TRACK`);
    expect((await projectCount(pub)).n).toBe(1);
    await pub.goto(`/projects?view=list&q=${S.stamp}&progress=none`);
    expect((await projectCount(pub)).n).toBe(0);

    // Budget band: estimated cost 7.5 lakh is under 10 lakh.
    await pub.goto(`/projects?q=${S.stamp}&budgetBand=lt10l`);
    expect((await projectCount(pub)).n).toBe(1);
    await pub.goto(`/projects?q=${S.stamp}&budgetBand=gt1cr`);
    expect((await projectCount(pub)).n).toBe(0);

    // Financial year: options partition the directory; each option's count matches its filtered result.
    await pub.goto('/projects');
    const fyNow = (() => {
      const d = new Date();
      const s = d.getUTCMonth() >= 3 ? d.getUTCFullYear() : d.getUTCFullYear() - 1;
      return `${s}-${String((s + 1) % 100).padStart(2, '0')}`;
    })();
    await pub.goto(`/projects?q=${S.stamp}&fy=${fyNow}`);
    const fyCount = (await projectCount(pub)).n;
    await pub.goto(`/projects?q=${S.stamp}&fy=2001-02`);
    expect((await projectCount(pub)).n).toBe(0);
    expect(fyCount, `our project is published in FY ${fyNow}`).toBe(1);

    // UI: clicking a facet option narrows the list (not just URL handling).
    await pub.goto('/projects');
    await hydrated(pub);
    const before = (await projectCount(pub)).n;
    await pub.getByRole('button', {name: /^Sector/}).first().click();
    await pub.getByRole('checkbox', {name: /^Water/}).or(pub.getByRole('option', {name: /^Water/})).first().click();
    await expect(pub).toHaveURL(/sector=WATER/, {timeout: 60_000});
    const after = (await projectCount(pub)).n;
    expect(after).toBeLessThan(before);
    await expect(pub.getByRole('link', {name: new RegExp(`^Open project:.*${S.stamp}`)})).toBeAttached();

    // Map: the count and the per-block cards follow the filters.
    await pub.goto('/map');
    const mapAll = await projectCount(pub);
    await pub.goto(`/map?village=${encodeURIComponent(S.village)}`);
    expect((await projectCount(pub)).n).toBe(1);
    expect(mapAll.n).toBeGreaterThan(1);
    await expect(pub.getByRole('link', {name: 'Ramgarh: 1 projects'})).toBeAttached();
    await pub.goto('/map?sector=WATER_SANITATION');
    const mapWater = (await projectCount(pub)).n;
    expect(mapWater).toBeLessThan(mapAll.n);

    // Impact: the selection KPI and totals follow the filters.
    const kpi = async () => {
      const card = pub.getByText('Projects in selection', {exact: true}).first().locator('xpath=..');
      return Number((await card.innerText()).replace(/[^\d\n]/g, ' ').trim().split(/\s+/)[0]);
    };
    await pub.goto('/impact');
    const impAll = await kpi();
    await pub.goto(`/impact?village=${encodeURIComponent(S.village)}`);
    expect(await kpi()).toBe(1);
    expect(impAll).toBeGreaterThan(1);
    await expect(pub.getByText('180', {exact: true}).first()).toBeVisible(); // our project's target beneficiaries
    await pub.goto('/impact?sector=WATER_SANITATION');
    expect(await kpi()).toBe(mapWater);
  });

  /* ── 14. Language ── */
  test('14. हिन्दी persists across public pages and in a workspace', async ({browser}) => {
    const pub = await anon(browser);
    await pub.goto('/');
    await hydrated(pub);
    await pub.getByRole('radio', {name: 'हिन्दी'}).first().click();
    await expect(pub.locator('html')).toHaveAttribute('lang', 'hi', {timeout: 60_000});
    await pub.goto('/projects');
    await expect(pub.locator('html')).toHaveAttribute('lang', 'hi');
    await expect(pub.getByRole('heading', {level: 1})).toContainText(/[ऀ-ॿ]/);
    await pub.goto('/about');
    await expect(pub.getByRole('heading', {level: 1})).toContainText(/[ऀ-ॿ]/);

    const corp = await as(browser, 'corporate');
    await open(corp, '/corporate/dashboard');
    await corp.getByText('हिन्दी में देखें').first().click();
    await expect(corp.locator('html')).toHaveAttribute('lang', 'hi', {timeout: 60_000});
    await open(corp, '/corporate/projects');
    await expect(corp.locator('html')).toHaveAttribute('lang', 'hi');
    await expect(corp.getByText('View in English').first()).toBeVisible();
    // Restore English for the cached session.
    await corp.getByText('View in English').first().click();
    await expect(corp.locator('html')).toHaveAttribute('lang', 'en', {timeout: 60_000});
    await corp.context().storageState({path: path.join(AUTH_DIR, 'corporate.json')});
  });

  /* ── 15. RBAC negatives ── */
  test('15. each role is denied other roles’ pages, APIs and server actions', async ({browser}) => {
    const pages: Array<[Role, string]> = [
      ['corporate', '/admin/dashboard'],
      ['corporate', '/agency/progress'],
      ['agency', '/department/projects/new'],
      ['agency', '/corporate/saved'],
      ['submitter', '/admin/users'],
      ['reviewer', '/admin/projects'],
      ['auditor', '/admin/settings'],
      ['auditor', '/admin/users'],
      ['admin', '/admin/financials'],
      ['authority', '/admin/users'],
      ['nodal', '/admin/settings'],
    ];
    for (const [role, url] of pages) {
      const p = await as(browser, role);
      await p.goto(url);
      await expect(p, `${role} → ${url}`).toHaveURL(/\/access-denied/);
    }
    // Report API: partners cannot generate reports.
    const corp = await as(browser, 'corporate');
    expect((await corp.request.get('/api/reports/portfolio?format=csv')).status()).toBe(403);
    const pub = await anon(browser);
    expect((await pub.request.get('/api/reports/portfolio?format=csv')).status()).toBe(401);
    expect((await pub.request.get('/api/reports/audit?format=csv')).status()).toBeGreaterThanOrEqual(401);

    // Replayed server actions: same request a privileged role made, sent with an unprivileged session.
    const deny = /"ok":false,"error":"[^"]*(permission|not authori[sz]ed|sign in)/i;
    const r1 = await replayAction(corp, 'decide');
    expect(r1.text, 'corporate replaying the competent-authority approval').toMatch(deny);
    const auditor = await as(browser, 'auditor');
    const r2 = await replayAction(auditor, 'interestStatus');
    expect(r2.text, 'auditor replaying an interest status change').toMatch(deny);
    const agency = await as(browser, 'agency');
    const r3 = await replayAction(agency, 'reviewObservation');
    expect(r3.text, 'agency replaying an observation review').toMatch(deny);
    const admin = await as(browser, 'admin');
    const r4 = await replayAction(admin, 'decide');
    expect(r4.text, 'system admin replaying an approval (no approval authority)').toMatch(deny);
    // Project state unchanged by the replays.
    const nodal = await as(browser, 'nodal');
    await open(nodal, `/admin/projects/${S.projectId}`);
    await expectStatus(nodal, 'Partnership formalized');
  });
});
