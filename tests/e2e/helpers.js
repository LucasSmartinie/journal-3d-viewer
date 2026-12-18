import { expect } from "@playwright/test";

export const hasFoundry = Boolean(process.env.FOUNDRY_URL);

/**
 * Joins the running world as a user and waits for Foundry to be ready.
 * NOTE: selectors target the classic /join form. Foundry 14.366 changed the login screen;
 * if this fails, inspect /join in your Foundry and update the selectors here (one place only).
 *
 * @param {import("@playwright/test").Page} page
 * @param {string} user
 * @param {string} [password]
 */
export async function joinAs(page, user, password = "") {
  await page.goto("/join");
  await page.locator('select[name="userid"]').selectOption({ label: user });
  if (password) await page.locator('input[name="password"]').fill(password);
  await page.locator('button[name="join"]').click();
  await page.waitForURL(/\/game/);
  await expect
    .poll(() => page.evaluate(() => globalThis.game?.ready === true), { timeout: 60_000 })
    .toBe(true);
}
