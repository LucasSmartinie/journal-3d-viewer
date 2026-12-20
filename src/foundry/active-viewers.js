import { createActiveViewers } from "../core/active-viewers.js";
import { configuredActiveViewerLimit } from "./settings.js";

/** @type {import("../core/active-viewers.js").ActiveViewersPool | null} */
let pool = null;

/**
 * The one active viewers pool of this client, shared by every journal and page sheet, so the limit
 * counts all open journals together. Created the first time a viewer asks for a slot (after `init`
 * registered the settings), with the limit this browser chose; changing it asks for a reload. Local
 * camera snapshots it keeps live only in this browser's memory and vanish when Foundry reloads
 * (golden rule 1).
 * @returns {import("../core/active-viewers.js").ActiveViewersPool}
 */
export function activeViewers() {
  pool ??= createActiveViewers({ limit: configuredActiveViewerLimit() });
  return pool;
}
