import path from "path";
import { test, expect } from "@playwright/test";
import { loginV2 } from "./helpers/auth";
import { signAllCoreDocuments, workspaceUrl } from "./helpers/workspace";

/** Preset run at workspace (spec locked, gaps submitted). Copy from /workspace?run=… */
const PRESET_RUN_ID = process.env.E2E_RUN_ID?.trim();

test.describe("v2 qualification — Sartoflow workspace", () => {
  test("workspace: sign Core-6 and export binder", async ({ page }) => {
    test.skip(
      !PRESET_RUN_ID,
      "Set E2E_RUN_ID in .env.local to a run already at workspace (spec locked, gaps done).",
    );

    test.setTimeout(20 * 60 * 1000);

    const me = await test.step("auth: sign in", async () => loginV2(page));
    const runId = PRESET_RUN_ID!;

    await test.step("workspace: open run", async () => {
      await page.goto(workspaceUrl(runId));
      await page.waitForURL(/\/workspace\?run=/, { timeout: 60_000 });
    });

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
