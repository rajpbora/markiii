import { expect, type Page } from "@playwright/test";
import type { E2EUser } from "./auth";

const DOC_CODES = ["URS", "IQ", "OQ", "PQ", "RTM", "VSR"] as const;
// StepItem aria-label uses raw DocStatus values (e.g. "AwaitingSignature", not "Awaiting signature").
const OPEN_STATUSES = ["AwaitingSignature", "InProgress", "Active"] as const;
const MAX_SIGN_ROUNDS = 10;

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

function approverDialog(page: Page) {
  return page.getByTestId("approver-picker-dialog");
}

function signModal(page: Page) {
  return page
    .getByRole("dialog")
    .filter({ has: page.getByRole("button", { name: "Sign", exact: true }) });
}

async function readSignedCount(page: Page): Promise<number> {
  const text = await page.getByText(/\d+ of 6 signed/).textContent();
  return parseInt(text?.match(/^(\d+)/)?.[1] ?? "0", 10);
}

async function getCurrentDocIdFromRail(page: Page): Promise<string> {
  const step = workflowRail(page).locator('[aria-current="step"]');
  const text = (await step.textContent()) ?? "";
  for (const code of DOC_CODES) {
    if (text.includes(code)) return code.toLowerCase();
  }
  return "urs";
}

/** Click the first workflow step that is open for signing and wait for selection. */
async function focusDocAwaitingSign(page: Page): Promise<void> {
  const rail = workflowRail(page);
  for (const status of OPEN_STATUSES) {
    const steps = rail.getByRole("button", { name: new RegExp(`— ${status}$`) });
    const count = await steps.count();
    for (let i = 0; i < count; i++) {
      const step = steps.nth(i);
      const label = (await step.getAttribute("aria-label")) ?? "";
      if (label.includes("Signed")) continue;
      await step.click();
      await expect(step).toHaveAttribute("aria-current", "step", { timeout: 15_000 });
      return;
    }
  }
  throw new Error("No open document found in the workflow rail");
}

async function needsApproverAssignment(page: Page): Promise<boolean> {
  if (await approverDialog(page).isVisible().catch(() => false)) return true;
  return workspaceMain(page)
    .getByText(/Assign reviewers to open/i)
    .isVisible()
    .catch(() => false);
}

async function apiAssignApprovers(page: Page, me: E2EUser, runId: string, docId: string) {
  const res = await page.request.post("/api/assign-approvers", {
    data: { runId, docId, approverIds: [me.id] },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok()) {
    throw new Error(`assign-approvers failed (${docId}): ${body.error ?? res.status()}`);
  }
}

/**
 * Assign reviewers via API (reliable for E2E) then reload so React workflow state
 * matches the server. Falls back to clicking the modal if the API path fails.
 */
export async function assignReviewersIfNeeded(page: Page, me: E2EUser, runId: string) {
  const main = workspaceMain(page);
  const signBtn = main.getByRole("button", { name: "Approve & Sign" });
  if (await signBtn.isVisible().catch(() => false)) return;
  if (!(await needsApproverAssignment(page))) return;

  const docId = await getCurrentDocIdFromRail(page);
  await apiAssignApprovers(page, me, runId, docId);

  await page.goto(workspaceUrl(runId));
  await focusDocAwaitingSign(page);

  if (await needsApproverAssignment(page)) {
    const modal = approverDialog(page);
    await expect(modal).toBeVisible({ timeout: 15_000 });
    await modal.getByTestId(`approver-user-${me.id}`).click();
    const assignRes = page.waitForResponse(
      (r) => r.url().includes("/api/assign-approvers") && r.request().method() === "POST",
      { timeout: 60_000 },
    );
    await modal.getByTestId("approver-assign-btn").click();
    const uiRes = await assignRes;
    if (!uiRes.ok()) {
      throw new Error(`assign-approvers UI fallback failed: ${uiRes.status()}`);
    }
    await expect(modal).toBeHidden({ timeout: 30_000 });
  }
}

async function confirmSignModal(page: Page) {
  const dialog = signModal(page);
  await expect(dialog).toBeVisible({ timeout: 30_000 });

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
}

/** Approve & Sign the currently selected open document in the workspace. */
export async function signOpenDocument(page: Page, me: E2EUser, runId: string) {
  await ensureOnWorkspace(page, runId);
  await focusDocAwaitingSign(page);

  const main = workspaceMain(page);
  await expect(main.getByText("Drafting from the locked spec")).toBeHidden({
    timeout: 15 * 60 * 1000,
  });

  await assignReviewersIfNeeded(page, me, runId);

  const signBtn = main.getByRole("button", { name: "Approve & Sign" });
  await expect(signBtn).toBeVisible({ timeout: 3 * 60 * 1000 });
  await signBtn.click();
  await confirmSignModal(page);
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

  let lastCount = -1;
  for (let round = 0; round < MAX_SIGN_ROUNDS; round++) {
    await ensureOnWorkspace(page, runId);
    const count = await readSignedCount(page);
    if (count >= 6) break;

    await focusDocAwaitingSign(page);

    const main = workspaceMain(page);
    await expect(main.getByText("Drafting from the locked spec")).toBeHidden({
      timeout: 15 * 60 * 1000,
    });

    await assignReviewersIfNeeded(page, me, runId);

    const signBtn = main.getByRole("button", { name: "Approve & Sign" });
    const canSign = await signBtn.isVisible({ timeout: 3 * 60 * 1000 }).catch(() => false);

    if (!canSign) {
      const nextCount = await readSignedCount(page);
      if (nextCount >= 6) break;
      if (nextCount === lastCount) {
        throw new Error(
          `Stuck at ${nextCount}/6 signed — Approve & Sign not visible on the open step.`,
        );
      }
      lastCount = nextCount;
      continue;
    }

    await signBtn.click();
    await confirmSignModal(page);
    lastCount = await readSignedCount(page);
  }

  await ensureOnWorkspace(page, runId);
  await expect(page.getByText("6 of 6 signed")).toBeVisible({ timeout: 60_000 });
}
