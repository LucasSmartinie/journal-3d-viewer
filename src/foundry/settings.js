import { ACTIVE_VIEWER_LIMIT } from "../core/active-viewers.js";
import {
  MAX_ACTIVE_VIEWER_LIMIT,
  RENDER_QUALITIES,
  activeViewerLimit,
  renderQualityOptions,
} from "../core/client-options.js";
import { MODULE_ID } from "./constants.js";

/**
 * Module settings. Both are per browser (`client`: each computer has its own GPU) and ask for a reload,
 * so nothing has to change in viewers that are already open.
 */
export function registerSettings() {
  game.settings.register(MODULE_ID, "maxActiveViewers", {
    name: "JOURNAL3D.Settings.MaxActiveViewers.Name",
    hint: "JOURNAL3D.Settings.MaxActiveViewers.Hint",
    scope: "client",
    config: true,
    requiresReload: true,
    type: new foundry.data.fields.NumberField({
      required: true,
      nullable: false,
      integer: true,
      min: 1,
      max: MAX_ACTIVE_VIEWER_LIMIT,
      step: 1,
      initial: ACTIVE_VIEWER_LIMIT,
    }),
    default: ACTIVE_VIEWER_LIMIT,
  });
  game.settings.register(MODULE_ID, "renderQuality", {
    name: "JOURNAL3D.Settings.RenderQuality.Name",
    hint: "JOURNAL3D.Settings.RenderQuality.Hint",
    scope: "client",
    config: true,
    requiresReload: true,
    type: String,
    choices: Object.fromEntries(
      RENDER_QUALITIES.map((quality) => [
        quality,
        `JOURNAL3D.Settings.RenderQuality.${quality[0].toUpperCase()}${quality.slice(1)}`,
      ]),
    ),
    default: RENDER_QUALITIES[0],
  });
}

/**
 * A setting value, or undefined when it cannot be read (not registered yet): callers fall back to the
 * defaults through the pure rules.
 * @param {string} key
 * @returns {unknown}
 */
function readSetting(key) {
  try {
    return game.settings.get(MODULE_ID, key);
  } catch {
    return undefined;
  }
}

/** @returns {number} The active viewers limit this browser chose (1–16, default 7). */
export function configuredActiveViewerLimit() {
  return activeViewerLimit(readSetting("maxActiveViewers"));
}

/** @returns {{ antialias: boolean, maxPixelRatio: number }} Renderer options of this browser's quality. */
export function configuredRenderOptions() {
  return renderQualityOptions(readSetting("renderQuality"));
}
