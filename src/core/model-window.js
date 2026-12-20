/**
 * Pure helpers for the model window (a second host of the viewer, opened from a 3D model page).
 * No Foundry here: the caller passes the page uuid, name and permission result in.
 */

/** Prefix of every model window's HTML id (the module id, so it never clashes with other apps). */
const WINDOW_ID_PREFIX = "journal-3d-viewer-window-";

/**
 * HTML id of the model window of a page: one window per page. Characters other than letters, digits,
 * `-` and `_` (the dots of a uuid, spaces in a compendium name) become `-`, so the id also works in
 * CSS selectors.
 * @param {string} uuid Page uuid.
 * @returns {string}
 */
export function modelWindowId(uuid) {
  return WINDOW_ID_PREFIX + String(uuid).replace(/[^A-Za-z0-9_-]/g, "-");
}

/**
 * Key of the model window in the active viewers pool: separate from the page shown in the journal
 * (whose key is the page uuid), so both can hold a slot and keep their own local camera snapshot.
 * @param {string} uuid Page uuid.
 * @returns {string}
 */
export function windowPoolKey(uuid) {
  return `window:${uuid}`;
}

/**
 * Title of the model window: the page name, or the generic label when the user cannot see the page
 * (below LIMITED) or the name is blank.
 * @param {{ name?: string | null, canSeeName: boolean, fallback: string }} options
 * @returns {string}
 */
export function modelWindowTitle({ name, canSeeName, fallback }) {
  const text = String(name ?? "").trim();
  return canSeeName && text ? text : fallback;
}
