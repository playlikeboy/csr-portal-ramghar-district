import {expect, type Page} from '@playwright/test';

export const PASSWORD = process.env.SEED_DEMO_PASSWORD ?? 'Ramgarh@Demo2026';

export const USERS = {
  nodal: 'nodal@demo.ramgarh-csr.in',
  authority: 'authority@demo.ramgarh-csr.in',
  auditor: 'auditor@demo.ramgarh-csr.in',
  submitter: 'education@demo.ramgarh-csr.in',
  reviewer: 'education.review@demo.ramgarh-csr.in',
  corporate: 'csr@damodar.demo',
  agency: 'programs@sahyog.demo',
} as const;

/** Signs in through the real login form and waits for the role's workspace. */
export async function signIn(page: Page, who: keyof typeof USERS) {
  await page.context().clearCookies();
  await page.goto('/login', {waitUntil: 'domcontentloaded'});
  await page.getByLabel('Email address').fill(USERS[who]);
  await page.getByLabel('Password', {exact: true}).fill(PASSWORD);
  await page.getByRole('button', {name: 'Sign in', exact: true}).click();
  await page.waitForURL(/\/(admin|department|corporate|agency)\//, {timeout: 120_000});
  await dismissGuide(page);
}

/** Closes the first-run guide if it opened. */
export async function dismissGuide(page: Page) {
  const skip = page.getByRole('button', {name: 'Skip'});
  if (await skip.isVisible({timeout: 3_000}).catch(() => false)) await skip.click();
}

/** Opens a workflow action, fills reason/reference when asked, and confirms. */
export async function runAction(page: Page, label: string | RegExp, opts: {reason?: string; reference?: string} = {}) {
  await page.getByRole('button', {name: label}).first().click();
  const dialog = page.getByRole('dialog');
  if (await dialog.isVisible({timeout: 3_000}).catch(() => false)) {
    if (opts.reason) {
      const reason = dialog.getByLabel(/reason|remarks|comment/i).first();
      if (await reason.isVisible().catch(() => false)) await reason.fill(opts.reason);
    }
    if (opts.reference) {
      const ref = dialog.getByLabel(/reference/i).first();
      if (await ref.isVisible().catch(() => false)) await ref.fill(opts.reference);
    }
    await dialog.getByRole('button', {name: /confirm|record|submit|save|yes|continue/i}).last().click();
  }
}

export async function expectText(page: Page, text: string | RegExp) {
  await expect(page.getByText(text).first()).toBeVisible();
}
