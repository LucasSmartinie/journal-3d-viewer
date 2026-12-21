/**
 * Pure rules of a 3D model page. No Foundry here: src/foundry calls these and does the document work.
 */

import { extensionOf } from "./registry.js";

/**
 * Defaults of every page data field ("Page data" in docs/ARCHITECTURE.md). The data model uses these
 * as its initial values, so the schema cannot drift from the documented table. Frozen (including
 * `modeOptions`): callers that need a mutable value must copy it.
 */
export const PAGE_DEFAULTS = Object.freeze({
  src: "",
  mtl: "",
  mode: "orbit",
  modeOptions: Object.freeze({}),
  initialView: null,
  background: "",
  lighting: "studio",
});

/** Solid background used when the GM unticks "transparent background" without choosing a colour. */
export const DEFAULT_SOLID_BACKGROUND = "#202020";

const HEX_COLOUR = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

/**
 * A page background colour as `#rrggbb` in lower case. Accepts `#rgb` and `#rrggbb` (any case, surrounding
 * spaces ignored); anything else is not a colour.
 *
 * @param {unknown} value
 * @returns {string | null} The normalized colour, or null when the value is not a hex colour.
 */
export function normalizeBackgroundColor(value) {
  if (typeof value !== "string") return null;
  const text = value.trim();
  if (!HEX_COLOUR.test(text)) return null;
  const hex = text.slice(1).toLowerCase();
  if (hex.length === 6) return `#${hex}`;
  return `#${[...hex].map((c) => c + c).join("")}`;
}

/**
 * The `background` the edit view saves. Transparent (the default, DECISIONS #14) is an empty string;
 * otherwise the chosen colour, normalized. A colour that cannot be read keeps the previous colour, or
 * falls back to a neutral dark grey.
 *
 * @param {{ transparent: unknown, color: unknown, previous: unknown }} submitted
 * @returns {string}
 */
export function resolveBackgroundSubmit({ transparent, color, previous }) {
  if (transparent) return "";
  return normalizeBackgroundColor(color) ?? normalizeBackgroundColor(previous) ?? DEFAULT_SOLID_BACKGROUND;
}

/**
 * Does the colour field show something other than what was saved? Then the edit view must render
 * again: a rejected colour leaves the page unchanged, so no document update re-renders the field and
 * the typed text would stay on screen.
 *
 * @param {{ transparent: unknown, color: unknown, saved: string }} submitted
 * @returns {boolean}
 */
export function backgroundFieldStale({ transparent, color, saved }) {
  if (transparent) return false;
  return (typeof color === "string" ? color : "") !== saved;
}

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

/** File extensions a 3D model page accepts (lower case, without the dot). OBJ since F2 (decision 03). */
export const ACCEPTED_MODEL_EXTENSIONS = Object.freeze(["glb", "gltf", "obj"]);

/**
 * Is this a model file the page accepts? Only the extension counts: Data paths, S3/Forge paths and
 * absolute URLs from any origin are all fine. A query string or hash after the extension is ignored,
 * and so is the case of the extension.
 *
 * @param {unknown} path
 * @returns {boolean}
 */
export function isAcceptedModelPath(path) {
  if (typeof path !== "string" || !path) return false;
  return ACCEPTED_MODEL_EXTENSIONS.includes(extensionOf(path));
}

/**
 * Validates a page's `src`. Empty (or only spaces) is allowed: a new page has no file yet. A string is
 * trimmed first, as the data model's StringField trims it before saving.
 *
 * @param {unknown} src
 * @returns {string | null} Translation key of the problem, or null when the value is valid.
 */
export function validateModelSrc(src) {
  const value = typeof src === "string" ? src.trim() : src;
  if (value == null || value === "") return null;
  return isAcceptedModelPath(value) ? null : "JOURNAL3D.Page.Src.Invalid";
}

/**
 * Validates a page's `mtl` (OBJ materials). Empty (or only spaces) is allowed: the OBJ loader then uses
 * the OBJ's own `mtllib` line. Otherwise the path must end in `.mtl` (case, query and hash ignored).
 *
 * @param {unknown} mtl
 * @returns {string | null} Translation key of the problem, or null when the value is valid.
 */
export function validateMtlPath(mtl) {
  const value = typeof mtl === "string" ? mtl.trim() : mtl;
  if (value == null || value === "") return null;
  if (typeof value !== "string") return "JOURNAL3D.Page.Mtl.Invalid";
  return extensionOf(value) === "mtl" ? null : "JOURNAL3D.Page.Mtl.Invalid";
}

/**
 * Does a page with this `src` use a material file? Only OBJ does, so the edit view shows the `mtl` field
 * only then (the saved value stays when it is hidden).
 *
 * @param {unknown} src
 * @returns {boolean}
 */
export function usesMaterialFile(src) {
  return typeof src === "string" && extensionOf(src.trim()) === "obj";
}

/** @typedef {"empty" | "loading" | "error" | "blocked" | "contextLost" | "ready"} PageViewState */

