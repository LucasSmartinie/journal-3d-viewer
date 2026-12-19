/**
 * Active viewers control: decides which viewers may hold a WebGL context at the same time.
 *
 * Pure module: no Foundry, no WebGL, no timers. The host (a page sheet) registers one handle per
 * viewer area and reports when it enters or leaves the visible area; the pool calls back to turn
 * viewers on and off. Browsers allow only a few WebGL contexts per page (and drop the oldest without
 * warning), so a client keeps at most `limit` active viewers across every journal.
 *
 * Policy (wayfinder 07):
 * - a viewer turns on only when its page is visible, never before;
 * - when one more needs a slot, the active viewer that has been off screen the longest is turned off;
 * - if every active viewer is visible, the request waits ("blocked") until a slot frees up, or until
 *   "Carregar aqui" (`loadHere`), which turns off the oldest active viewer;
 * - the local camera snapshot a viewer returns when it turns off is kept per key (page), in memory
 *   only, and handed back when a viewer of that key turns on again. Nothing here touches a document.
 */

/** Maximum number of active viewers per client (wayfinder 07). */
export const ACTIVE_VIEWER_LIMIT = 7;

/** @typedef {"inactive" | "active" | "blocked" | "released"} ActiveViewerState */

/**
 * @typedef {object} ActiveViewerCallbacks
 * @property {(snapshot: any) => void} onActivate Create the viewer. `snapshot` is what this key's
 *   `onDeactivate` last returned, or null.
 * @property {() => any} onDeactivate Dispose the viewer (frees WebGL) and return its local camera
 *   snapshot, or null when there is nothing to keep.
 * @property {() => void} onBlock Show "too many viewers" with a "load here" button.
 * @property {() => boolean} [isConnected] False when the page vanished without telling the pool
 *   (permission change, search filter); its slot is then freed.
 */

/**
 * @typedef {object} ActiveViewerHandle
 * @property {ActiveViewerState} state
 * @property {() => void} show The page entered the visible area: ask for a slot.
 * @property {() => void} hide The page left the visible area (keeps its slot until someone needs it).
 * @property {() => void} loadHere Take a slot even if every active viewer is visible.
 * @property {() => void} release Free the slot for good (sheet closed, page hidden, no file, error).
 */

/**
 * @typedef {object} ActiveViewersPool
 * @property {number} limit
 * @property {number} activeCount
 * @property {(key: string, callbacks: ActiveViewerCallbacks) => ActiveViewerHandle} register
 */

/**
 * @typedef {object} Entry
 * @property {string} key
 * @property {ActiveViewerCallbacks} callbacks
 * @property {ActiveViewerHandle} handle
 * @property {ActiveViewerState} state
 * @property {boolean} visible
 * @property {number} hiddenAt Sequence number of the last time it left the screen.
 * @property {number} activatedAt Sequence number of the last time it turned on.
 * @property {number} blockedAt Sequence number of the moment it started waiting.
 */

/**
 * @param {{ limit?: number }} [options]
 * @returns {ActiveViewersPool}
 */
export function createActiveViewers({ limit = ACTIVE_VIEWER_LIMIT } = {}) {
  /** @type {Set<Entry>} Registered and not released. */
  const entries = new Set();
  /** @type {Map<string, unknown>} Local camera snapshots per key; memory only. */
  const snapshots = new Map();
  let seq = 0;

  const active = () => [...entries].filter((e) => e.state === "active");

  /** @param {Entry} entry */
  function activate(entry) {
    entry.state = "active";
    entry.activatedAt = ++seq;
    entry.callbacks.onActivate(snapshots.get(entry.key) ?? null);
  }

  /**
   * Turns an active viewer off and keeps its local camera snapshot.
   * @param {Entry} entry
   */
  function turnOff(entry) {
    const snapshot = entry.callbacks.onDeactivate();
    if (snapshot != null) snapshots.set(entry.key, snapshot);
  }

  /** @param {Entry} entry */
  function block(entry) {
    if (entry.state === "blocked" || entry.state === "released") return;
    entry.state = "blocked";
    entry.blockedAt = ++seq;
    entry.callbacks.onBlock();
  }

  /** @param {Entry} entry */
  function release(entry) {
    if (entry.state === "released") return;
    const wasActive = entry.state === "active";
    entry.state = "released";
    entries.delete(entry);
    if (wasActive) turnOff(entry);
  }

  /** Frees the slots of pages whose element left the document without a callback. */
  function pruneVanished() {
    for (const entry of [...entries]) {
      if (entry.callbacks.isConnected && !entry.callbacks.isConnected()) release(entry);
    }
  }

  /**
   * Gives `entry` a slot if it can. With `force`, turns off the oldest active viewer when every
   * active viewer is visible.
   * @param {Entry} entry
   * @param {boolean} force
   * @returns {boolean} Whether it turned on.
   */
  function acquire(entry, force) {
    if (active().length >= limit) pruneVanished();
    if (entry.state === "released") return false;
    const current = active();
    if (current.length < limit) {
      activate(entry);
      return true;
    }
    const offScreen = current.filter((e) => !e.visible).sort((a, b) => a.hiddenAt - b.hiddenAt);
    let victim = offScreen[0];
    if (!victim && force) victim = [...current].sort((a, b) => a.activatedAt - b.activatedAt)[0];
    if (!victim) return false;
    victim.state = "inactive";
    turnOff(victim);
    // A visible viewer turned off by "load here" waits for a slot like any other visible one.
    if (victim.visible && victim.state === "inactive") block(victim);
    activate(entry);
    return true;
  }

  /** Hands freed slots (or off-screen ones) to visible viewers that are waiting, oldest first. */
  function serveWaiting() {
    const waiting = [...entries]
      .filter((e) => e.state === "blocked")
      .sort((a, b) => a.blockedAt - b.blockedAt);
    for (const entry of waiting) {
      if (entry.state !== "blocked") continue;
      if (!acquire(entry, false)) break;
    }
  }

  /**
   * @param {string} key
   * @param {ActiveViewerCallbacks} callbacks
   * @returns {ActiveViewerHandle}
   */
  function register(key, callbacks) {
    /** @type {Entry} */
    const entry = {
      key,
      callbacks,
      state: "inactive",
      visible: false,
      hiddenAt: 0,
      activatedAt: 0,
      blockedAt: 0,
      handle: /** @type {any} */ (null),
    };
    entries.add(entry);
    entry.handle = {
      get state() {
        return entry.state;
      },
      show() {
        if (entry.state === "released") return;
        entry.visible = true;
        if (entry.state !== "inactive") return;
        if (!acquire(entry, false)) block(entry);
      },
      hide() {
        if (entry.state === "released") return;
        entry.visible = false;
        entry.hiddenAt = ++seq;
        if (entry.state === "blocked") entry.state = "inactive";
        else if (entry.state === "active") serveWaiting();
      },
      loadHere() {
        if (entry.state === "released" || entry.state === "active") return;
        entry.visible = true;
        if (!acquire(entry, true)) block(entry);
      },
      release() {
        const wasActive = entry.state === "active";
        release(entry);
        if (wasActive) serveWaiting();
      },
    };
    return entry.handle;
  }

  return {
    get limit() {
      return limit;
    },
    get activeCount() {
      return active().length;
    },
    register,
  };
}
