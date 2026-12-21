import { resolveModeOptions } from "../core/mode-options.js";
import {
  backgroundFieldStale,
  DEFAULT_SOLID_BACKGROUND,
  formatMegabytes,
  isLargeModel,
  resolveBackgroundSubmit,
  usesMaterialFile,
  validateModelSrc,
  validateMtlPath,
} from "../core/page-rules.js";
import { buildShowPayload } from "../core/show-model.js";
import { MODULE_ID } from "./constants.js";
import { ModelWindow } from "./model-window.js";
import { showToPlayers } from "./show-model.js";
import { VIEWER_PARTIAL, ViewerHost } from "./viewer-host.js";

const { JournalEntryPageHandlebarsSheet } = foundry.applications.sheets.journal;

const TEMPLATES = `modules/${MODULE_ID}/templates/model-page`;

/** Name of the edit view's "transparent background" box: not a page field, read and dropped on submit. */
const TRANSPARENT_FIELD = "journal3dTransparentBackground";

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
 * Sheet of a 3D model page.
 *
 * Foundry builds two instances per page: the journal's view instance (`mode: "view"`, embedded in the
 * journal, holds the viewer) and `page.sheet` for editing (core header + file field, no 3D preview).
 *
 * The class name is part of the sheet registration id (`journal-3d-viewer.ModelPageSheet`), so it must
 * never change; the Vite build keeps class names for that reason.
 *
 * Only the view instance has a viewer (run by a ViewerHost), and only while it holds a slot in the
 * client's active viewers pool: it turns on when the viewer area becomes visible and off (neutral
 * background) when the pool needs the slot for another page; turning on again restores the local
 * camera from the pool.
 *
 * Golden rule 1: the viewer's camera lives only in this browser's memory. The one document write is
 * the explicit "save current view as initial" button (and its "clear" counterpart), which stores
 * `system.initialView` for users who can edit the page.
 */
export class ModelPageSheet extends JournalEntryPageHandlebarsSheet {
  /**
   * Plug-in catalogs (loaders, modes, lighting), set once by src/foundry/index.js before any sheet renders.
   * The edit view reads the modes from here; the viewer reads `ViewerHost.catalogs`.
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
      journal3dOpenWindow: ModelPageSheet.#onOpenWindow,
      journal3dLoadHere: ModelPageSheet.#onLoadHere,
      journal3dReload: ModelPageSheet.#onReload,
      journal3dShowPlayers: ModelPageSheet.#onShowPlayers,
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
    // `templates` makes HandlebarsApplicationMixin#_preRender load the shared viewer partial first.
    content: { template: `${TEMPLATES}/view.hbs`, root: true, templates: [VIEWER_PARTIAL] },
  };

  /**
   * Runs the viewer of the view instance. Its pool key is the page uuid; the page is gone only when the
   * journal no longer shows it.
   */
  #host = new ViewerHost({
    key: () => this.document.uuid,
    data: () => this.document.system,
    root: () => this.element,
    canEdit: () => this.isEditable,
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

