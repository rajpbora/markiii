import { defineConfig, devices } from "@playwright/test";
import fs from "fs";
import path from "path";

/** Load `.env.local` so webServer + tests see Supabase / Nebius keys when present. */
function loadEnvLocal() {
  const file = path.join(__dirname, ".env.local");
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!(key in process.env)) process.env[key] = val;
  }
}

loadEnvLocal();

const hasNebius = Boolean(process.env.NEBIUS_API_KEY?.trim());

export default defineConfig({
  testDir: "./e2e",
  timeout: 20 * 60 * 1000,
  expect: { timeout: 60_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
    actionTimeout: 90_000,
  },
  projects: [
    {
      name: "workspace",
      testMatch: "**/sartoflow-full-flow.spec.ts",
      use: { ...devices["Desktop Chrome"] },
    },
    {
      name: "wizard",
      testMatch: "**/wizard-full-flow.spec.ts",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  // Locally: start `npm run dev` yourself (avoids a second server on :3000 hanging the run).
  // CI: Playwright boots the app before tests.
  webServer:
    hasNebius && process.env.CI
      ? {
          command: "npm run dev",
          url: "http://localhost:3000/api/health",
          reuseExistingServer: false,
          timeout: 120_000,
        }
      : undefined,
  globalSetup: hasNebius ? undefined : "./e2e/global-setup-missing-nebius.ts",
});
