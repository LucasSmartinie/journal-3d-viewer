/**
 * Pure rules for the per-browser options the Foundry layer reads from the module settings. No Foundry
 * here: src/foundry reads the setting values and passes them through these.
 */

import { ACTIVE_VIEWER_LIMIT } from "./active-viewers.js";

/** Highest "maximum active 3D models" a user can choose. */
export const MAX_ACTIVE_VIEWER_LIMIT = 16;

/**
 * The active viewers limit to use: a whole number from 1 to MAX_ACTIVE_VIEWER_LIMIT. Anything that is
 * not a finite number gives the default (7).
 *
 * @param {unknown} value
 * @returns {number}
 */
export function activeViewerLimit(value) {
  const number = typeof value === "string" && value.trim() !== "" ? Number(value) : value;
  if (typeof number !== "number" || !Number.isFinite(number)) return ACTIVE_VIEWER_LIMIT;
  return Math.min(MAX_ACTIVE_VIEWER_LIMIT, Math.max(1, Math.round(number)));
}

/** Render quality choices, the default first. */
export const RENDER_QUALITIES = Object.freeze(["quality", "performance"]);

/**
 * Renderer options of a render quality. `quality` (also any unknown value): antialiasing and up to 2x
 * pixel density; `performance`: neither, for weak computers.
 *
 * @param {unknown} quality
 * @returns {{ antialias: boolean, maxPixelRatio: number }}
 */
export function renderQualityOptions(quality) {
  if (quality === "performance") return { antialias: false, maxPixelRatio: 1 };
  return { antialias: true, maxPixelRatio: 2 };
}