  /**
   * Edit view: model file sizes asked with HEAD, per `src`, so re-renders of the edit sheet (one per
   * field change) do not fetch again.
   * @type {Map<string, Promise<number | null>>}
   */
  #sizes = new Map();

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
        // "Abrir em janela": everyone, it is local to this user.
        canOpenWindow: true,
        // "Mostrar aos jogadores": GM and Assistant only; the receiver refuses anyone else anyway.
        canShowPlayers: game.user.isGM,
      };
    }
    if (!this.isView) {
      // The .mtl field only matters for OBJ; its saved value stays when it is hidden (decision 03-2).
      context.showMtl = usesMaterialFile(this.document._source.system?.src);
      await this.#prepareSizeWarning(context);
      this.#prepareModeContext(context);
      this.#prepareLookContext(context);
    }
  }

  /**
   * The edit view's background fields ("transparent", the default, and the colour, disabled while the
   * background is transparent) and the lighting select.
   * @param {Record<string, any>} context
   */
  #prepareLookContext(context) {
    const source = this.document._source.system ?? {};
    const background = String(source.background ?? "");
    context.backgroundFields = {
      transparentId: `${context.rootId}-background-transparent`,
      transparentName: TRANSPARENT_FIELD,
      transparent: !background,
      colorId: `${context.rootId}-background`,
      color: background,
      placeholder: DEFAULT_SOLID_BACKGROUND,
    };
    // Lighting: every registered preset, generic like the mode select (nothing asks which preset it is).
    const presets = ModelPageSheet.catalogs?.lighting;
    if (!presets) return;
    // A saved id that is no longer registered is read as studio, so the select shows studio too.
    const current = presets.get(source.lighting) ?? presets.get("studio");
    context.lightingSelect = {
      id: `${context.rootId}-lighting`,
      choices: presets.list().map((preset) => ({
        value: preset.id,
        label: preset.label ? game.i18n.localize(preset.label) : preset.id,
        selected: preset.id === current?.id,
      })),
    };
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
   * Saves the mode options already resolved against the submitted mode. The ObjectField update merges
   * keys, so the options of another mode stay saved: switching turntable -> orbit -> turntable brings
   * back the speed and axis the GM chose. Unknown mode ids are resolved as orbit, like the read view.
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
    // The "transparent background" box is not a page field: read it, then keep it out of the update.
    const fields = formData.object ?? {};
    const hasLook = TRANSPARENT_FIELD in fields;
    const transparent = fields[TRANSPARENT_FIELD];
    const color = fields["system.background"];
    delete fields[TRANSPARENT_FIELD];
    const submitData = super._prepareSubmitData(event, form, formData, updateData);
    if (hasLook) {
      submitData.system ??= {};
      const saved = resolveBackgroundSubmit({
        transparent,
        color,
        previous: this.document._source.system?.background,
      });
      submitData.system.background = saved;
      // A rejected colour changes nothing, so put the field back to the saved colour by hand.
      if (backgroundFieldStale({ transparent, color, saved })) this.render();
    }
    const system = submitData.system;
    const modes = ModelPageSheet.catalogs?.modes;
    if (modes && system && typeof system.mode === "string") {
      const mode = modes.get(system.mode) ?? modes.get("orbit");
      // The sheet submits on change: right after the mode select changes, the form does not have the
      // new mode's fields yet, so start from the saved options or they would be reset to defaults.
      system.modeOptions = resolveModeOptions(mode?.options, {
        ...this.document._source.system?.modeOptions,
        ...system.modeOptions,
      });
    }
    return submitData;
  }

  /** @param {...any} args */
  async _onRender(...args) {
    await super._onRender(...args);
    if (!this.isView) return;
    if (this.#host.render()) ModelPageSheet.#shown.add(this);
  }

  /**
   * The page element may have moved to another browser window without a render (the journal was
   * detached or attached again, or re-rendered inside a detached window). Returns true when something
   * changed.
   */
  syncDetachedWindow() {
    return this.#host.syncDetachedWindow();
  }

  /**
   * Puts this user's local camera back on the initial view (or automatic framing). Everyone can.
   * @this {ModelPageSheet}
   */
  static #onResetView() {
    this.#host.resetView();
  }

  /**
   * Saves this user's current local camera as the page's initial view. Does not move the camera.
   * The only place the module writes camera data to a document (golden rule 1), with its counterpart
   * in the model window.
   * @this {ModelPageSheet}
   */
  static async #onSaveInitialView() {
    if (!this.isEditable) return;
    const camera = this.#host.savableCamera();
    if (!camera) return;
    await this.document.update({ "system.initialView": camera });
    ui.notifications.info(game.i18n.localize("JOURNAL3D.Viewer.InitialViewSaved"));
  }

  /**
   * Removes the initial view, so the page goes back to automatic framing, and moves this user's
   * local camera there to show the result.
   * @this {ModelPageSheet}
   */
  static async #onClearInitialView() {
    if (!this.#host.hasViewer || !this.isEditable) return;
    await this.document.update({ "system.initialView": null });
    this.#host.initialViewCleared();
    ui.notifications.info(game.i18n.localize("JOURNAL3D.Viewer.InitialViewCleared"));
  }

  /**
   * "Carregar aqui": take a slot even if every active viewer is visible; the pool turns off the
   * oldest one.
   * @this {ModelPageSheet}
   */
  static #onLoadHere() {
    if (!this.isView) return;
    this.#host.loadHere();
  }

  /**
   * "Recarregar" after the browser dropped the WebGL context: a new viewer in the same slot, on the
   * same local camera.
   * @this {ModelPageSheet}
   */
  static #onReload() {
    this.#host.reload();
  }

  /**
   * "Abrir em janela": the page's model in a resizable window of its own, for this user only (local
   * camera, its own slot). Everyone who sees the page can.
   * @this {ModelPageSheet}
   */
  static #onOpenWindow() {
    if (!this.document.system?.src) return;
    ModelWindow.open(this.document);
  }

  /**
   * "Mostrar aos jogadores" (GM only): each chosen player gets the model window with a copy of the
   * page's data. Never this user's camera, and no document is written.
   * @this {ModelPageSheet}
   */
  static #onShowPlayers() {
    if (!game.user.isGM || !this.document.system?.src) return;
    showToPlayers(buildShowPayload(this.document));
  }

  /** The journal hid this page (other page in single-page mode) without closing the sheet. */
  _onCloseView() {
    ModelPageSheet.#shown.delete(this);
    this.#host.release();
    super._onCloseView();
  }

  /** @param {...any} args */
  _onClose(...args) {
    ModelPageSheet.#shown.delete(this);
    this.#host.release();
    // Reopening the edit sheet asks the size again (the file may have been replaced under the same name).
    this.#sizes.clear();
    super._onClose(...args);
  }
}
