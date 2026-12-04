import {expect, type Locator, type Page} from '@playwright/test';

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

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Finds a form control by the start of its label. Astryx appends "• Required" / "• Optional" to labels,
 * so exact label matches fail; anchor on the beginning instead.
 */
export function field(scope: Page | Locator, label: string): Locator {
  return scope.getByLabel(new RegExp(`^${esc(label)}`)).first();
}

/** Signs in through the real login form and waits for the role's workspace. */
export async function signIn(page: Page, who: keyof typeof USERS) {
  await page.context().clearCookies();
  await page.goto('/login', {waitUntil: 'domcontentloaded'});
  await hydrated(page);
  await field(page, 'Email address').fill(USERS[who]);
  await field(page, 'Password').fill(PASSWORD);
  const workspace = /\/(admin|department|corporate|agency)\//;
  const throttled = page.getByText('Too many attempts');
  for (let attempt = 0; ; attempt++) {
    await page.getByRole('button', {name: 'Sign in', exact: true}).click();
    await Promise.race([page.waitForURL(workspace, {timeout: 120_000}), throttled.waitFor({timeout: 120_000})]);
    if (workspace.test(page.url())) break;
    // Sign-in is rate limited (8 per minute per IP, by design). The journeys sign in often; wait out the window.
    if (attempt >= 2) throw new Error('Sign-in still rate limited after waiting.');
    await page.waitForTimeout(65_000);
  }
  await dismissGuide(page);
}

/**
 * Waits until React has hydrated every control on the page (handlers attached), so fills and clicks are not lost.
 * Streamed sections hydrate independently, so one hydrated element is not enough: require all of them, twice in a row.
 */
export async function hydrated(page: Page) {
  const allHydrated = () => {
    const els = [...document.querySelectorAll('button, input, textarea')];
    return els.length > 0 && els.every((el) => Object.keys(el).some((k) => k.startsWith('__reactFiber') || k.startsWith('__reactProps')));
  };
  await page.waitForFunction(allHydrated, undefined, {timeout: 120_000});
  await page.waitForTimeout(1_000); // the guide opens 600 ms after its host hydrates
  await page.waitForFunction(allHydrated, undefined, {timeout: 120_000});
}

/**
 * Closes the first-run guide if it opened. The guide opens ~600 ms after hydration, so wait for hydration
 * first; "Skip" saves "don't show again" on the account, so wait for that request before moving on.
 */
export async function dismissGuide(page: Page) {
  await hydrated(page);
  const skip = page.getByRole('button', {name: 'Skip', exact: true});
  if (await skip.isVisible().catch(() => false)) {
    await skip.click();
    await expect(skip).toBeHidden();
    await page.waitForLoadState('networkidle', {timeout: 30_000}).catch(() => undefined);
  }
}

/** Navigates and closes the guide if it re-opens on the new page. */
export async function open(page: Page, path: string) {
  await page.goto(path, {waitUntil: 'domcontentloaded'});
  await dismissGuide(page);
}

/** Picks an option in an Astryx Selector identified by its label. */
export async function choose(scope: Page | Locator, page: Page, label: string, option: string | RegExp) {
  await field(scope, label).click();
  await page.getByRole('option', {name: option}).first().click();
}

/**
 * Runs a workflow transition from the TransitionPanel: opens its dialog, fills remarks and reference,
 * confirms, and waits for the dialog to close (it stays open with an error banner when the server refuses).
 */
export async function runAction(page: Page, label: string, opts: {reason?: string; reference?: string} = {}) {
  const dialog = page.getByRole('dialog');
  const confirm = dialog.getByRole('button', {name: `Confirm: ${label}`, exact: true});
  // Streamed sections hydrate independently; a click that lands before this panel hydrates opens nothing, so retry.
  await expect(async () => {
    if (!(await confirm.isVisible())) await page.getByRole('button', {name: label, exact: true}).first().click();
    await expect(confirm).toBeVisible({timeout: 5_000});
  }).toPass({timeout: 60_000});
  if (opts.reason) await dialog.getByLabel(/^(Reason \/ remarks|Remarks)/).first().fill(opts.reason);
  if (opts.reference) await field(dialog, 'Decision / agreement reference').fill(opts.reference);
  await confirm.click();
  await expect(dialog).toBeHidden({timeout: 60_000});
}

export async function expectText(page: Page, text: string | RegExp) {
  await expect(page.getByText(text).first()).toBeVisible();
}

/** The project status badge in the page header area. */
export async function expectStatus(page: Page, label: string) {
  await expect(page.getByText(label, {exact: true}).first()).toBeVisible({timeout: 60_000});
}
