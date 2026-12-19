import * as THREE from "three";
import { ModelViewer } from "../core/viewer.js";
import { MODULE_ID } from "./constants.js";

const { ApplicationV2 } = foundry.applications.api;

/**
 * Throwaway prototype for gate G0: a window with a spinning cube.
 * Proves that the bundled three.js renders inside Foundry V14 and that the WebGL
 * context is released when the window closes. Delete once the journal page lands (F1).
 */
export class PrototypeCubeApp extends ApplicationV2 {
  /** @type {ModelViewer | null} */
  viewer = null;

  /**
   * @param {{ catalogs: ReturnType<typeof import("../catalogs.js").createCatalogs> }} deps
   * @param {object} [options] ApplicationV2 options.
   */
  constructor(deps, options = {}) {
    super(options);
    this.catalogs = deps.catalogs;
  }

  static DEFAULT_OPTIONS = {
    id: `${MODULE_ID}-prototype`,
    classes: [MODULE_ID],
    window: { title: "JOURNAL3D.Prototype.Title", resizable: true },
    position: { width: 480, height: 420 },
  };

  async _renderHTML() {
    const stage = document.createElement("div");
    stage.className = `${MODULE_ID}-stage`;
    return stage;
  }

  /**
   * @param {HTMLElement} result
   * @param {HTMLElement} content
   */
  _replaceHTML(result, content) {
    content.replaceChildren(result);
  }

  /** @param {...any} args */
  async _onRender(...args) {
    await super._onRender(...args);
    if (this.viewer) return;
    const stage = this.element.querySelector(`.${MODULE_ID}-stage`);
    if (!stage) return;
    this.viewer = new ModelViewer(/** @type {HTMLElement} */ (stage), {
      lighting: this.catalogs.lighting.get("studio"),
    });
    const cube = new THREE.Mesh(
      new THREE.BoxGeometry(1, 1, 1),
      new THREE.MeshStandardMaterial({ color: 0xd6127e, roughness: 0.4, metalness: 0.1 }),
    );
    this.viewer.setModel(cube);
    const turntable = this.catalogs.modes.get("turntable");
    if (turntable) this.viewer.setMode(turntable, { speed: 45, allowDrag: true });
  }

  /** @param {...any} args */
  _onClose(...args) {
    this.viewer?.dispose();
    this.viewer = null;
    super._onClose(...args);
  }
}
