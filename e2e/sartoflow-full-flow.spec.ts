import path from "path";
import { test, expect } from "@playwright/test";
import { loginV2 } from "./helpers/auth";
import { signAllCoreDocuments } from "./helpers/workspace";

const BROCHURE = path.join(__dirname, "../tests/fixtures/sartoflow-4500-datasheet.pdf");

const INTAKE_TEXT =
  "We received a new Sartorius Sartoflow 4500 TFF system for downstream processing. " +
  "This is new equipment requiring full qualification (URS, IQ, OQ, PQ).";

test.describe("v2 qualification — Sartoflow brochure upload", () => {
  test("login → upload → verify → gaps → sign Core-6 → export binder", async ({ page }) => {
    test.setTimeout(25 * 60 * 1000);

    // ── Auth ──────────────────────────────────────────────────────────────
    const me = await loginV2(page);

    // ── Intake + brochure upload ──────────────────────────────────────────
    await page.goto("/intake");
    await page.getByLabel("Equipment description").fill(INTAKE_TEXT);
    await page.getByRole("button", { name: "Upload a brochure" }).click();
    await page.locator("#v2-brochure-file").setInputFiles(BROCHURE);
    await page.getByRole("button", { name: "Extract specifications" }).click();
    await page.waitForURL(/\/verify\?run=/, { timeout: 120_000 });

    // ── Verify / spec extraction (live Nebius) ────────────────────────────
    await expect(
      page.getByText("Discovering the manufacturer datasheet and extracting specs"),
    ).toBeHidden({ timeout: 10 * 60 * 1000 });

    const disambiguation = page.getByRole("button", { name: "Use this model" });
    if (await disambiguation.isVisible().catch(() => false)) {
      await page.getByRole("radio").first().check();
      await disambiguation.click();
      await expect(disambiguation).toBeHidden({ timeout: 10 * 60 * 1000 });
    }

    await expect(page.getByRole("button", { name: /Lock specs/i })).toBeVisible({
      timeout: 60_000,
    });
    await page.getByPlaceholder("e.g. A. Rivera").fill("Demo Engineer");
    await page.getByRole("button", { name: /Lock specs/i }).click();
    await expect(page.getByText("Specs locked")).toBeVisible({ timeout: 60_000 });
    await page.getByRole("button", { name: "Continue to gap elicitation" }).click();
    await page.waitForURL(/\/gaps\?run=/, { timeout: 60_000 });

    // ── Gaps (mix of answers + N/A) ─────────────────────────────────────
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
    const runId = new URL(page.url()).searchParams.get("run");
    if (!runId) throw new Error("Workspace URL missing run id");

    // ── Workspace: generate + sign Core-6 ───────────────────────────────
    await signAllCoreDocuments(page, me, runId);

    // ── Export binder ─────────────────────────────────────────────────────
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
