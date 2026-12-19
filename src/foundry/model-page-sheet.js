import { disposeObject3D } from "../core/dispose.js";
import {
  classifyLoadError,
  loadErrorMessageKey,
  pageViewState,
  validateModelSrc,
} from "../core/page-rules.js";
import { ModelViewer } from "../core/viewer.js";
import { MODULE_ID } from "./constants.js";

const { JournalEntryPageHandlebarsSheet } = foundry.applications.sheets.journal;

const TEMPLATES = `modules/${MODULE_ID}/templates/model-page`;
const STAGE_SELECTOR = `.${MODULE_ID}-page-stage`;
const VIEWER_SELECTOR = `.${MODULE_ID}-viewer`;
const STATUS_CLASS = `${MODULE_ID}-status`;
const STATUS_BODY_CLASS = `${MODULE_ID}-status-body`;

/**
 * Sheet of a 3D model page.
 *
 * Foundry builds two instances per page: the journal's view instance (`mode: "view"`, embedded in the
 * journal, holds the viewer) and `page.sheet` for editing (core header + file field, no 3D preview).
 *
 * The class name is part of the sheet registration id (`journal-3d-viewer.ModelPageSheet`), so it must
 * never change; the Vite build keeps class names for that reason.
 *
 * Golden rule 1: the viewer's camera lives only in this instance's memory. The one document write is
 * the explicit "save current view as initial" button (and its "clear" counterpart), which stores
 * `system.initialView` for users who can edit the page.
 */
export class ModelPageSheet extends JournalEntryPageHandlebarsSheet {
  /**
   * Plug-in catalogs (loaders, modes, lighting), set once by src/foundry/index.js before any sheet renders.
   * @type {ReturnType<typeof import("../catalogs.js").createCatalogs> | null}
   */
  static catalogs = null;

  static DEFAULT_OPTIONS = {
    classes: [`${MODULE_ID}-page`],
    window: { icon: "fa-solid fa-cube" },
    // Prefixed: the journal around the view instance also handles [data-action] clicks.
    actions: {
      journal3dResetView: ModelPageSheet.#onResetView,
      journal3dSaveInitialView: ModelPageSheet.#onSaveInitialView,
      journal3dClearInitialView: ModelPageSheet.#onClearInitialView,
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
  }

  /**
   * Rejects a model file the page cannot show with a short translated message (the data model would
   * reject it too, but its error lists the whole field path) and puts the field back to the saved file.
   * @param {SubmitEvent} event
   * @param {HTMLFormElement} form
   * @param {any} formData
   * @param {object} [updateData]
   */
  _prepareSubmitData(event, form, formData, updateData) {
    const key = validateModelSrc(formData.object?.["system.src"]);
    if (key) {
      this.render();
      throw new Error(game.i18n.localize(key));
    }
    return super._prepareSubmitData(event, form, formData, updateData);
  }

  /** @param {...any} args */
  async _onRender(...args) {
    await super._onRender(...args);
    if (!this.isView) return;
    const stage = this.element.querySelector(STAGE_SELECTOR);
    if (!stage) return;
    const src = this.document.system?.src ?? "";
    if (this.#failure && this.#failure.src !== src) this.#failure = null;
    // No file, or a file that failed: no WebGL context at all, just the message.
    if (!src || this.#failure) {
      this.#disposeViewer();
      this.#renderStatus();
      return;
    }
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
    } else this.#createViewer(/** @type {HTMLElement} */ (stage));
    if (src !== this.#loadedSrc && src !== this.#loadingSrc) this.#loadModel(src);
    this.#renderStatus();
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
    });
    /** @type {HTMLElement} */ (container).dataset.state = state;
    const save = container.querySelector('[data-action="journal3dSaveInitialView"]');
    if (save) /** @type {HTMLButtonElement} */ (save).disabled = state !== "ready";

    // The live region lives in the template; only its content and data-state change, so screen
    // readers announce the new message (a region added together with its text is often skipped).
    const status = /** @type {HTMLElement | null} */ (container.querySelector(`.${STATUS_CLASS}`));
    if (!status) return;
    status.dataset.state = state;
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
    if (state === "empty") {
      icon.className = "fa-solid fa-cube";
      lines.push(game.i18n.localize("JOURNAL3D.Viewer.Empty"));
      if (this.isEditable) lines.push(game.i18n.localize("JOURNAL3D.Viewer.EmptyHint"));
    } else if (state === "loading") {
      icon.className = "fa-solid fa-spinner fa-spin";
      lines.push(game.i18n.localize("JOURNAL3D.Viewer.Loading"));
    } else {
      icon.className = "fa-solid fa-triangle-exclamation";
      // The error interrupts: it goes in an alert inside the polite status region.
      body.setAttribute("role", "alert");
      lines.push(game.i18n.localize(loadErrorMessageKey(this.#failure?.kind ?? "invalid")));
    }
    body.append(icon);
    for (const text of lines) {
      const p = document.createElement("p");
      p.textContent = text;
      body.append(p);
    }
    status.replaceChildren(body);
  }

  /** @param {HTMLElement} stage */
  #createViewer(stage) {
    const system = this.document.system;
    const presets = ModelPageSheet.catalogs?.lighting;
    // Unknown ids (preset from a module that is no longer active) fall back to the default.
    const lighting = presets?.get(system.lighting) ?? presets?.get("studio");
    this.#viewer = new ModelViewer(stage, {
      initialView: system.initialView ?? null,
      background: system.background || undefined,
      lighting,
    });
    const modes = ModelPageSheet.catalogs?.modes;
    const mode = modes?.get(system.mode) ?? modes?.get("orbit");
    if (mode) this.#viewer.setMode(mode, { ...system.modeOptions });
  }

  /** @param {string} src */
  async #loadModel(src) {
    const viewer = this.#viewer;
    if (!viewer) return;
    const token = ++this.#loadToken;
    this.#loadingSrc = src;
    const loader = ModelPageSheet.catalogs?.loaders.findForPath(src);
    if (!loader) {
      this.#onLoadFailed(src, new Error(`No loader for "${src}"`));
      return;
    }
    try {
      const { object } = await loader.load(src, { mtl: this.document.system.mtl || undefined });
      if (token !== this.#loadToken || viewer !== this.#viewer || viewer.disposed) {
        // Stale: src changed or the viewer closed while loading. Free the unused model.
        disposeObject3D(object);
        return;
      }
      viewer.setModel(object);
      this.#loadingSrc = "";
      this.#loadedSrc = src;
      this.#renderStatus();
    } catch (error) {
      if (token !== this.#loadToken) return;
      this.#onLoadFailed(src, error);
    }
  }

  /**
   * Logs the original error for whoever needs to diagnose it, frees the viewer (and any previous
   * model) and shows the translated message in its place.
   * @param {string} src
   * @param {unknown} error
   */
  #onLoadFailed(src, error) {
    console.error(`${MODULE_ID} | Could not load "${src}"`, error);
    this.#disposeViewer();
    this.#failure = { src, kind: classifyLoadError(error) };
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

  #disposeViewer() {
    this.#loadToken++;
    this.#viewer?.dispose();
    this.#viewer = null;
    this.#loadedSrc = "";
    this.#loadingSrc = "";
  }

  /** The journal hid this page (other page in single-page mode) without closing the sheet. */
  _onCloseView() {
    this.#disposeViewer();
    this.#failure = null;
    super._onCloseView();
  }

  /** @param {...any} args */
  _onClose(...args) {
    this.#disposeViewer();
    this.#failure = null;
    super._onClose(...args);
  }
}
