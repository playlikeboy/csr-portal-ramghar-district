/**
 * The ten critical journeys from the build brief, run in order against a seeded demo database.
 * A new proposal is created with a unique title and carried through the whole workflow.
 */
import {test, expect} from '@playwright/test';
import {signIn, runAction, expectText, expectStatus, field, choose, open, hydrated} from './helpers';

const stamp = Date.now().toString(36);
const TITLE = `E2E solar lights for Marar school ${stamp}`;
const PROGRESS_NOTE = `Tap connections extended to 40 households (E2E ${stamp}).`;
let projectId = '';
let isPublished = false;

test.describe('Ramgarh CSR Connect — critical journeys', () => {
  test('1. public user explores a project', async ({page}) => {
    await page.goto('/', {waitUntil: 'domcontentloaded'});
    await expect(page.getByRole('heading', {level: 1})).toBeVisible();
    await page.goto('/projects');
    await hydrated(page);
    // Cards expose one visually hidden link per project; follow its href.
    const firstProject = page.getByRole('link', {name: /^Open project:/}).first();
    await expect(firstProject).toBeAttached();
    const href = await firstProject.getAttribute('href');
    expect(href).toMatch(/^\/projects\/[\w-]+$/);
    await page.goto(href!);
    await expect(page.getByRole('heading', {level: 1})).toBeVisible();
    await expectText(page, /Illustrative Demo Data/i);
  });

  test.describe.serial('proposal hand-off chain', () => {
    test('2. department user submits a project', async ({page}) => {
      await signIn(page, 'submitter');
      await open(page, '/department/projects/new');
      const next = page.getByRole('button', {name: 'Next', exact: true});

      // Step 1: basics
      await field(page, 'Project title').fill(TITLE);
      await choose(page, page, 'Sector', /^Education/);
      await next.click();
      // Step 2: need
      await field(page, 'Need / problem statement').fill('Students study after dark without reliable light; illustrative E2E record.');
      await field(page, 'Objectives').fill('Provide dependable lighting for evening study hours.');
      await field(page, 'Proposed intervention').fill('Install solar study lamps and two solar street lights at the school.');
      await next.click();
      // Step 3: location
      await choose(page, page, 'Block', /^Ramgarh$/);
      await next.click();
      // Step 4: beneficiaries
      await field(page, 'Target beneficiaries').fill('240');
      await field(page, 'How was the number estimated?').fill('School enrolment register for classes 6 to 10.');
      await next.click();
      // Step 5: budget & timeline
      await field(page, 'Estimated project cost').fill('350000');
      await field(page, 'Expected duration').fill('6');
      await next.click();
      // Step 6: results & sustainability
      await field(page, 'Operation & maintenance plan').fill('School management committee maintains the lamps from its annual grant.');
      await next.click();
      // Step 7: review and submit
      const submit = page.getByRole('button', {name: 'Save & submit for review', exact: true});
      await expect(submit).toBeEnabled();
      await submit.click();
      await page.waitForURL(/\/department\/projects\/[0-9a-f-]{36}$/, {timeout: 120_000});
      projectId = new URL(page.url()).pathname.split('/').pop()!;
      await expectText(page, TITLE);
      await expectStatus(page, 'Submitted');
    });

    test('3. department reviewer reviews and returns the proposal', async ({page}) => {
      test.skip(!projectId, 'needs journey 2');
      await signIn(page, 'reviewer');
      await open(page, `/department/projects/${projectId}`);
      await runAction(page, 'Start department review');
      await expectStatus(page, 'Under review');
      await runAction(page, 'Return for changes', {reason: 'Attach the technical estimate (E2E).'});
      await expectStatus(page, 'Changes requested');
    });

    test('4. resubmission, verification and nodal recommendation', async ({page}) => {
      test.skip(!projectId, 'needs journey 2');
      await signIn(page, 'submitter');
      await open(page, `/department/projects/${projectId}`);
      await field(page, 'What did you change?').fill('Estimate attached (E2E).');
      await page.getByRole('button', {name: 'Resubmit for review', exact: true}).click();
      await expectStatus(page, 'Submitted');

      await signIn(page, 'reviewer');
      await open(page, `/department/projects/${projectId}`);
      await runAction(page, 'Start department review');
      await expectStatus(page, 'Under review');
      await open(page, `/department/projects/${projectId}?view=review`);
      await field(page, 'Verification remarks').fill('Site and estimate verified (E2E).');
      await page.getByRole('button', {name: 'Verify & recommend to district', exact: true}).click();
      await expectText(page, 'Site and estimate verified (E2E).');

      await signIn(page, 'nodal');
      await open(page, `/admin/projects/${projectId}?tab=review`);
      await runAction(page, 'Recommend to competent authority', {reason: 'Recommended for listing (E2E).'});
      await expectStatus(page, 'Recommended');
    });

    test('5. competent authority records the decision', async ({page}) => {
      test.skip(!projectId, 'needs journey 2');
      await signIn(page, 'authority');
      await open(page, `/admin/projects/${projectId}?tab=review`);
      await runAction(page, 'Record approval for listing', {reason: 'Approved for listing (E2E).', reference: `E2E/DC/${stamp}`});
      await expectStatus(page, 'Approved for listing');
    });

    test('6. nodal officer publishes the project', async ({page}) => {
      test.skip(!projectId, 'needs journey 2');
      await signIn(page, 'nodal');
      await open(page, `/admin/projects/${projectId}?tab=review`);
      await runAction(page, 'Publish to project directory');
      await expectStatus(page, 'Open for partnership');
      isPublished = true;
    });
  });

  test('7. corporate user discovers the project and expresses interest', async ({page}) => {
    test.skip(!isPublished, 'needs the project published by journey 6');
    await signIn(page, 'corporate');
    await open(page, `/corporate/projects?q=${stamp}`);
    await page.getByRole('link', {name: 'View details', exact: true}).first().click();
    await page.waitForURL(new RegExp(`/corporate/projects/${projectId}`));
    await expectText(page, TITLE);
    await page.getByRole('button', {name: 'Express interest', exact: true}).first().click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await field(dialog, 'What would you like to discuss?').fill('Interested in funding solar lights for the first phase (E2E).');
    await dialog.getByRole('checkbox').first().check();
    await dialog.getByRole('button', {name: 'Submit interest', exact: true}).click();
    await expect(dialog).toBeHidden({timeout: 60_000});
    await open(page, '/corporate/interests');
    await expectText(page, TITLE);
  });

  test('8. implementing agency submits a progress update', async ({page}) => {
    await signIn(page, 'agency');
    await open(page, '/agency/progress');
    await field(page, 'What was achieved in this period?').fill(PROGRESS_NOTE);
    await page.getByRole('button', {name: 'Submit update', exact: true}).click();
    await expectText(page, 'Update submitted for district review');
    await page.reload();
    await expectText(page, PROGRESS_NOTE);
  });

  test('9. district officer reviews progress', async ({page}) => {
    await signIn(page, 'nodal');
    await open(page, `/admin/monitoring?view=updates&q=${encodeURIComponent(`E2E ${stamp}`)}`);
    await expectText(page, PROGRESS_NOTE);
    await page.getByRole('button', {name: 'Accept', exact: true}).first().click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await field(dialog, 'Review remarks').fill('Verified against photographs (E2E).');
    await dialog.getByRole('button', {name: 'Accept', exact: true}).click();
    await expect(dialog).toBeHidden({timeout: 60_000});
    await page.reload();
    await expectText(page, /Verified against photographs \(E2E\)\./);
    await expect(page.getByRole('button', {name: 'Accept', exact: true})).toHaveCount(0);
  });

  test('10. auditor opens the audit trail and reports download', async ({page}) => {
    await signIn(page, 'auditor');
    await open(page, '/admin/audit-logs');
    await expect(page.getByRole('heading', {name: 'Audit trail'}).first()).toBeVisible();
    await expect(page.getByRole('cell').filter({hasText: /^(project|document|user|report|auth)\./}).first()).toBeVisible();
    await open(page, '/admin/reports');
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('link', {name: 'CSV', exact: true}).first().click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.csv$/);
  });
});
