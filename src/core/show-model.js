/**
 * Pure rules of "Mostrar aos jogadores" (show a 3D model page to players). No Foundry here: src/foundry
 * registers the query, checks the sender, sends it and opens the window.
 *
 * The payload is a copy of the page's viewer data only. Nothing of the sender's camera travels
 * (golden rule 1): every receiver starts on the initial view, or the automatic framing, and moves its
 * own local camera.
 */

import { isAcceptedModelPath, PAGE_DEFAULTS } from "./page-rules.js";

/** Name of the query in `CONFIG.queries` (module-prefixed, as core asks). */
export const SHOW_MODEL_QUERY = "journal-3d-viewer.showModel";

/**
 * What the GM sends and the receiver's model window shows.
 * @typedef {object} ShowPayload
 * @property {string} uuid Page uuid (the window id; the title is shown only if the receiver can see the page).
 * @property {string} name Page name.
 * @property {string} src
 * @property {string} mtl
 * @property {string} mode
 * @property {Record<string, unknown>} modeOptions
 * @property {import("./framing.js").CameraState | null} initialView
 * @property {string} lighting
 * @property {string} background
 */

/**
 * Deep copy of plain data, which is also what survives the query transport (JSON).
 * @template T
 * @param {T} value
 * @returns {T}
 */
function cloneData(value) {
  return value === undefined ? value : JSON.parse(JSON.stringify(value));
}

/**
 * @param {unknown} value
 * @returns {value is Record<string, unknown>}
 */
function isPlainObject(value) {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

/**
 * @param {unknown} value
 * @param {string} fallback
 * @returns {string}
 */
function stringOr(value, fallback) {
  return typeof value === "string" ? value : fallback;
}

/**
 * @param {unknown} value
 * @param {string} fallback
 * @returns {string}
 */
function nonEmptyStringOr(value, fallback) {
  return typeof value === "string" && value ? value : fallback;
}

/**
 * An initial view is kept only when it has `position` and `target` objects; anything else means
 * automatic framing (null). The viewer normalizes the numbers when it applies it.
 * @param {unknown} view
 * @returns {import("./framing.js").CameraState | null}
 */
function parseInitialView(view) {
  if (!isPlainObject(view) || !isPlainObject(view.position) || !isPlainObject(view.target)) return null;
  return /** @type {import("./framing.js").CameraState} */ (cloneData(view));
}

/**
 * Builds the payload from a 3D model page: only the spec fields, deep-copied plain data.
 * @param {{ uuid: string, name?: string | null, system: Record<string, any> }} page
 * @returns {ShowPayload}
 */
export function buildShowPayload(page) {
  const system = page.system ?? {};
  return {
    uuid: page.uuid,
    name: stringOr(page.name, ""),
    src: stringOr(system.src, PAGE_DEFAULTS.src),
    mtl: stringOr(system.mtl, PAGE_DEFAULTS.mtl),
    mode: nonEmptyStringOr(system.mode, PAGE_DEFAULTS.mode),
    modeOptions: isPlainObject(system.modeOptions) ? cloneData(system.modeOptions) : {},
    initialView: parseInitialView(system.initialView),
    lighting: nonEmptyStringOr(system.lighting, PAGE_DEFAULTS.lighting),
    background: stringOr(system.background, PAGE_DEFAULTS.background),
  };
}

/**
 * Validates a received payload. Returns a fresh copy with exactly the spec keys (unknown keys, such as
 * any camera state, are dropped), falling back to the page defaults for missing or wrongly typed
 * fields, or null when it cannot be shown (no uuid, or `src` is not an accepted model file).
 * @param {unknown} raw
 * @returns {ShowPayload | null}
 */
export function parseShowPayload(raw) {
  if (!isPlainObject(raw)) return null;
  if (typeof raw.uuid !== "string" || !raw.uuid) return null;
  if (!isAcceptedModelPath(raw.src)) return null;
  return {
    uuid: raw.uuid,
    name: stringOr(raw.name, ""),
    src: /** @type {string} */ (raw.src),
    mtl: stringOr(raw.mtl, PAGE_DEFAULTS.mtl),
    mode: nonEmptyStringOr(raw.mode, PAGE_DEFAULTS.mode),
    modeOptions: isPlainObject(raw.modeOptions) ? cloneData(raw.modeOptions) : {},
    initialView: parseInitialView(raw.initialView),
    lighting: nonEmptyStringOr(raw.lighting, PAGE_DEFAULTS.lighting),
    background: stringOr(raw.background, PAGE_DEFAULTS.background),
  };
}

/**
 * Counts who received the model and who did not (refused, offline, timed out).
 * @param {{ userId: string, ok: boolean }[]} results
 * @returns {{ shown: number, failed: number, failedIds: string[] }}
 */
export function summarizeShowResults(results) {
  const failedIds = results.filter((result) => !result.ok).map((result) => result.userId);
  return { shown: results.length - failedIds.length, failed: failedIds.length, failedIds };
}
