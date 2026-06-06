import { expect, type Page } from "@playwright/test";
import type { E2EUser } from "./auth";

const SIGN_ROUNDS = 6;
const DOC_CODES = ["URS", "IQ", "OQ", "PQ", "RTM", "VSR"] as const;

const OPEN_STATUSES = ["Awaiting Signature", "In Progress", "Active"] as const;

export function workspaceUrl(runId: string): string {
  return `/workspace?run=${encodeURIComponent(runId)}`;
}

/** Recover if Playwright or a mis-click landed on hub routes (e.g. /profile). */
export async function ensureOnWorkspace(page: Page, runId: string) {
  const url = new URL(page.url());
  const onWorkspace = url.pathname === "/workspace" && url.searchParams.get("run") === runId;
  if (onWorkspace) return;
  await page.goto(workspaceUrl(runId));
  await page.waitForURL(/\/workspace\?run=/, { timeout: 60_000 });
}

function workflowRail(page: Page) {
  return page.locator("aside").filter({ hasText: "Qualification workflow" });
}

function workspaceMain(page: Page) {
  return page.locator("#main");
}

/** Select the Core-6 step that is open for signing (not Locked / Signed). */
async function focusDocAwaitingSign(page: Page) {
  const rail = workflowRail(page);
  for (const status of OPEN_STATUSES) {
    const step = rail.getByRole("button", { name: new RegExp(`— ${status}$`) });
    if ((await step.count()) > 0) {
      await step.first().click();
      return;
    }
  }
}

async function currentDocId(page: Page): Promise<string> {
  await focusDocAwaitingSign(page);
  const step = page.locator('[aria-current="step"]');
  for (const code of DOC_CODES) {
    if ((await step.getByText(code, { exact: true }).count()) > 0) {
      return code.toLowerCase();
    }
  }
  return "urs";
}

/**
 * Assign the signed-in user as sole approver via API (always — do not rely on the
 * ApproverPicker UI; avoids profile-link mis-clicks and disabled Assign button).
 */
async function assignSelfAsApprover(page: Page, me: E2EUser, runId: string) {
  await ensureOnWorkspace(page, runId);
  await focusDocAwaitingSign(page);
  const docId = await currentDocId(page);

  const res = await page.request.post("/api/assign-approvers", {
    data: { runId, docId, approverIds: [me.id] },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok()) {
    throw new Error(`assign-approvers failed (${docId}): ${body.error ?? res.status()}`);
  }
}

/** Approve & Sign the currently open document in the workspace. */
export async function signOpenDocument(page: Page, me: E2EUser, runId: string) {
  await ensureOnWorkspace(page, runId);
  await assignSelfAsApprover(page, me, runId);

  const main = workspaceMain(page);
  const signBtn = main.getByRole("button", { name: "Approve & Sign" });
  await expect(signBtn).toBeVisible({ timeout: 15 * 60 * 1000 });
  await signBtn.click();

  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();

  const [response] = await Promise.all([
    page.waitForResponse(
      (res) => res.url().includes("/api/sign-document") && res.request().method() === "POST",
      { timeout: 120_000 },
    ),
    dialog.getByRole("button", { name: "Sign", exact: true }).click(),
  ]);

  const body = await response.json().catch(() => ({}));
  if (!response.ok()) {
    throw new Error(`sign-document failed (${response.status()}): ${body.error ?? "unknown"}`);
  }

  await expect(dialog).toBeHidden({ timeout: 30_000 });
  await ensureOnWorkspace(page, runId);
}

/** Wait until /api/generate-run has persisted the full Core-6 set. */
export async function waitForGenerationComplete(page: Page, runId: string) {
  await expect
    .poll(
      async () => {
        const res = await page.request.get(`/api/run-state?runId=${encodeURIComponent(runId)}`);
        if (!res.ok()) return false;
        const data = await res.json();
        return data.complete === true;
      },
      { timeout: 15 * 60 * 1000 },
    )
    .toBe(true);
}

/** Sign each Core-6 document as it unlocks (URS → … → VSR). */
export async function signAllCoreDocuments(page: Page, me: E2EUser, runId: string) {
  await waitForGenerationComplete(page, runId);

  for (let i = 0; i < SIGN_ROUNDS; i++) {
    await ensureOnWorkspace(page, runId);
    await focusDocAwaitingSign(page);
    await expect(workspaceMain(page).getByText("Drafting from the locked spec")).toBeHidden({
      timeout: 15 * 60 * 1000,
    });
    await signOpenDocument(page, me, runId);
  }
  await ensureOnWorkspace(page, runId);
  await expect(page.getByText("6 of 6 signed")).toBeVisible({ timeout: 60_000 });
}
