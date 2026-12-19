import { disposeObject3D } from "../core/dispose.js";
import { ModelViewer } from "../core/viewer.js";
import { MODULE_ID } from "./constants.js";

const { JournalEntryPageHandlebarsSheet } = foundry.applications.sheets.journal;

const TEMPLATES = `modules/${MODULE_ID}/templates/model-page`;
const STAGE_SELECTOR = `.${MODULE_ID}-page-stage`;

/**
 * Sheet of a 3D model page.
 *
 * Foundry builds two instances per page: the journal's view instance (`mode: "view"`, embedded in the
 * journal, holds the viewer) and `page.sheet` for editing (core header + file field, no 3D preview).
 *
 * The class name is part of the sheet registration id (`journal-3d-viewer.ModelPageSheet`), so it must
 * never change; the Vite build keeps class names for that reason.
 *
 * Golden rule 1: nothing here writes camera state to the document. The viewer's camera lives only in
 * this instance's memory.
 */
export class ModelPageSheet extends JournalEntryPageHandlebarsSheet {
  /**
   * Plug-in catalogs (loaders and modes), set once by src/foundry/index.js before any sheet renders.
   * @type {ReturnType<typeof import("../catalogs.js").createCatalogs> | null}
   */
  static catalogs = null;

  static DEFAULT_OPTIONS = {
    classes: [`${MODULE_ID}-page`],
    window: { icon: "fa-solid fa-cube" },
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

  /** `src` currently loaded (or loading) in the viewer. */
  #loadedSrc = "";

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
  }

  /** @param {...any} args */
  async _onRender(...args) {
    await super._onRender(...args);
    if (!this.isView) return;
    const stage = this.element.querySelector(STAGE_SELECTOR);
    if (!stage) return;
    const src = this.document.system?.src ?? "";
    if (!src) {
      this.#disposeViewer();
      return;
    }
    // The journal re-renders every shown page on any update. Keep the same viewer and only move its
    // canvas into the new DOM; the viewer sizes itself with a ResizeObserver once the element is in the
    // document, so nothing is measured here.
    if (this.#viewer) this.#viewer.mount(/** @type {HTMLElement} */ (stage));
    else this.#createViewer(/** @type {HTMLElement} */ (stage));
    if (src !== this.#loadedSrc) this.#loadModel(src);
  }

  /** @param {HTMLElement} stage */
  #createViewer(stage) {
    const system = this.document.system;
    this.#viewer = new ModelViewer(stage, {
      initialCamera: system.initialView ?? undefined,
      background: system.background || undefined,
    });
    const modes = ModelPageSheet.catalogs?.modes;
    const mode = modes?.get(system.mode) ?? modes?.get("orbit");
    if (mode) this.#viewer.setMode(mode, { ...system.modeOptions });
  }

  /** @param {string} src */
  async #loadModel(src) {
    const viewer = this.#viewer;
    if (!viewer) return;
    this.#loadedSrc = src;
    const token = ++this.#loadToken;
    const loader = ModelPageSheet.catalogs?.loaders.findForPath(src);
    if (!loader) {
      console.error(`${MODULE_ID} | No loader for "${src}"`);
      return;
    }
    try {
      const { object } = await loader.load(src, { mtl: this.document.system.mtl || undefined });
      if (token !== this.#loadToken || viewer !== this.#viewer || viewer.disposed) {
        // Stale: src changed or the viewer closed while loading. Free the unused model.
        disposeObject3D(object);
        return;
      }
      viewer.setModel(object, { autoFrame: !this.document.system.initialView });
    } catch (error) {
      if (token !== this.#loadToken) return;
      console.error(`${MODULE_ID} | Could not load "${src}"`, error);
    }
  }

  #disposeViewer() {
    this.#loadToken++;
    this.#viewer?.dispose();
    this.#viewer = null;
    this.#loadedSrc = "";
  }

  /** The journal hid this page (other page in single-page mode) without closing the sheet. */
  _onCloseView() {
    this.#disposeViewer();
    super._onCloseView();
  }

  /** @param {...any} args */
  _onClose(...args) {
    this.#disposeViewer();
    super._onClose(...args);
  }
}
