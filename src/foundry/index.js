import { createCatalogs } from "../catalogs.js";
import { MODULE_ID } from "./constants.js";
import { PrototypeCubeApp } from "./prototype-app.js";

/**
 * Foundry integration layer. This is the ONLY folder allowed to touch Foundry globals
 * (game, foundry, Hooks, ui, CONFIG). Enforced by ESLint and dependency-cruiser.
 */
const catalogs = createCatalogs();

Hooks.once("init", () => {
  // F1: register the page sub-type here:
  //   Object.assign(CONFIG.JournalEntryPage.dataModels, { [`${MODULE_ID}.model`]: ModelPageData });
  //   foundry.applications.apps.DocumentSheetConfig.registerSheet(...)
  console.log(`${MODULE_ID} | init`);
});

Hooks.once("ready", () => {
  const module = game.modules.get(MODULE_ID);
  if (!module) return;
  module.api = {
    loaders: { register: catalogs.loaders.register, list: catalogs.loaders.list },
    modes: { register: catalogs.modes.register, list: catalogs.modes.list },
    /** G0 prototype. Run as a macro: game.modules.get("journal-3d-viewer").api.openPrototype() */
    openPrototype: () => new PrototypeCubeApp({ catalogs }).render({ force: true }),
  };
});
