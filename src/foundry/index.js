import { createCatalogs } from "../catalogs.js";
import { SHOW_MODEL_QUERY } from "../core/show-model.js";
import { MODULE_ID } from "./constants.js";
import { MODEL_PAGE_TYPE, ModelPageData } from "./model-page-data.js";
import { ModelPageSheet } from "./model-page-sheet.js";
import { ModelWindow } from "./model-window.js";
import { registerSettings } from "./settings.js";
import { createShowModelHandler } from "./show-model.js";
import { ViewerHost } from "./viewer-host.js";

/**
 * Foundry integration layer. This is the ONLY folder allowed to touch Foundry globals
 * (game, foundry, Hooks, ui, CONFIG). Enforced by ESLint and dependency-cruiser.
 */
const catalogs = createCatalogs();
ModelPageSheet.catalogs = catalogs;
ViewerHost.catalogs = catalogs;

Hooks.once("init", () => {
  registerSettings();
  Object.assign(CONFIG.JournalEntryPage.dataModels, { [MODEL_PAGE_TYPE]: ModelPageData });
  CONFIG.JournalEntryPage.typeIcons[MODEL_PAGE_TYPE] = "fa-solid fa-cube";
  // Registration id is `${MODULE_ID}.${ModelPageSheet.name}`: keep the class name stable.
  foundry.applications.apps.DocumentSheetConfig.registerSheet(
    foundry.documents.JournalEntryPage,
    MODULE_ID,
    ModelPageSheet,
    {
      types: [MODEL_PAGE_TYPE],
      makeDefault: true,
      label: () =>
        game.i18n.format("JOURNALENTRYPAGE.DefaultPageSheet", {
          page: game.i18n.localize(`TYPES.JournalEntryPage.${MODEL_PAGE_TYPE}`),
        }),
    },
  );
  // "Mostrar aos jogadores": a GM asks this client to open the model window with a copy of a page's data.
  CONFIG.queries[SHOW_MODEL_QUERY] = createShowModelHandler((snapshot) => ModelWindow.show(snapshot));
  console.log(`${MODULE_ID} | init`);
});

// Detaching a window moves the same elements into another browser window without re-rendering, and the
// hook runs just before the move: check on the next task, and once more a little later.
for (const hook of ["openDetachedWindow", "closeDetachedWindow"]) {
  Hooks.on(hook, () => {
    setTimeout(() => ModelPageSheet.syncDetachedWindows(), 0);
    setTimeout(() => ModelPageSheet.syncDetachedWindows(), 500);
  });
}

Hooks.once("ready", () => {
  const module = game.modules.get(MODULE_ID);
  if (!module) return;
  module.api = {
    loaders: { register: catalogs.loaders.register, list: catalogs.loaders.list },
    modes: { register: catalogs.modes.register, list: catalogs.modes.list },
    lighting: { register: catalogs.lighting.register, list: catalogs.lighting.list },
  };
});
