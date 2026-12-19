import { disposeObject3D } from "../core/dispose.js";
import { resolveModeOptions } from "../core/mode-options.js";
import {
  classifyLoadError,
  formatLoadProgress,
  formatMegabytes,
  isLargeModel,
  loadErrorMessageKey,
  pageViewState,
  usesMaterialFile,
  validateModelSrc,
  validateMtlPath,
} from "../core/page-rules.js";
import { ModelViewer } from "../core/viewer.js";
import { activeViewers } from "./active-viewers.js";
import { MODULE_ID } from "./constants.js";

const { JournalEntryPageHandlebarsSheet } = foundry.applications.sheets.journal;

const TEMPLATES = `modules/${MODULE_ID}/templates/model-page`;
const STAGE_SELECTOR = `.${MODULE_ID}-page-stage`;
const VIEWER_SELECTOR = `.${MODULE_ID}-viewer`;
const STATUS_CLASS = `${MODULE_ID}-status`;
const STATUS_BODY_CLASS = `${MODULE_ID}-status-body`;
const STATUS_ACTION_CLASS = `${MODULE_ID}-status-action`;
const WARNING_CLASS = `${MODULE_ID}-warning`;
const PROGRESS_CLASS = `${MODULE_ID}-progress`;
const SR_ONLY_CLASS = `${MODULE_ID}-sr-only`;

/** How long the edit view waits for the model file's size before rendering without it. */
const SIZE_TIMEOUT_MS = 3000;

/**
 * Size of a model file from a HEAD request's Content-Length. Any failure (network, CORS, HTTP error,
 * timeout, no header) gives null, which means "no large file warning".
 * @param {string} src
 * @returns {Promise<number | null>}
 */
async function fetchModelSize(src) {
  try {
    const response = await fetch(src, { method: "HEAD", signal: AbortSignal.timeout(SIZE_TIMEOUT_MS) });
    if (!response.ok) return null;
    const header = response.headers.get("Content-Length");
    if (!header) return null;
    const bytes = Number(header);
    return Number.isFinite(bytes) ? bytes : null;
  } catch {
    return null;
  }
}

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
 * What a page keeps in the active viewers pool when its viewer turns off: the local camera and the
 * file it was looking at, so a camera framed for an old file is never applied to a new one.
 * @typedef {{ src: string, camera: import("../core/framing.js").CameraState }} CameraSnapshot
 */

/**
 * Sheet of a 3D model page.
 *
 * Foundry builds two instances per page: the journal's view instance (`mode: "view"`, embedded in the
 * journal, holds the viewer) and `page.sheet` for editing (core header + file field, no 3D preview).
 *
 * The class name is part of the sheet registration id (`journal-3d-viewer.ModelPageSheet`), so it must
 * never change; the Vite build keeps class names for that reason.
 *
 * Only the view instance has a viewer, and only while it holds a slot in the client's active viewers
 * pool: it turns on when the viewer area becomes visible and off (neutral background) when the pool
 * needs the slot for another page; turning on again restores the local camera from the pool.
 *
 * Golden rule 1: the viewer's camera lives only in this browser's memory. The one document write is
 * the explicit "save current view as initial" button (and its "clear" counterpart), which stores
 * `system.initialView` for users who can edit the page.
 */
export class ModelPageSheet extends JournalEntryPageHandlebarsSheet {
  /**
   * Plug-in catalogs (loaders, modes, lighting), set once by src/foundry/index.js before any sheet renders.
   * @type {ReturnType<typeof import("../catalogs.js").createCatalogs> | null}
   */
  static catalogs = null;

  /** View instances that show a viewer area, so window changes (detach/attach) can reach them. */
  static #shown = new Set();

