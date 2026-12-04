/**
 * The ten critical journeys from the build brief, run in order against a seeded demo database.
 * A new proposal is created with a unique title and carried through the whole workflow.
 */
import { test, expect } from "@playwright/test";
import { signIn, runAction, expectText } from "./helpers";

const stamp = Date.now().toString(36);
const TITLE = `E2E solar lights for Marar school ${stamp}`;
let projectPath = "";

test.describe("Ramgarh CSR Connect — critical journeys", () => {
  test("1. public user explores a project", async ({ page }) => {
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.goto("/projects");
    const firstProject = page.locator('a[href^="/projects/"]').first();
    await expect(firstProject).toBeVisible();
    await firstProject.click();
    await page.waitForURL(/\/projects\/[\w-]+/);
    await expectText(page, /Illustrative Demo Data/i);
  });

  test.describe.serial("proposal hand-off chain", () => {
    test("2. department user submits a project", async ({ page }) => {
      await signIn(page, "submitter");
      await page.goto("/department/projects/new");
      await page.getByLabel(/title/i).first().fill(TITLE);
      await page
        .getByLabel(/need/i)
        .first()
        .fill(
          "Students study after dark without reliable light; illustrative E2E record.",
        );
      await page
        .getByLabel(/estimated (budget|cost)/i)
        .first()
        .fill("350000");
      const sector = page.getByLabel(/sector/i).first();
      await sector.click();
      await page
        .getByRole("option", { name: /education/i })
        .first()
        .click();
      const block = page.getByLabel(/block/i).first();
      await block.click();
      await page
        .getByRole("option", { name: /^ramgarh$/i })
        .first()
        .click();
      await page
        .getByRole("button", { name: /save( as)? draft|create/i })
        .first()
        .click();
      await page.waitForURL(/\/department\/projects\/[0-9a-f-]{36}/);
      projectPath = new URL(page.url()).pathname;
      await runAction(page, /submit for review/i);
      await expectText(page, /submitted/i);
    });

    test("3. department reviewer reviews and returns the proposal", async ({
      page,
    }) => {
      test.skip(!projectPath, "needs journey 2");
      await signIn(page, "reviewer");
      await page.goto(projectPath);
      await runAction(page, /start department review/i);
      await runAction(page, /return for changes/i, {
        reason: "Attach the technical estimate (E2E).",
      });
      await expectText(page, /changes requested/i);
    });

    test("4. resubmission, verification and nodal recommendation", async ({
      page,
    }) => {
      test.skip(!projectPath, "needs journey 2");
      await signIn(page, "submitter");
      await page.goto(projectPath);
      await runAction(page, /resubmit/i, {
        reason: "Estimate attached (E2E).",
      });
      await signIn(page, "reviewer");
      await page.goto(projectPath);
      await runAction(page, /start department review/i);
      await runAction(page, /verify|recommend/i, {
        reason: "Site and estimate verified (E2E).",
      });
      await signIn(page, "nodal");
      const id = projectPath.split("/").pop();
      await page.goto(`/admin/projects/${id}`);
      await runAction(page, /recommend to competent authority/i, {
        reason: "Recommended for listing (E2E).",
      });
      await expectText(page, /recommended/i);
    });

    test("5. competent authority records the decision", async ({ page }) => {
      test.skip(!projectPath, "needs journey 2");
      await signIn(page, "authority");
      const id = projectPath.split("/").pop();
      await page.goto(`/admin/projects/${id}`);
      await runAction(page, /record approval for listing/i, {
        reason: "Approved for listing (E2E).",
        reference: `E2E/DC/${stamp}`,
      });
      await expectText(page, /approved for listing/i);
    });

    test("6. nodal officer publishes the project", async ({ page }) => {
      test.skip(!projectPath, "needs journey 2");
      await signIn(page, "nodal");
      const id = projectPath.split("/").pop();
      await page.goto(`/admin/projects/${id}`);
      await runAction(page, /publish to project directory/i);
      await expectText(page, /open for partnership|published/i);
    });
  });

  test("7. corporate user discovers the project and expresses interest", async ({
    page,
  }) => {
    await signIn(page, "corporate");
    await page.goto("/corporate/projects");
    const search = page
      .getByRole("searchbox")
      .or(page.getByLabel(/search/i))
      .first();
    if (await search.isVisible().catch(() => false))
      await search.fill(projectPath ? stamp : "Mobile medical");
    await page
      .locator('a[href*="/projects/"]')
      .filter({ hasText: projectPath ? stamp : /mobile medical/i })
      .first()
      .click();
    await page
      .getByRole("button", { name: /express interest/i })
      .first()
      .click();
    const dialog = page.getByRole("dialog");
    await dialog
      .getByLabel(/scope|support|what/i)
      .first()
      .fill("Interested in funding solar lights for the first phase (E2E).");
    await dialog
      .getByRole("button", { name: /submit|send|express/i })
      .last()
      .click();
    await expectText(
      page,
      /interest (recorded|submitted|sent)|not a commitment/i,
    );
  });

  test("8. implementing agency submits a progress update", async ({ page }) => {
    await signIn(page, "agency");
    await page.goto("/agency/progress");
    await page
      .getByRole("button", {
        name: /new (progress )?update|report progress|submit update/i,
      })
      .first()
      .click();
    const form = page.getByRole("dialog").or(page.locator("form")).first();
    await form
      .getByLabel(/narrative|progress summary|what was done/i)
      .first()
      .fill(`Tap connections extended to 40 households (E2E ${stamp}).`);
    await form
      .getByRole("button", { name: /submit/i })
      .last()
      .click();
    await expectText(page, /submitted/i);
  });

  test("9. district officer reviews progress", async ({ page }) => {
    await signIn(page, "nodal");
    await page.goto("/admin/monitoring");
    const row = page
      .getByText(new RegExp(`E2E ${stamp}|Installation underway`))
      .first();
    await expect(row).toBeVisible();
    await page
      .getByRole("button", { name: /accept/i })
      .first()
      .click();
    const dialog = page.getByRole("dialog");
    if (await dialog.isVisible({ timeout: 3_000 }).catch(() => false)) {
      const c = dialog.getByLabel(/comment|remarks/i).first();
      if (await c.isVisible().catch(() => false))
        await c.fill("Verified against photographs (E2E).");
      await dialog
        .getByRole("button", { name: /accept|confirm|save/i })
        .last()
        .click();
    }
    await expectText(page, /accepted/i);
  });

  test("10. auditor opens the audit trail and reports download", async ({
    page,
  }) => {
    await signIn(page, "auditor");
    await page.goto("/admin/audit-logs");
    await expect(
      page.getByRole("heading", { name: /audit/i }).first(),
    ).toBeVisible();
    await expectText(page, /project\.|document\.|user\./);
    await page.goto("/admin/reports");
    const downloadPromise = page.waitForEvent("download");
    await page
      .getByRole("link", { name: /csv/i })
      .or(page.getByRole("button", { name: /csv/i }))
      .first()
      .click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.csv$/);
  });
});
