import { expect, test } from "@playwright/test";
import { hasFoundry, joinAs } from "./helpers.js";

test.skip(!hasFoundry, "Set FOUNDRY_URL in .env and start your local Foundry to run E2E tests.");

// Gate G0: the bundled three.js renders inside Foundry V14 and the WebGL context is freed on close.
test("prototype cube opens, renders a canvas and cleans up on close", async ({ page }) => {
  await joinAs(page, process.env.FOUNDRY_GM_USER || "Gamemaster", process.env.FOUNDRY_GM_PASSWORD);

  await page.evaluate(() => globalThis.game.modules.get("journal-3d-viewer").api.openPrototype());
  const stage = page.locator(".journal-3d-viewer-stage");
  await expect(stage.locator("canvas")).toBeVisible();

  await page.evaluate(() =>
    globalThis.foundry.applications.instances.get("journal-3d-viewer-prototype")?.close(),
  );
  await expect(stage).toHaveCount(0);
});

// F1 will add: "orbiting does not update the document" with two browser contexts (GM + player).
