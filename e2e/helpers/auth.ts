import type { Page } from "@playwright/test";

export const E2E_EMAIL = process.env.E2E_TEST_EMAIL ?? "demo@qualforge.test";
export const E2E_PASSWORD = process.env.E2E_TEST_PASSWORD ?? "DemoQualForge1!";

export interface E2EUser {
  id: string;
  full_name: string;
  role: string;
  email?: string;
}

export async function fetchMe(page: Page): Promise<E2EUser> {
  const res = await page.request.get("/api/me");
  if (!res.ok()) throw new Error(`GET /api/me failed: ${res.status()}`);
  const data = await res.json();
  return data.user as E2EUser;
}

export async function loginV2(page: Page): Promise<E2EUser> {
  await page.goto("/login");
  await page.locator("#v2-email").waitFor({ state: "visible", timeout: 30_000 });
  await page.locator("#v2-email").fill(E2E_EMAIL);
  await page.locator("#v2-password").fill(E2E_PASSWORD);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await page.waitForURL(/\/dashboard/, { timeout: 90_000 });
  return fetchMe(page);
}
