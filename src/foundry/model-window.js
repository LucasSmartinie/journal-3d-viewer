import { modelWindowId, modelWindowTitle, windowPoolKey } from "../core/model-window.js";
import { buildShowPayload } from "../core/show-model.js";
import { MODULE_ID } from "./constants.js";
import { MODEL_PAGE_TYPE } from "./model-page-data.js";
import { showToPlayers } from "./show-model.js";
import { VIEWER_PARTIAL, ViewerHost } from "./viewer-host.js";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

/**
 * Copy of a page's viewer data, for a window that shows a model without a live page: what a GM sent with
 * "Mostrar aos jogadores" (validated by `parseShowPayload`; never any camera state).
 * @typedef {import("../core/show-model.js").ShowPayload} ModelSnapshot
 */

/**
 * Model window: a resizable window with only the viewer of a 3D model page, for this user (its own
 * local camera and its own slot in the active viewers pool, key `window:<uuid>`). One window per page.
 *
 * Opened from a page ("Abrir em janela"), it follows the page while open: Foundry re-renders it on
 * every page update (it registers in `page.apps`, like a document sheet) and closes it when the page
 * is deleted. The same viewer and local camera survive re-renders while `src` stays the same.
 *
 * Opened from a snapshot (a GM used "Mostrar aos jogadores"), it shows that copy of the page data: the
 * receiver may not even be allowed to see the page. Its title is the page name only when this user can
 * see the page at LIMITED. No save/clear initial view there. Showing the same page again replaces the
 * snapshot and keeps the local camera when the file is the same.
 *
 * Golden rule 1: the only document writes are "save current view as initial" and its "clear"
 * counterpart, on the page it was opened from, for users who can edit that page.
 */
