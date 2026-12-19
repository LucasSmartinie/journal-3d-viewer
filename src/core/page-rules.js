/**
 * Pure rules of a 3D model page. No Foundry here: src/foundry calls these and does the document work.
 */

/**
 * @typedef {{ src?: unknown, initialView?: unknown }} ModelPageSystem
 */

/**
 * Does this pending update change the model file of a page that has an initial view? If so the
 * initial view must be cleared in the same update: a view framed for the old model makes no sense
 * for the new one.
 *
 * @param {Record<string, unknown> | undefined | null} systemChanges `system` part of the pending (expanded) changes.
 * @param {ModelPageSystem} current The page's current `system` data.
 * @returns {boolean}
 */
export function clearsInitialView(systemChanges, current) {
  if (!systemChanges || typeof systemChanges !== "object") return false;
  if (!("src" in systemChanges)) return false;
  // The same update sets the initial view itself: respect it.
  if ("initialView" in systemChanges) return false;
  if (current?.initialView == null) return false;
  return (systemChanges.src ?? "") !== (current.src ?? "");
}

/**
 * Was the initial view cleared because the file changed? Reads the applied differential (`changed`
 * after an update), where unchanged fields are absent.
 *
 * @param {Record<string, unknown> | undefined | null} systemChanged `system` part of the applied changes.
 * @returns {boolean}
 */
export function initialViewClearedBySrcChange(systemChanged) {
  if (!systemChanged || typeof systemChanged !== "object") return false;
  return "src" in systemChanged && "initialView" in systemChanged && systemChanged.initialView === null;
}
