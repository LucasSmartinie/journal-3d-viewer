import { disposeObject3D } from "../core/dispose.js";
import { modeChanged, resolveModeOptions } from "../core/mode-options.js";
import {
  classifyLoadError,
  normalizeBackgroundColor,
  formatLoadProgress,
  loadErrorMessageKey,
  pageViewState,
} from "../core/page-rules.js";
import { ModelViewer } from "../core/viewer.js";
import { activeViewers } from "./active-viewers.js";
import { MODULE_ID } from "./constants.js";
import { configuredRenderOptions } from "./settings.js";

/** Handlebars partial with the viewer markup (stage, status, warning line, toolbar), shared by every host. */
export const VIEWER_PARTIAL = `modules/${MODULE_ID}/templates/viewer.hbs`;

const STAGE_SELECTOR = `.${MODULE_ID}-stage`;
const VIEWER_SELECTOR = `.${MODULE_ID}-viewer`;
const STATUS_CLASS = `${MODULE_ID}-status`;
const STATUS_BODY_CLASS = `${MODULE_ID}-status-body`;
const STATUS_ACTION_CLASS = `${MODULE_ID}-status-action`;
const WARNING_CLASS = `${MODULE_ID}-warning`;
const PROGRESS_CLASS = `${MODULE_ID}-progress`;
const SR_ONLY_CLASS = `${MODULE_ID}-sr-only`;

/**
 * Translation of the loader warning codes (docs/ARCHITECTURE.md, Loader contract). Codes without an
 * entry are not shown.
 * @type {Record<string, string>}
 */
const WARNING_KEYS = {
  materialsMissing: "JOURNAL3D.Viewer.Warning.MaterialsMissing",
  texturesMissing: "JOURNAL3D.Viewer.Warning.TexturesMissing",
};

/**
 * What the viewer shows: the page's system data, or a copy of it (a window opened from a snapshot).
 * @typedef {object} ViewerData
 * @property {string} src
 * @property {string} [mtl]
 * @property {string} [mode]
 * @property {Record<string, unknown>} [modeOptions]
 * @property {import("../core/framing.js").CameraState | null} [initialView]
 * @property {string} [lighting]
 * @property {string} [background]
 */

/**
 * What a host keeps in the active viewers pool when its viewer turns off: the local camera and the
 * file it was looking at, so a camera framed for an old file is never applied to a new one.
 * @typedef {{ src: string, camera: import("../core/framing.js").CameraState }} CameraSnapshot
 */

/**
 * @typedef {object} ViewerHostConfig
 * @property {() => string} key Key in the active viewers pool (page uuid, or `window:<uuid>`).
 * @property {() => ViewerData | null | undefined} data Current data to show.
 * @property {() => HTMLElement | null | undefined} root Element that contains the viewer markup.
 * @property {() => boolean} canEdit Whether this user may edit the page (only changes the empty hint).
 * @property {() => boolean} [isConnected] False once the host no longer shows the viewer, so the pool
 *   frees its slot. Defaults to `root().isConnected`.
 * @property {boolean} [loadOnRegister] Take the slot like "Carregar aqui" every time the host registers
 *   in the pool (a window the user just opened), instead of waiting for a free one.
 */

/**
 * Runs one viewer inside a Foundry app: its slot in the client's active viewers pool, the visibility
 * observer that asks for and gives back the slot, loading (progress, warnings, errors), the status
 * overlay, WebGL context loss and the move between browser windows (detached apps).
 *
 * Hosts: the 3D model page shown in a journal (ModelPageSheet) and the model window (ModelWindow).
 * The host app owns the document: this class never writes to one (golden rule 1). It reads the data
 * through `config.data()` on every call, so it always sees the latest page.
 */
export class ViewerHost {
  /**
   * Plug-in catalogs (loaders, modes, lighting), set once by src/foundry/index.js before any app renders.
   * @type {ReturnType<typeof import("../catalogs.js").createCatalogs> | null}
   */
  static catalogs = null;

  /** @type {ViewerHostConfig} */
  #config;