export class ModelWindow extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS = {
    classes: [`${MODULE_ID}-window`],
    window: { icon: "fa-solid fa-cube", resizable: true },
    position: { width: 720, height: 480 },
    actions: {
      journal3dResetView: ModelWindow.#onResetView,
      journal3dSaveInitialView: ModelWindow.#onSaveInitialView,
      journal3dClearInitialView: ModelWindow.#onClearInitialView,
      journal3dLoadHere: ModelWindow.#onLoadHere,
      journal3dReload: ModelWindow.#onReload,
      journal3dShowPlayers: ModelWindow.#onShowPlayers,
    },
  };

  static PARTS = {
    viewer: { template: `modules/${MODULE_ID}/templates/model-window.hbs`, templates: [VIEWER_PARTIAL] },
  };

  /**
   * Opens the model window of a page, or brings it to the front (and re-renders it) when it is
   * already open. Re-rendering keeps the viewer and the local camera.
   * @param {any} page A 3D model JournalEntryPage.
   * @returns {Promise<ModelWindow>}
   */
  static async open(page) {
    const existing = foundry.applications.instances.get(modelWindowId(page.uuid));
    if (existing instanceof ModelWindow) {
      // A window a GM showed to this user now follows the live page it was opened from.
      existing.#followPage(page);
      // render({ force: true }) on a rendered app re-renders it, then maximizes and brings it to front.
      return existing.render({ force: true });
    }
    return new ModelWindow({ page }).render({ force: true });
  }

  /**
   * Opens the model window of a snapshot a GM sent ("Mostrar aos jogadores"), or brings the open window
   * of that page to the front. An open snapshot window takes the new snapshot (same file: the viewer
   * and the local camera stay). A window opened from the live page keeps following the page: it
   * already shows the page's latest data, which is what the GM sent.
   * @param {ModelSnapshot} snapshot Already validated by `parseShowPayload`.
   * @returns {Promise<ModelWindow>}
   */
  static async show(snapshot) {
    const existing = foundry.applications.instances.get(modelWindowId(snapshot.uuid));
    if (existing instanceof ModelWindow) {
      if (!existing.#page) existing.#snapshot = snapshot;
      return existing.render({ force: true });
    }
    return new ModelWindow({ snapshot }).render({ force: true });
  }

  /** Live page this window shows (null when opened from a snapshot). */
  #page = /** @type {any} */ (null);

  /** @type {ModelSnapshot | null} */
  #snapshot = null;

  #host = new ViewerHost({
    key: () => windowPoolKey(this.#uuid),
    data: () => this.#data(),
    root: () => this.element,
    canEdit: () => this.#canEdit(),
    // The window was just opened by this user: take a slot like "Carregar aqui".
    loadOnRegister: true,
  });

  /**
   * @param {object} [options] ApplicationV2 options plus exactly one source of data.
   * @param {any} [options.page] Live 3D model page (opened with "Abrir em janela").
   * @param {ModelSnapshot} [options.snapshot] Copy of the page data sent by a GM ("Mostrar aos jogadores").
   */
  constructor({ page = null, snapshot = null, ...options } = {}) {
    const uuid = page?.uuid ?? snapshot?.uuid;
    if (!uuid) throw new Error(`${MODULE_ID} | ModelWindow needs a page or a snapshot with a uuid`);
    super({ ...options, id: modelWindowId(uuid) });
    this.#page = page;
    this.#snapshot = page ? null : snapshot;
  }

  /** @returns {string} */
  get #uuid() {
    return this.#page?.uuid ?? this.#snapshot?.uuid ?? "";
  }

  /** @returns {import("./viewer-host.js").ViewerData | null} */
  #data() {
    return this.#page ? this.#page.system : this.#snapshot;
  }

  /**
   * A snapshot window becomes a window of the live page (the user opened it from the page): it follows
   * page updates and offers save/clear initial view to who can edit. Same `src`: same viewer and camera.
   * @param {any} page
   */
  #followPage(page) {
    if (this.#page) return;
    this.#page = page;
    this.#snapshot = null;
    if (this.rendered) page.apps[this.id] = this;
  }

  /**
   * Page this window's uuid points to, when this client has it (null for a compendium page that is not
   * loaded, or a page this client does not know).
   * @returns {any}
   */
  #knownPage() {
    if (this.#page) return this.#page;
    const doc = foundry.utils.fromUuidSync(this.#uuid, { strict: false });
    return typeof doc?.testUserPermission === "function" ? doc : null;
  }

  /**
   * Save/clear initial view only for a window opened from the page, and only when this user could edit
   * the page in its sheet (owner, not in a locked compendium; same test as DocumentSheetV2#isEditable).
   * @returns {boolean}
   */
  #canEdit() {
    const page = this.#page;
    if (!page) return false;
    if (page.pack && game.packs.get(page.pack)?.locked) return false;
    return page.testUserPermission(game.user, "OWNER");
  }

  /** Page name, or the "3D Model" type label when this user cannot see the page at LIMITED. */
  get title() {
    const page = this.#knownPage();
    return modelWindowTitle({
      name: this.#page?.name ?? this.#snapshot?.name,
      canSeeName: page ? page.testUserPermission(game.user, "LIMITED") : false,
      fallback: game.i18n.localize(`TYPES.JournalEntryPage.${MODEL_PAGE_TYPE}`),
    });
  }

  /**
   * The frame sets its title only on the first render: pass the current one on every render, so a
   * renamed page (or a permission change) shows up.
   * @param {any} options
   */
  _configureRenderOptions(options) {
    super._configureRenderOptions(options);
    if (!options.isFirstRender && this.hasFrame) {
      options.window ??= {};
      options.window.title ??= this.title;
    }
  }

  /**
   * @param {any} options
   * @returns {Promise<Record<string, any>>}
   */
  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const data = this.#data();
    context.viewerTools = data?.src
      ? {
          canEdit: this.#canEdit(),
          hasInitialView: !!data.initialView,
          canOpenWindow: false,
          // GM and Assistant only; the receiver refuses anyone else anyway.
          canShowPlayers: game.user.isGM,
        }
      : null;
    return context;
  }

  /**
   * Registers in the page's apps, so Foundry re-renders this window on page updates and closes it when
   * the page (or its journal) is deleted, as it does for document sheets.
   * @param {...any} args
   */
  async _onFirstRender(...args) {
    await super._onFirstRender(...args);
    if (this.#page) this.#page.apps[this.id] = this;
  }

  /** @param {...any} args */
  async _onRender(...args) {
    await super._onRender(...args);
    this.#host.render();
  }

  /**
   * Detaching moves this window's element into another browser window without re-rendering: let the
   * viewer and the visibility observer follow.
   * @param {Document} from
   * @param {Document} to
   */
  _onDetach(from, to) {
    super._onDetach(from, to);
    this.#host.syncDetachedWindow();
  }

  /**
   * @param {Document} from
   * @param {Document} to
   */
  _onAttach(from, to) {
    super._onAttach(from, to);
    this.#host.syncDetachedWindow();
  }

  /**
   * Frees the slot and disposes the viewer (golden rule 4).
   * @param {any} options
   */
  _onClose(options) {
    this.#host.release();
    if (this.#page) delete this.#page.apps[this.id];
    super._onClose(options);
  }

  /** @this {ModelWindow} */
  static #onResetView() {
    this.#host.resetView();
  }

  /**
   * Saves this user's current local camera as the page's initial view (window opened from the page,
   * user can edit it). Does not move the camera.
   * @this {ModelWindow}
   */
  static async #onSaveInitialView() {
    const page = this.#page;
    if (!page || !this.#canEdit()) return;
    const camera = this.#host.savableCamera();
    if (!camera) return;
    await page.update({ "system.initialView": camera });
    ui.notifications.info(game.i18n.localize("JOURNAL3D.Viewer.InitialViewSaved"));
  }

  /**
   * Removes the page's initial view and moves this user's local camera to the automatic framing.
   * @this {ModelWindow}
   */
  static async #onClearInitialView() {
    const page = this.#page;
    if (!page || !this.#host.hasViewer || !this.#canEdit()) return;
    await page.update({ "system.initialView": null });
    this.#host.initialViewCleared();
    ui.notifications.info(game.i18n.localize("JOURNAL3D.Viewer.InitialViewCleared"));
  }

  /** @this {ModelWindow} */
  static #onLoadHere() {
    this.#host.loadHere();
  }

  /** @this {ModelWindow} */
  static #onReload() {
    this.#host.reload();
  }

  /**
   * "Mostrar aos jogadores" (GM only): sends the page's data, or the snapshot this window shows. Never
   * this user's camera.
   * @this {ModelWindow}
   */
  static #onShowPlayers() {
    if (!game.user.isGM) return;
    const payload = this.#page ? buildShowPayload(this.#page) : this.#snapshot;
    if (payload?.src) showToPlayers(payload);
  }
}
