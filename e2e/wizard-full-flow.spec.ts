import path from "path";
import { test, expect } from "@playwright/test";
import { loginV2 } from "./helpers/auth";
import { signAllCoreDocuments, workspaceUrl } from "./helpers/workspace";

const BROCHURE = path.join(__dirname, "../tests/fixtures/sartoflow-4500-datasheet.pdf");

const INTAKE_TEXT =
  "We received a new Sartorius Sartoflow 4500 TFF system for downstream processing. " +
  "This is new equipment requiring full qualification (URS, IQ, OQ, PQ).";

/**
 * Slow end-to-end path (live Nebius discovery). Not part of the default `npm run test:e2e`.
 * Run explicitly: npm run test:e2e:wizard
 */
test.describe("v2 qualification — Sartoflow wizard", () => {
  test("full: login → upload → verify → gaps → sign → export", async ({ page }) => {
    test.setTimeout(30 * 60 * 1000);

    const me = await test.step("auth: sign in", async () => loginV2(page));

    await test.step("intake: upload brochure and create run", async () => {
      await page.goto("/intake");
      await page.getByLabel("Equipment description").fill(INTAKE_TEXT);
      await page.getByRole("button", { name: "Upload a brochure" }).click();
      await page.locator("#v2-brochure-file").setInputFiles(BROCHURE);

      const uploadWait = page
        .waitForResponse(
          (res) =>
            res.url().includes("/api/upload-brochure") && res.request().method() === "POST",
          { timeout: 3 * 60 * 1000 },
        )
        .catch(() => null);

      const discoverWait = page
        .waitForResponse(
          (res) =>
            res.url().includes("/api/discover-brochure") && res.request().method() === "POST",
          { timeout: 12 * 60 * 1000 },
        )
        .catch(() => null);

      await page.getByRole("button", { name: "Extract specifications" }).click();

      await page.waitForResponse(
        (res) =>
          res.url().includes("/api/route-activity") && res.request().method() === "POST",
        { timeout: 5 * 60 * 1000 },
      );

      await uploadWait;

      await page.waitForURL(/\/verify\?run=/, { timeout: 5 * 60 * 1000 });

      await Promise.race([
        discoverWait,
        page.getByRole("button", { name: /Lock specs/i }).waitFor({
          state: "visible",
          timeout: 12 * 60 * 1000,
        }),
      ]);
    });

    await test.step("verify: wait for spec grid", async () => {
      await expect(page.getByRole("button", { name: /Lock specs/i })).toBeVisible({
        timeout: 12 * 60 * 1000,
      });
    });

    await test.step("verify: lock spec", async () => {
      const disambiguation = page.getByRole("button", { name: "Use this model" });
      if (await disambiguation.isVisible().catch(() => false)) {
        await page.getByRole("radio").first().check();
        const extractWait = page.waitForResponse(
          (res) =>
            res.url().includes("/api/extract-spec") && res.request().method() === "POST",
          { timeout: 6 * 60 * 1000 },
        );
        await disambiguation.click();
        const extractRes = await extractWait;
        expect(extractRes.ok()).toBeTruthy();
        await expect(page.getByRole("button", { name: /Lock specs/i })).toBeVisible({
          timeout: 3 * 60 * 1000,
        });
      }

      await page.getByPlaceholder("e.g. A. Rivera").fill("Demo Engineer");
      await page.getByRole("button", { name: /Lock specs/i }).click();
      await expect(page.getByText("Specs locked")).toBeVisible({ timeout: 60_000 });
      await page.getByRole("button", { name: "Continue to gap elicitation" }).click();
      await page.waitForURL(/\/gaps\?run=/, { timeout: 60_000 });
    });

    await test.step("gaps: submit and open workspace", async () => {
      const electrical = page.getByLabel("Electrical supply (site)");
      if (await electrical.isVisible().catch(() => false)) {
        await electrical.fill("400 V, 3-phase, 50 Hz, 32 A — confirmed on site");
      }
      const compressedAir = page.getByLabel("Compressed air (site)");
      if (await compressedAir.isVisible().catch(() => false)) {
        await compressedAir.fill("6 bar clean dry air, ISO 8573-1 Class 1.4.1");
      }

      const markNa = page.getByRole("button", { name: "Mark N/A" });
      const naCount = await markNa.count();
      for (let i = 0; i < Math.min(3, naCount); i++) {
        await markNa.nth(i).click();
      }

      await page.getByRole("button", { name: "Continue to generation" }).click();
      await page.waitForURL(/\/workspace\?run=/, { timeout: 120_000 });
    });

    const runId = new URL(page.url()).searchParams.get("run");
    if (!runId) throw new Error("Workspace URL missing run id");

    await test.step("workspace: generate and sign Core-6", async () => {
      await signAllCoreDocuments(page, me, runId);
    });

    await test.step("export: download binder zip", async () => {
      const downloadPromise = page.waitForEvent("download", { timeout: 120_000 });
      await page.getByRole("button", { name: "Export all" }).click();
      const download = await downloadPromise;

      const suggested = download.suggestedFilename();
      expect(suggested.length).toBeGreaterThan(0);
      const savePath = path.join(test.info().outputDir, suggested);
      await download.saveAs(savePath);

      const { size } = await import("fs/promises").then((fs) => fs.stat(savePath));
      expect(size).toBeGreaterThan(0);
    });
  });
});