  /** @type {ModelViewer | null} */
  #viewer = null;

  /** `src` shown in the viewer. Set only once its load succeeded, so a failed file is tried again. */
  #loadedSrc = "";

  /** `src` being downloaded right now ("" when nothing is loading). */
  #loadingSrc = "";

  /** Material file (`mtl`) asked for in the last load, so a new one reloads the model in place. */
  #loadMtl = "";

  /**
   * Last failed load. While the data keeps this `src`, the error stays on screen and the file is not
   * fetched again on every journal re-render; choosing another file, or reopening the host, retries.
   * @type {{ src: string, kind: import("../core/page-rules.js").LoadErrorKind } | null}
   */
  #failure = null;

  /** Increases on every load request, so a slow load for an old `src` is discarded. */
  #loadToken = 0;

  /**
   * This host's slot in the active viewers pool; null (or released) while there is no file, the file
   * failed, or the host is closed.
   * @type {import("../core/active-viewers.js").ActiveViewerHandle | null}
   */
  #slot = null;

  /** Reports when the viewer area enters or leaves the visible area. */
  #visibility = /** @type {IntersectionObserver | null} */ (null);

  /** Browser window `#visibility` was created by (detached apps live in another one). */
  #visibilityWindow = /** @type {any} */ (null);

  /** Element `#visibility` watches (replaced on every render). */
  #observed = /** @type {Element | null} */ (null);

  /** The browser dropped this viewer's WebGL context; the viewer is kept only to read its camera. */
  #contextLost = false;

  /**
   * Partial load warnings of the model on screen (e.g. OBJ without its .mtl). Memory only; cleared when
   * another model loads or the viewer is disposed.
   * @type {{ code: string, count?: number }[]}
   */
  #warnings = [];

  /**
   * Latest download progress of the model being loaded (null until the loader reports any). Memory
   * only; drives the "Carregando… 42%" text.
   * @type {{ loaded: number, total: number } | null}
   */
  #progress = null;

  /** A progress text update is waiting for the next animation frame (at most one per frame). */
  #progressQueued = false;

  /** Local camera to put back once the model being loaded is shown (viewer turned on again). */
  #restoreCamera = /** @type {import("../core/framing.js").CameraState | null} */ (null);

  /**
   * Mode id and resolved options last given to the viewer, so a re-render applies a changed mode
   * (e.g. the GM switched orbit to turntable) without touching the local camera.
   * @type {import("../core/mode-options.js").AppliedMode | null}
   */
  #appliedMode = null;

  /** Background colour last given to the viewer ("" = transparent), so a changed one reaches it. */
  #appliedBackground = "";

  /** Id of the lighting preset the viewer runs, so a changed one reaches it. */
  #appliedLighting = "";

  /** @param {ViewerHostConfig} config */
  constructor(config) {
    this.#config = config;
  }