  /**
   * Called after Foundry opened or closed a detached window: every shown page re-checks which browser
   * window its element lives in (page sheets inside a journal get no callback of their own).
   */
  static syncDetachedWindows() {
    for (const sheet of ModelPageSheet.#shown) sheet.syncDetachedWindow();
  }

  static DEFAULT_OPTIONS = {
    classes: [`${MODULE_ID}-page`],
    window: { icon: "fa-solid fa-cube" },
    // Prefixed: the journal around the view instance also handles [data-action] clicks.
    actions: {
      journal3dResetView: ModelPageSheet.#onResetView,
      journal3dSaveInitialView: ModelPageSheet.#onSaveInitialView,
      journal3dClearInitialView: ModelPageSheet.#onClearInitialView,
      journal3dLoadHere: ModelPageSheet.#onLoadHere,
      journal3dReload: ModelPageSheet.#onReload,
    },
  };

  static EDIT_PARTS = {
    header: super.EDIT_PARTS.header,
    content: {
      template: `${TEMPLATES}/edit.hbs`,
      classes: ["standard-form", "scrollable"],
      scrollable: [""],
    },
    footer: super.EDIT_PARTS.footer,
  };

  static VIEW_PARTS = {
    content: { template: `${TEMPLATES}/view.hbs`, root: true },
  };

  /** @type {ModelViewer | null} */
  #viewer = null;

  /** `src` shown in the viewer. Set only once its load succeeded, so a failed file is tried again. */
  #loadedSrc = "";

  /** `src` being downloaded right now ("" when nothing is loading). */
  #loadingSrc = "";

  /**
   * Last failed load. While the page keeps this `src`, the error stays on screen and the file is not
   * fetched again on every journal re-render; choosing another file, or reopening the page, retries.
   * @type {{ src: string, kind: import("../core/page-rules.js").LoadErrorKind } | null}
   */
  #failure = null;

  /** Increases on every load request, so a slow load for an old `src` is discarded. */
  #loadToken = 0;

  /**
   * This page's slot in the active viewers pool; null (or released) while the page has no file, its
   * file failed, or the sheet is closed.
   * @type {import("../core/active-viewers.js").ActiveViewerHandle | null}
   */
  #slot = null;

  /** Reports when the viewer area enters or leaves the visible area of the journal. */
  #visibility = /** @type {IntersectionObserver | null} */ (null);

  /** Browser window `#visibility` was created by (detached journals live in another one). */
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

  /**
   * Edit view: model file sizes asked with HEAD, per `src`, so re-renders of the edit sheet (one per
   * field change) do not fetch again.
   * @type {Map<string, Promise<number | null>>}
   */
  #sizes = new Map();

  /** Local camera to put back once the model being loaded is shown (viewer turned on again). */
  #restoreCamera = /** @type {import("../core/framing.js").CameraState | null} */ (null);

  /**
   * `fields.system` is a TypeDataField without sub-fields, so the template gets the sub-type schema
   * directly. Its root is named "system", so inputs are named `system.src`.
   * @param {Record<string, any>} context
   * @param {...any} args
   */
  async _prepareContentContext(context, ...args) {
    await super._prepareContentContext(context, ...args);
    context.systemFields = this.document.system.schema.fields;
    if (this.isView && this.document.system.src) {
      context.viewerTools = {
        // GM, Assistant and page owner; false in a locked compendium (DocumentSheetV2#isEditable).
        canEdit: this.isEditable,
        hasInitialView: !!this.document.system.initialView,
      };
    }
    if (!this.isView) {
      // The .mtl field only matters for OBJ; its saved value stays when it is hidden (decision 03-2).
      context.showMtl = usesMaterialFile(this.document._source.system?.src);
      await this.#prepareSizeWarning(context);
      this.#prepareModeContext(context);
    }
  }

  /**
   * Edit view: "Arquivo grande" warning below the file field when the chosen file is above
   * LARGE_MODEL_BYTES. The size comes from a HEAD request (cached per `src`, short timeout); if it
   * fails there is simply no warning.
   * @param {Record<string, any>} context
   */
  async #prepareSizeWarning(context) {
    const src = String(this.document._source.system?.src ?? "").trim();
    if (!src) return;
    let size = this.#sizes.get(src);
    if (!size) {
      size = fetchModelSize(src);
      this.#sizes.set(src, size);
    }
    const bytes = await size;
    if (!isLargeModel(bytes)) return;
    context.largeFileWarning = game.i18n.format("JOURNAL3D.Page.Src.Large", {
      size: formatMegabytes(/** @type {number} */ (bytes), game.i18n.lang),
    });
  }

