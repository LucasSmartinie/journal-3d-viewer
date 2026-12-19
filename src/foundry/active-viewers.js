import { createActiveViewers } from "../core/active-viewers.js";

/**
 * The one active viewers pool of this client, shared by every journal and page sheet, so the limit
 * counts all open journals together. Local camera snapshots it keeps live only in this browser's
 * memory and vanish when Foundry reloads (golden rule 1).
 */
export const activeViewers = createActiveViewers();