  /** @returns {ViewerData | null} */
  #data() {
    return this.#config.data() ?? null;
  }

  /** @returns {string} */
  #src() {
    return this.#data()?.src ?? "";
  }

  /** @returns {HTMLElement | null} */
  #root() {
    return this.#config.root() ?? null;
  }

  /** Whether a viewer exists right now (it may still be loading). */
  get hasViewer() {
    return !!this.#viewer;
  }

  /**
   * Call after every render of the host. Keeps the same viewer across re-renders (only moves its canvas
   * into the new DOM), starts or releases it as the data asks, and refreshes the status.
   * @returns {boolean} Whether the host shows a viewer area for a file (so it follows window moves).
   */
  render() {
    const stage = this.#root()?.querySelector(STAGE_SELECTOR);
    if (!stage) return false;
    const src = this.#src();
    if (this.#failure && this.#failure.src !== src) this.#failure = null;
    // No file, or a file that failed: no WebGL context and no slot at all, just the message.
    if (!src || this.#failure) {
      this.#releaseSlot();
      this.renderStatus();
      return false;
    }
    const registering = !this.#slot || this.#slot.state === "released";
    const slot = this.#ensureSlot();
    // A new file gets a fresh viewer, so the previous model never stays on screen under the new one.
    if (this.#viewer && src !== this.#loadedSrc && src !== this.#loadingSrc) this.#disposeViewer();
    // Re-renders happen on any update. Keep the same viewer and only move its canvas into the new DOM;
    // the viewer sizes itself with a ResizeObserver once the element is in the document, so nothing is
    // measured here.
    // A new initial view (saved by someone else, or by this user) only changes the next reset: the
    // local camera of whoever is looking never jumps. A new mode or mode option is applied at once.
    if (this.#viewer) {
      this.#viewer.mount(/** @type {HTMLElement} */ (stage));
      this.#viewer.setInitialView(this.#data()?.initialView ?? null);
      this.#applyMode(this.#viewer);
      this.#applyLook(this.#viewer);
      // Same model file with another material file: load it again in the same viewer, on the camera
      // this user has now (the warning line follows the new result).
      if ((this.#data()?.mtl ?? "") !== this.#loadMtl) {
        if (this.#loadedSrc) this.#restoreCamera = this.#viewer.getLocalCamera();
        this.#loadModel(src);
      }
    } else if (registering && this.#config.loadOnRegister) {
      // The user just asked to see it: take a slot like "Carregar aqui" (onActivate starts the viewer).
      slot.loadHere();
    } else if (slot.state === "active") this.#startViewer(/** @type {HTMLElement} */ (stage), null);
    // Not active yet: the viewer is created when the pool gives this host a slot (see #onActivate).
    const area = this.#root()?.querySelector(VIEWER_SELECTOR);
    // The model may have failed synchronously (no loader), which already released the slot.
    if (area && this.#slot) this.#observeVisibility(area);
    this.renderStatus();
    return !!this.#slot;
  }

  /**
   * Registers this host in the active viewers pool, again if the pool released it because its element
   * left the document.
   * @returns {import("../core/active-viewers.js").ActiveViewerHandle}
   */
  #ensureSlot() {
    if (this.#slot && this.#slot.state !== "released") return this.#slot;
    this.#slot = activeViewers().register(this.#config.key(), {
      onActivate: (snapshot) => this.#onActivate(snapshot),
      onDeactivate: () => this.#onDeactivate(),
      onBlock: () => this.renderStatus(),
      isConnected: () =>
        this.#config.isConnected ? this.#config.isConnected() : !!this.#root()?.isConnected,
    });
    return this.#slot;
  }

  /**
   * The pool gave this host a slot: create the viewer and load the model, on the local camera the user
   * left it on when it was turned off (same file only).
   * @param {CameraSnapshot | null} snapshot
   */
  #onActivate(snapshot) {
    const stage = this.#root()?.querySelector(STAGE_SELECTOR);
    const src = this.#src();
    if (!stage || !src || this.#failure) return;
    this.#disposeViewer();
    this.#startViewer(/** @type {HTMLElement} */ (stage), snapshot?.src === src ? snapshot.camera : null);
    this.renderStatus();
  }

  /**
   * The pool needs the slot (or the host closed): free the WebGL context and hand back the local
   * camera, kept in the pool's memory only. The stage keeps its neutral background.
   * @returns {CameraSnapshot | null}
   */
  #onDeactivate() {
    const snapshot = this.#cameraSnapshot();
    this.#disposeViewer();
    this.renderStatus();
    return snapshot;
  }

  /** @returns {CameraSnapshot | null} */
  #cameraSnapshot() {
    if (this.#viewer && this.#loadedSrc) {
      return { src: this.#loadedSrc, camera: this.#viewer.getLocalCamera() };
    }
    // Turned off again before the model arrived: keep the camera it was going to restore.
    if (this.#restoreCamera && this.#loadingSrc)
      return { src: this.#loadingSrc, camera: this.#restoreCamera };
    return null;
  }

  /**
   * Watches the viewer area so the host asks for a slot only while it is visible. Separate from the
   * viewer's own IntersectionObserver, which only pauses rendering of an existing viewer: this one
   * decides whether a viewer (and its WebGL context) exists at all.
   * @param {Element} area
   */
  #observeVisibility(area) {
    const win = area.ownerDocument?.defaultView ?? globalThis;
    if (this.#observed === area && this.#visibilityWindow === win) return;
    const IO = win.IntersectionObserver;
    if (!IO) {
      this.#slot?.show();
      return;
    }
    // An observer only sees elements of its own browser window: a detached app (`detachWindow`)
    // needs one created by the window the viewer now lives in.
    if (this.#visibility && this.#visibilityWindow !== win) {
      this.#visibility.disconnect();
      this.#visibility = null;
      this.#observed = null;
    }
    this.#visibilityWindow = win;
    this.#visibility ??= new IO((entries) => this.#onVisibility(entries));
    if (this.#observed) this.#visibility.unobserve(this.#observed);
    this.#observed = area;
    this.#visibility.observe(area);
  }

  /**
   * The viewer element may have moved to another browser window without a render (the app was
   * detached or attached again, or re-rendered inside a detached window). Re-watch the viewer area
   * from the right window and let the viewer follow. Returns true when something changed.
   */
  syncDetachedWindow() {
    const area = this.#observed;
    if (!area) return false;
    const win = area.ownerDocument?.defaultView ?? globalThis;
    const moved = win !== this.#visibilityWindow;
    if (moved) this.#observeVisibility(area);
    const viewerMoved = this.#viewer?.syncWindow() ?? false;
    return moved || viewerMoved;
  }

  /** @param {IntersectionObserverEntry[]} entries */
  #onVisibility(entries) {
    const entry = entries.filter((e) => e.target === this.#observed).at(-1);
    if (!entry) return;
    // Not intersecting because it now lives in another window: watch it from there instead.
    if (!entry.isIntersecting && this.syncDetachedWindow()) return;
    if (!this.#src() || this.#failure) return;
    const slot = this.#ensureSlot();
    const before = slot.state;
    if (entry.isIntersecting) slot.show();
    else slot.hide();
    // Leaving the screen while waiting drops the "too many" message; announce only real changes.
    if (slot.state !== before) this.renderStatus();
  }

  /** Gives the slot back to the pool (golden rule 4) and stops watching the viewer area. */
  #releaseSlot() {
    this.#visibility?.disconnect();
    this.#visibility = null;
    this.#visibilityWindow = null;
    this.#observed = null;
    const slot = this.#slot;
    this.#slot = null;
    slot?.release();
    this.#disposeViewer();
  }

  /**
   * The host closed (or the journal hid the page): free the slot and the viewer, and forget the last
   * failure so reopening tries the file again.
   */
  release() {
    this.#releaseSlot();
    this.#failure = null;
  }

  /**
   * Shows the state (no file, loading, load error, too many viewers, context lost) on top of the stage
   * and hides the toolbar buttons that need a loaded model. Called on render and when a load finishes,
   * without re-rendering.
   */
  renderStatus() {
    const container = this.#root()?.querySelector(VIEWER_SELECTOR);
    if (!container) return;
    const src = this.#src();
    const state = pageViewState({
      src,
      loading: !!src && src === this.#loadingSrc,
      error: this.#failure?.kind,
      blocked: this.#slot?.state === "blocked",
      contextLost: this.#contextLost,
    });
    /** @type {HTMLElement} */ (container).dataset.state = state;
    const save = container.querySelector('[data-action="journal3dSaveInitialView"]');
    if (save) {
      /** @type {HTMLButtonElement} */ (save).disabled =
        state !== "ready" || !this.#viewer || !this.#loadedSrc;
    }

    // The live region lives in the template; only its content and data-state change, so screen
    // readers announce the new message (a region added together with its text is often skipped).
    const status = /** @type {HTMLElement | null} */ (container.querySelector(`.${STATUS_CLASS}`));
    if (!status) return;
    status.dataset.state = state;
    this.#renderWarnings(container, state);
    if (state === "ready") {
      status.replaceChildren();
      return;
    }

    const doc = container.ownerDocument ?? document;
    const body = doc.createElement("div");
    body.classList.add(STATUS_BODY_CLASS);
    const icon = doc.createElement("i");
    icon.inert = true;
    /** @type {string[]} */
    const lines = [];
    /** @type {{ action: string, label: string } | null} */
    let button = null;
    if (state === "empty") {
      icon.className = "fa-solid fa-cube";
      lines.push(game.i18n.localize("JOURNAL3D.Viewer.Empty"));
      if (this.#config.canEdit()) lines.push(game.i18n.localize("JOURNAL3D.Viewer.EmptyHint"));
    } else if (state === "loading") {
      icon.className = "fa-solid fa-spinner fa-spin";
      // The live region announces only "Carregando…" (hidden visually); the visible text with the
      // changing percent is aria-hidden, so screen readers are not flooded with every percent.
      const announced = doc.createElement("span");
      announced.classList.add(SR_ONLY_CLASS);
      announced.textContent = game.i18n.localize("JOURNAL3D.Viewer.Loading");
      const progress = doc.createElement("p");
      progress.classList.add(PROGRESS_CLASS);
      progress.setAttribute("aria-hidden", "true");
      progress.textContent = this.#progressText();
      body.append(announced, progress);
    } else if (state === "blocked") {
      icon.className = "fa-solid fa-layer-group";
      lines.push(game.i18n.localize("JOURNAL3D.Viewer.TooMany"));
      button = { action: "journal3dLoadHere", label: game.i18n.localize("JOURNAL3D.Viewer.LoadHere") };
    } else if (state === "contextLost") {
      icon.className = "fa-solid fa-triangle-exclamation";
      body.setAttribute("role", "alert");
      lines.push(game.i18n.localize("JOURNAL3D.Viewer.ContextLost"));
      button = { action: "journal3dReload", label: game.i18n.localize("JOURNAL3D.Viewer.Reload") };
    } else {
      icon.className = "fa-solid fa-triangle-exclamation";
      // The error interrupts: it goes in an alert inside the polite status region.
      body.setAttribute("role", "alert");
      lines.push(game.i18n.localize(loadErrorMessageKey(this.#failure?.kind ?? "invalid")));
    }
    body.prepend(icon);
    for (const text of lines) {
      const p = doc.createElement("p");
      p.textContent = text;
      body.append(p);
    }
    if (button) {
      const el = doc.createElement("button");
      el.type = "button";
      el.classList.add(STATUS_ACTION_CLASS);
      el.dataset.action = button.action;
      el.textContent = button.label;
      body.append(el);
    }
    status.replaceChildren(body);
  }

  /**
   * Fills the discreet warning line at the bottom of the viewer (partial load: missing .mtl or
   * textures). Shown only while the model is on screen.
   * @param {Element} container
   * @param {import("../core/page-rules.js").PageViewState} state
   */
  #renderWarnings(container, state) {
    const line = /** @type {HTMLElement | null} */ (container.querySelector(`.${WARNING_CLASS}`));
    if (!line) return;
    const texts =
      state === "ready"
        ? this.#warnings
            .filter((warning) => WARNING_KEYS[warning.code])
            .map((warning) =>
              game.i18n.format(WARNING_KEYS[warning.code], { count: String(warning.count ?? 0) }),
            )
        : [];
    const text = texts.join(" · ");
    if (line.textContent !== text) line.textContent = text;
    line.hidden = !text;
  }

  /**
   * Gives the viewer the data's mode (unknown ids fall back to orbit) when it differs from the one it
   * runs, so a page update reaches open viewers. Never moves the local camera.
   * @param {ModelViewer} viewer
   */
  #applyMode(viewer) {
    const data = this.#data();
    const modes = ViewerHost.catalogs?.modes;
    const mode = modes?.get(data?.mode ?? "") ?? modes?.get("orbit");
    if (!mode) return;
    const next = { id: mode.id, options: resolveModeOptions(mode.options, data?.modeOptions) };
    if (!modeChanged(this.#appliedMode, next)) return;
    viewer.setMode(mode, next.options);
    this.#appliedMode = next;
  }

  /**
   * Gives the viewer the data's background when it differs from the one it shows, so saving the edit
   * view reaches open viewers at once. Never reloads the model or moves the local camera.
   * @param {ModelViewer} viewer
   */
  #applyLook(viewer) {
    const background = this.#background();
    if (background !== this.#appliedBackground) {
      viewer.setBackground(background);
      this.#appliedBackground = background;
    }
    const lighting = this.#lightingPreset();
    if ((lighting?.id ?? "") !== this.#appliedLighting) {
      viewer.setLighting(lighting);
      this.#appliedLighting = lighting?.id ?? "";
    }
  }

  /** @returns {string} The data's background as `#rrggbb`, or "" (transparent) for empty or unreadable values. */
  #background() {
    return normalizeBackgroundColor(this.#data()?.background) ?? "";
  }

  /**
   * The data's lighting preset; unknown ids (a preset from a module that is no longer active) fall back
   * to the default.
   * @returns {import("../core/viewer.js").LightingPreset | null}
   */
  #lightingPreset() {
    const presets = ViewerHost.catalogs?.lighting;
    return presets?.get(this.#data()?.lighting ?? "") ?? presets?.get("studio") ?? null;
  }

  /**
   * Creates the viewer and loads the model. Only while this host holds an active slot.
   * @param {HTMLElement} stage
   * @param {import("../core/framing.js").CameraState | null} camera Local camera to restore once loaded.
   */
  #startViewer(stage, camera) {
    const data = this.#data();
    if (!data) return;
    const lighting = this.#lightingPreset() ?? undefined;
    const viewer = new ModelViewer(stage, {
      ...configuredRenderOptions(),
      initialView: data.initialView ?? null,
      background: this.#background() || undefined,
      lighting,
      onContextLost: () => {
        if (viewer !== this.#viewer) return;
        this.#contextLost = true;
        this.renderStatus();
      },
    });
    this.#viewer = viewer;
    this.#appliedBackground = this.#background();
    this.#appliedLighting = lighting?.id ?? "";
    this.#contextLost = false;
    this.#restoreCamera = camera;
    this.#appliedMode = null;
    this.#applyMode(viewer);
    if (data.src) this.#loadModel(data.src);
  }

  /** @param {string} src */
  async #loadModel(src) {
    const viewer = this.#viewer;
    if (!viewer) return;
    const token = ++this.#loadToken;
    this.#loadingSrc = src;
    this.#loadMtl = this.#data()?.mtl ?? "";
    this.#warnings = [];
    this.#progress = null;
    const loader = ViewerHost.catalogs?.loaders.findForPath(src);
    if (!loader) {
      this.#onLoadFailed(src, new Error(`No loader for "${src}"`));
      return;
    }
    try {
      const { object, warnings } = await loader.load(src, {
        mtl: this.#loadMtl || undefined,
        onProgress: (/** @type {number} */ loaded, /** @type {number} */ total) =>
          this.#onProgress(token, loaded, total),
      });
      if (token !== this.#loadToken || viewer !== this.#viewer || viewer.disposed) {
        // Stale: src changed or the viewer closed while loading. Free the unused model.
        disposeObject3D(object);
        return;
      }
      viewer.setModel(object);
      // Turned on again: back to where this user left the camera (setModel may have reframed it).
      if (this.#restoreCamera) viewer.setLocalCamera(this.#restoreCamera);
      this.#restoreCamera = null;
      this.#loadingSrc = "";
      this.#loadedSrc = src;
      this.#warnings = Array.isArray(warnings) ? warnings : [];
      this.renderStatus();
    } catch (error) {
      if (token !== this.#loadToken) return;
      this.#onLoadFailed(src, error);
    }
  }

  /**
   * Loader progress: keeps the latest numbers and updates the status text in place (no re-render), at
   * most once per animation frame. Progress of a stale load (other `src`, viewer closed) is ignored.
   * @param {number} token Load token of the load reporting it.
   * @param {number} loaded
   * @param {number} total
   */
  #onProgress(token, loaded, total) {
    if (token !== this.#loadToken) return;
    this.#progress = { loaded, total };
    if (this.#progressQueued) return;
    this.#progressQueued = true;
    const view = this.#root()?.ownerDocument?.defaultView ?? globalThis;
    view.requestAnimationFrame(() => {
      this.#progressQueued = false;
      if (token !== this.#loadToken) return;
      const line = this.#root()?.querySelector(`${VIEWER_SELECTOR} .${PROGRESS_CLASS}`);
      if (!line) return;
      const text = this.#progressText();
      if (line.textContent !== text) line.textContent = text;
    });
  }

  /** @returns {string} "Carregando…", with the percent or megabytes once the loader reports progress. */
  #progressText() {
    if (!this.#progress) return game.i18n.localize("JOURNAL3D.Viewer.Loading");
    const { key, data } = formatLoadProgress(this.#progress.loaded, this.#progress.total, game.i18n.lang);
    return game.i18n.format(key, data);
  }

  /**
   * Logs the original error for whoever needs to diagnose it, frees the viewer (and any previous
   * model) and shows the translated message in its place.
   * @param {string} src
   * @param {unknown} error
   */
  #onLoadFailed(src, error) {
    console.error(`${MODULE_ID} | Could not load "${src}"`, error);
    this.#failure = { src, kind: classifyLoadError(error) };
    this.#releaseSlot();
    this.renderStatus();
  }

  /** Puts this user's local camera back on the initial view (or automatic framing). Everyone can. */
  resetView() {
    this.#viewer?.resetCamera();
  }

  /**
   * The local camera to save as the initial view, or null while there is nothing to save (no viewer,
   * model not loaded yet, or the data changed file meanwhile: until the model is loaded the camera is
   * the default one, not a view of this model). Reading it does not move the camera.
   * @returns {import("../core/framing.js").CameraState | null}
   */
  savableCamera() {
    const viewer = this.#viewer;
    if (!viewer || !this.#loadedSrc || this.#loadedSrc !== this.#src()) return null;
    return viewer.getLocalCamera();
  }

  /**
   * The host removed the initial view from the page: move this user's local camera to the automatic
   * framing to show the result.
   */
  initialViewCleared() {
    const viewer = this.#viewer;
    if (viewer && !viewer.disposed) {
      viewer.setInitialView(null);
      viewer.resetCamera();
    }
  }

  /**
   * "Carregar aqui": take a slot even if every active viewer is visible; the pool turns off the
   * oldest one.
   */
  loadHere() {
    if (!this.#src() || this.#failure) return;
    this.#ensureSlot().loadHere();
    this.renderStatus();
    this.#focusViewer();
  }

  /**
   * "Recarregar" after the browser dropped the WebGL context: a new viewer in the same slot, on the
   * same local camera.
   */
  reload() {
    const stage = this.#root()?.querySelector(STAGE_SELECTOR);
    if (!stage || this.#slot?.state !== "active") return;
    const snapshot = this.#cameraSnapshot();
    const src = this.#src();
    this.#disposeViewer();
    if (src && !this.#failure) {
      this.#startViewer(/** @type {HTMLElement} */ (stage), snapshot?.src === src ? snapshot.camera : null);
    }
    this.renderStatus();
    this.#focusViewer();
  }

  /**
   * The status button the user just clicked ("Carregar aqui", "Recarregar") is removed when the
   * status changes; keep keyboard focus on the viewer instead of losing it to the document body.
   * Only called from those button actions, never on render.
   */
  #focusViewer() {
    const container = /** @type {HTMLElement | null} */ (this.#root()?.querySelector(VIEWER_SELECTOR));
    container?.focus({ preventScroll: true });
  }

  #disposeViewer() {
    this.#loadToken++;
    this.#viewer?.dispose();
    this.#viewer = null;
    this.#loadedSrc = "";
    this.#loadingSrc = "";
    this.#loadMtl = "";
    this.#contextLost = false;
    this.#restoreCamera = null;
    this.#warnings = [];
    this.#progress = null;
    this.#appliedMode = null;
  }
}