  /**
   * The edit view's "Display mode" select (every registered mode) and one field per option the
   * selected mode declares. Generic: nothing here asks which mode it is (golden rule 3).
   * @param {Record<string, any>} context
   */
  #prepareModeContext(context) {
    const modes = ModelPageSheet.catalogs?.modes;
    if (!modes) return;
    const source = this.document._source.system ?? {};
    // A saved id that is no longer registered is read as orbit, so the select shows orbit too.
    const current = modes.get(source.mode) ?? modes.get("orbit");
    const options = resolveModeOptions(current?.options, source.modeOptions);
    const idPrefix = `${context.rootId}-modeOptions`;
    context.modeSelect = {
      id: `${context.rootId}-mode`,
      choices: modes.list().map((mode) => ({
        value: mode.id,
        label: mode.label ? game.i18n.localize(mode.label) : mode.id,
        selected: mode.id === current?.id,
      })),
    };
    context.modeFields = (current?.options ?? []).map((descriptor) => {
      const value = options[descriptor.key];
      return {
        name: `system.modeOptions.${descriptor.key}`,
        id: `${idPrefix}-${descriptor.key}`,
        label: game.i18n.localize(descriptor.label),
        hint: descriptor.hint ? game.i18n.localize(descriptor.hint) : "",
        isNumber: descriptor.type === "number",
        isBoolean: descriptor.type === "boolean",
        isChoice: descriptor.type === "choice",
        value,
        min: descriptor.min,
        max: descriptor.max,
        step: descriptor.step,
        choices: (descriptor.choices ?? []).map((choice) => ({
          value: choice.value,
          label: game.i18n.localize(choice.label),
          selected: choice.value === value,
        })),
      };
    });
  }

  /**
   * Rejects a model file the page cannot show (or a material file that is not a .mtl) with a short translated message (the data model would
   * reject it too, but its error lists the whole field path) and puts the field back to the saved file.
   *
   * Saves the mode options already resolved against the submitted mode, replacing the whole
   * `modeOptions` object: an ObjectField update merges keys, so switching modes would otherwise keep
   * the previous mode's options. Unknown mode ids are resolved as orbit, like the read view.
   * @param {SubmitEvent} event
   * @param {HTMLFormElement} form
   * @param {any} formData
   * @param {object} [updateData]
   */
  _prepareSubmitData(event, form, formData, updateData) {
    const key =
      validateModelSrc(formData.object?.["system.src"]) ?? validateMtlPath(formData.object?.["system.mtl"]);
    if (key) {
      this.render();
      throw new Error(game.i18n.localize(key));
    }
    const submitData = super._prepareSubmitData(event, form, formData, updateData);
    const system = submitData.system;
    const modes = ModelPageSheet.catalogs?.modes;
    if (modes && system && typeof system.mode === "string") {
      const mode = modes.get(system.mode) ?? modes.get("orbit");
      const resolved = resolveModeOptions(mode?.options, system.modeOptions);
      system.modeOptions = foundry.data.operators.ForcedReplacement.create(resolved);
    }
    return submitData;
  }

  /** @param {...any} args */
  async _onRender(...args) {
    await super._onRender(...args);
    if (!this.isView) return;
    const stage = this.element.querySelector(STAGE_SELECTOR);
    if (!stage) return;
    const src = this.document.system?.src ?? "";
    if (this.#failure && this.#failure.src !== src) this.#failure = null;
    // No file, or a file that failed: no WebGL context and no slot at all, just the message.
    if (!src || this.#failure) {
      this.#releaseSlot();
      this.#renderStatus();
      return;
    }
    const slot = this.#ensureSlot();
    // A new file gets a fresh viewer, so the previous model never stays on screen under the new one.
    if (this.#viewer && src !== this.#loadedSrc && src !== this.#loadingSrc) this.#disposeViewer();
    // The journal re-renders every shown page on any update. Keep the same viewer and only move its
    // canvas into the new DOM; the viewer sizes itself with a ResizeObserver once the element is in the
    // document, so nothing is measured here.
    // A new initial view (saved by someone else, or by this user) only changes the next reset: the
    // local camera of whoever is looking never jumps.
    if (this.#viewer) {
      this.#viewer.mount(/** @type {HTMLElement} */ (stage));
      this.#viewer.setInitialView(this.document.system.initialView ?? null);
    } else if (slot.state === "active") this.#startViewer(/** @type {HTMLElement} */ (stage), null);
    // Not active yet: the viewer is created when the pool gives this page a slot (see #onActivate).
    const area = this.element.querySelector(VIEWER_SELECTOR);
    // The model may have failed synchronously (no loader), which already released the slot.
    if (area && this.#slot) this.#observeVisibility(area);
    ModelPageSheet.#shown.add(this);
    this.#renderStatus();
  }

  /**
   * Registers this page in the active viewers pool, again if the pool released it because its element
   * left the document (the journal rebuilds page elements on every render).
   * @returns {import("../core/active-viewers.js").ActiveViewerHandle}
   */
  #ensureSlot() {
    if (this.#slot && this.#slot.state !== "released") return this.#slot;
    this.#slot = activeViewers.register(this.document.uuid, {
      onActivate: (snapshot) => this.#onActivate(snapshot),
      onDeactivate: () => this.#onDeactivate(),
      onBlock: () => this.#renderStatus(),
      isConnected: () => {
        if (this.element?.isConnected) return true;
        // During a journal re-render the page element is detached until the journal re-appends it
        // (JournalEntrySheet#_renderPageViews awaits each page render before appending). The page is
        // gone only when the journal no longer shows it: closing the journal clears its parts, and
        // deleted or hidden pages lose their part and article.
        const article = this.document.parent?.sheet?.parts?.[this.document.id];
        return !!article?.isConnected;
      },
    });
    return this.#slot;
  }

  /**
   * The pool gave this page a slot: create the viewer and load the model, on the local camera the
   * user left it on when it was turned off (same file only).
   * @param {CameraSnapshot | null} snapshot
   */
  #onActivate(snapshot) {
    const stage = this.element?.querySelector(STAGE_SELECTOR);
    const src = this.document.system?.src ?? "";
    if (!stage || !src || this.#failure) return;
    this.#disposeViewer();
    this.#startViewer(/** @type {HTMLElement} */ (stage), snapshot?.src === src ? snapshot.camera : null);
    this.#renderStatus();
  }

  /**
   * The pool needs the slot (or the page closed): free the WebGL context and hand back the local
   * camera, kept in the pool's memory only. The stage keeps its neutral background.
   * @returns {CameraSnapshot | null}
   */
  #onDeactivate() {
    const snapshot = this.#cameraSnapshot();
    this.#disposeViewer();
    this.#renderStatus();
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
   * Watches the viewer area so the page asks for a slot only while it is visible. Separate from the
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
    // An observer only sees elements of its own browser window: a detached journal (`detachWindow`)
    // needs one created by the window the page now lives in.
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
   * The page element may have moved to another browser window without a render (the journal was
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
    if (!this.document.system?.src || this.#failure) return;
    const slot = this.#ensureSlot();
    const before = slot.state;
    if (entry.isIntersecting) slot.show();
    else slot.hide();
    // Leaving the screen while waiting drops the "too many" message; announce only real changes.
    if (slot.state !== before) this.#renderStatus();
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
   * Shows the page state (no file, loading, load error) on top of the stage and hides the toolbar
   * buttons that need a loaded model. Called on render and when a load finishes, without re-rendering.
   */
  #renderStatus() {
    const container = this.element?.querySelector(VIEWER_SELECTOR);
    if (!container) return;
    const src = this.document.system?.src ?? "";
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

    const body = document.createElement("div");
    body.classList.add(STATUS_BODY_CLASS);
    const icon = document.createElement("i");
    icon.inert = true;
    /** @type {string[]} */
    const lines = [];
    /** @type {{ action: string, label: string } | null} */
    let button = null;
    if (state === "empty") {
      icon.className = "fa-solid fa-cube";
      lines.push(game.i18n.localize("JOURNAL3D.Viewer.Empty"));
      if (this.isEditable) lines.push(game.i18n.localize("JOURNAL3D.Viewer.EmptyHint"));
    } else if (state === "loading") {
      icon.className = "fa-solid fa-spinner fa-spin";
      // The live region announces only "Carregando…" (hidden visually); the visible text with the
      // changing percent is aria-hidden, so screen readers are not flooded with every percent.
      const announced = document.createElement("span");
      announced.classList.add(SR_ONLY_CLASS);
      announced.textContent = game.i18n.localize("JOURNAL3D.Viewer.Loading");
      const progress = document.createElement("p");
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
      const p = document.createElement("p");
      p.textContent = text;
      body.append(p);
    }
    if (button) {
      const el = document.createElement("button");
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
   * Creates the viewer and loads the page's model. Only while this page holds an active slot.
   * @param {HTMLElement} stage
   * @param {import("../core/framing.js").CameraState | null} camera Local camera to restore once loaded.
   */
  #startViewer(stage, camera) {
    const system = this.document.system;
    const presets = ModelPageSheet.catalogs?.lighting;
    // Unknown ids (preset from a module that is no longer active) fall back to the default.
    const lighting = presets?.get(system.lighting) ?? presets?.get("studio");
    const viewer = new ModelViewer(stage, {
      initialView: system.initialView ?? null,
      background: system.background || undefined,
      lighting,
      onContextLost: () => {
        if (viewer !== this.#viewer) return;
        this.#contextLost = true;
        this.#renderStatus();
      },
    });
    this.#viewer = viewer;
    this.#contextLost = false;
    this.#restoreCamera = camera;
    const modes = ModelPageSheet.catalogs?.modes;
    const mode = modes?.get(system.mode) ?? modes?.get("orbit");
    if (mode) viewer.setMode(mode, resolveModeOptions(mode.options, system.modeOptions));
    if (system.src) this.#loadModel(system.src);
  }

  /** @param {string} src */
  async #loadModel(src) {
    const viewer = this.#viewer;
    if (!viewer) return;
    const token = ++this.#loadToken;
    this.#loadingSrc = src;
    this.#warnings = [];
    this.#progress = null;
    const loader = ModelPageSheet.catalogs?.loaders.findForPath(src);
    if (!loader) {
      this.#onLoadFailed(src, new Error(`No loader for "${src}"`));
      return;
    }
    try {
      const { object, warnings } = await loader.load(src, {
        mtl: this.document.system.mtl || undefined,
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
      this.#renderStatus();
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
    const view = this.element?.ownerDocument?.defaultView ?? globalThis;
    view.requestAnimationFrame(() => {
      this.#progressQueued = false;
      if (token !== this.#loadToken) return;
      const line = this.element?.querySelector(`${VIEWER_SELECTOR} .${PROGRESS_CLASS}`);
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
    this.#renderStatus();
  }

  /**
   * Puts this user's local camera back on the initial view (or automatic framing). Everyone can.
   * @this {ModelPageSheet}
   */
  static #onResetView() {
    this.#viewer?.resetCamera();
  }

  /**
   * Saves this user's current local camera as the page's initial view. Does not move the camera.
   * The only place the module writes camera data to a document (golden rule 1).
   * @this {ModelPageSheet}
   */
  static async #onSaveInitialView() {
    const viewer = this.#viewer;
    // Until the model is loaded the camera is the default one, not a view of this model.
    if (!viewer || !this.isEditable || !this.#loadedSrc) return;
    if (this.#loadedSrc !== this.document.system.src) return;
    await this.document.update({ "system.initialView": viewer.getLocalCamera() });
    ui.notifications.info(game.i18n.localize("JOURNAL3D.Viewer.InitialViewSaved"));
  }

  /**
   * Removes the initial view, so the page goes back to automatic framing, and moves this user's
   * local camera there to show the result.
   * @this {ModelPageSheet}
   */
  static async #onClearInitialView() {
    if (!this.#viewer || !this.isEditable) return;
    await this.document.update({ "system.initialView": null });
    const viewer = this.#viewer;
    if (viewer && !viewer.disposed) {
      viewer.setInitialView(null);
      viewer.resetCamera();
    }
    ui.notifications.info(game.i18n.localize("JOURNAL3D.Viewer.InitialViewCleared"));
  }

  /**
   * "Carregar aqui": take a slot even if every active viewer is visible; the pool turns off the
   * oldest one.
   * @this {ModelPageSheet}
   */
  static #onLoadHere() {
    if (!this.isView || !this.document.system?.src || this.#failure) return;
    this.#ensureSlot().loadHere();
    this.#renderStatus();
    this.#focusViewer();
  }

  /**
   * "Recarregar" after the browser dropped the WebGL context: a new viewer in the same slot, on the
   * same local camera.
   * @this {ModelPageSheet}
   */
  static #onReload() {
    const stage = this.element?.querySelector(STAGE_SELECTOR);
    if (!stage || this.#slot?.state !== "active") return;
    const snapshot = this.#cameraSnapshot();
    const src = this.document.system?.src ?? "";
    this.#disposeViewer();
    if (src && !this.#failure) {
      this.#startViewer(/** @type {HTMLElement} */ (stage), snapshot?.src === src ? snapshot.camera : null);
    }
    this.#renderStatus();
    this.#focusViewer();
  }

  /**
   * The status button the user just clicked ("Carregar aqui", "Recarregar") is removed when the
   * status changes; keep keyboard focus on the viewer instead of losing it to the document body.
   * Only called from those button actions, never on render.
   */
  #focusViewer() {
    const container = /** @type {HTMLElement | null} */ (this.element?.querySelector(VIEWER_SELECTOR));
    container?.focus({ preventScroll: true });
  }

  #disposeViewer() {
    this.#loadToken++;
    this.#viewer?.dispose();
    this.#viewer = null;
    this.#loadedSrc = "";
    this.#loadingSrc = "";
    this.#contextLost = false;
    this.#restoreCamera = null;
    this.#warnings = [];
    this.#progress = null;
  }

  /** The journal hid this page (other page in single-page mode) without closing the sheet. */
  _onCloseView() {
    ModelPageSheet.#shown.delete(this);
    this.#releaseSlot();
    this.#failure = null;
    super._onCloseView();
  }

  /** @param {...any} args */
  _onClose(...args) {
    ModelPageSheet.#shown.delete(this);
    this.#releaseSlot();
    this.#failure = null;
    // Reopening the edit sheet asks the size again (the file may have been replaced under the same name).
    this.#sizes.clear();
    super._onClose(...args);
  }
}