/**
 * What the viewer area of a page shows. Without a file nothing else matters and no WebGL is created.
 * `blocked`: the page waits for an active viewer slot ("Carregar aqui"). `contextLost`: the browser
 * dropped the WebGL context ("Recarregar").
 *
 * @param {{ src?: unknown, loading?: boolean, error?: unknown, blocked?: boolean, contextLost?: boolean }} state
 * @returns {PageViewState}
 */
export function pageViewState({ src, loading, error, blocked, contextLost } = {}) {
  if (!src) return "empty";
  if (error) return "error";
  if (blocked) return "blocked";
  if (contextLost) return "contextLost";
  if (loading) return "loading";
  return "ready";
}

/** @typedef {"notFound" | "blocked" | "invalid"} LoadErrorKind */

/** Messages browsers give a fetch that failed at network level (CORS, offline): Chrome, Firefox, Safari. */
const NETWORK_FAILURE = /failed to fetch|networkerror|load failed/i;

/**
 * Sorts a model load failure into what the user can do about it.
 * - `notFound`: HTTP 404/410 (three's FileLoader throws an HttpError with the fetch `response`).
 * - `blocked`: HTTP 401/403, or a fetch TypeError (the browser hides CORS failures behind it).
 * - `invalid`: everything else (parse errors, other HTTP statuses, unknown values).
 *
 * @param {unknown} error
 * @returns {LoadErrorKind}
 */
export function classifyLoadError(error) {
  if (!error || typeof error !== "object") return "invalid";
  const err = /** @type {{ response?: { status?: unknown }, status?: unknown, message?: unknown }} */ (error);
  const status = err.response?.status ?? err.status;
  if (typeof status === "number") {
    if (status === 404 || status === 410) return "notFound";
    if (status === 401 || status === 403) return "blocked";
    return "invalid";
  }
  if (error instanceof TypeError && NETWORK_FAILURE.test(String(err.message ?? ""))) return "blocked";
  return "invalid";
}

/** @type {Record<LoadErrorKind, string>} */
const LOAD_ERROR_KEYS = {
  notFound: "JOURNAL3D.Viewer.Error.NotFound",
  blocked: "JOURNAL3D.Viewer.Error.Blocked",
  invalid: "JOURNAL3D.Viewer.Error.Invalid",
};

/**
 * @param {LoadErrorKind} kind
 * @returns {string} Translation key of the message shown in the viewer.
 */
export function loadErrorMessageKey(kind) {
  return LOAD_ERROR_KEYS[kind] ?? LOAD_ERROR_KEYS.invalid;
}

/** A model file above this size (50 MB) gets the "large file" warning in the edit view (decision 07-2). */
export const LARGE_MODEL_BYTES = 50 * 1024 * 1024;

/**
 * Is a model file of this size large enough to warn about? Unknown sizes (failed HEAD, no
 * Content-Length) are never large.
 *
 * @param {unknown} bytes
 * @returns {boolean}
 */
export function isLargeModel(bytes) {
  return typeof bytes === "number" && Number.isFinite(bytes) && bytes > LARGE_MODEL_BYTES;
}

const BYTES_PER_MB = 1024 * 1024;

/**
 * Bytes as megabytes with one decimal, using the decimal separator of `lang` ("3,2" in pt-BR,
 * "3.2" in en). An unknown language falls back to English.
 *
 * @param {number} bytes
 * @param {string} [lang] BCP 47 language tag, e.g. `game.i18n.lang`.
 * @returns {string}
 */
export function formatMegabytes(bytes, lang) {
  const value = Number.isFinite(bytes) ? bytes / BYTES_PER_MB : 0;
  const options = { minimumFractionDigits: 1, maximumFractionDigits: 1 };
  try {
    return new Intl.NumberFormat(lang || "en", options).format(value);
  } catch {
    return new Intl.NumberFormat("en", options).format(value);
  }
}

/**
 * What the "loading" status shows while a model downloads: the floored percent (0 to 100) when the
 * total is known, otherwise the megabytes downloaded so far.
 *
 * @param {unknown} loaded Bytes downloaded so far.
 * @param {unknown} total Total bytes; 0 (or anything not a positive finite number) when unknown.
 * @param {string} [lang] BCP 47 language tag for the decimal separator.
 * @returns {{ key: string, data: Record<string, string> }} Translation key and its format data.
 */
export function formatLoadProgress(loaded, total, lang) {
  const bytes = typeof loaded === "number" && Number.isFinite(loaded) ? loaded : 0;
  if (typeof total === "number" && Number.isFinite(total) && total > 0) {
    const percent = Math.min(100, Math.max(0, Math.floor((bytes / total) * 100)));
    return { key: "JOURNAL3D.Viewer.LoadingPercent", data: { percent: String(percent) } };
  }
  return { key: "JOURNAL3D.Viewer.LoadingBytes", data: { size: formatMegabytes(Math.max(0, bytes), lang) } };
}
