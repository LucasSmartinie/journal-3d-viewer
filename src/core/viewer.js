import * as THREE from "three";
import { disposeObject3D } from "./dispose.js";
import { DEFAULT_CAMERA, frameBox, normalizeCamera } from "./framing.js";

/**
 * @typedef {object} ModeContext
 * @property {THREE.PerspectiveCamera} camera
 * @property {HTMLElement} domElement Element that receives pointer input.
 * @property {THREE.Object3D} pivot Group that holds the model; modes may rotate it.
 * @property {THREE.Vector3} target Point the camera looks at.
 * @property {Record<string, unknown>} options Mode options saved on the page.
 */

/**
 * @typedef {object} ModeInstance
 * @property {(delta: number) => void} update Called every frame with seconds since the last frame.
 * @property {() => void} detach Remove listeners and controls.
 */

/**
 * @typedef {object} DisplayMode
 * @property {string} id
 * @property {string} [label] Translation key of the mode name (the edit sheet shows the id without it).
 * @property {import("./mode-options.js").ModeOptionDescriptor[]} [options] Options the mode declares;
 *   the host resolves the saved `modeOptions` against them (`resolveModeOptions`) before `setMode`.
 * @property {(ctx: ModeContext) => ModeInstance} attach
 */

/**
 * @typedef {object} LightingContext
 * @property {THREE.Scene} scene The viewer's scene; the model hangs from a pivot group inside it.
 * @property {THREE.WebGLRenderer} renderer The viewer's renderer (e.g. for a PMREM generator).
 */

/**
 * @typedef {object} LightingPreset
 * @property {string} id
 * @property {string} [label] Translation key of the preset name (the edit sheet shows the id without it).
 * @property {(ctx: LightingContext) => { dispose: () => void }} apply Adds lights/environment to the
 *   scene; the returned `dispose()` removes and frees everything `apply()` created.
 */

/**
 * @typedef {object} ViewerOptions
 * @property {(canvas?: HTMLCanvasElement) => THREE.WebGLRenderer} [createRenderer] Injected in tests.
 * @property {string} [background] CSS colour; omit for transparent.
 * @property {boolean} [antialias] Antialiasing of the default renderer (default true).
 * @property {number} [maxPixelRatio] Highest device pixel ratio rendered (default 2).
 * @property {LightingPreset} [lighting] Lighting plug-in; omitted = no lights (the host picks one).
 * @property {unknown} [initialView] Initial view saved on the page; null/omitted = automatic framing.
 * @property {() => void} [onContextLost] Called when the browser drops the WebGL context (not when
 *   `dispose()` frees it). The viewer stays readable (`getLocalCamera()`), so the host can recreate it.
 */

/** @typedef {import("./framing.js").CameraState} CameraState */

/**
 * The browser window an element lives in. A Foundry window detached with `detachWindow()` moves the
 * same element into another browser window, whose animation frames and observers are its own.
 * @param {any} element
 * @returns {any}
 */
function windowOf(element) {
  return element?.ownerDocument?.defaultView ?? globalThis;
}

/**
 * The viewer core. It knows three.js and the DOM, never Foundry.
 *
 * Golden rule: camera movement stays in this object's memory. Nothing here writes to a
 * Foundry document, so one user orbiting never changes what other users see.
 */
export class ModelViewer {
  /** Window whose animation frames and observers drive this viewer (the container's window). */
  #win = /** @type {any} */ (globalThis);

  /** Increases whenever the render loop restarts, so a frame of an old loop stops itself. */
  #loopId = 0;

  /** Highest device pixel ratio rendered (ViewerOptions.maxPixelRatio). */
  #maxPixelRatio = 2;

  /** Canvas size last set by resize(), as "WxH@ratio"; an unchanged size is not set again. */
  #size = "";

  /** Display mode definition last attached, to tell a new mode from new options of the same one. */
  /** @type {DisplayMode | null} */
  #modeDef = null;

  /**
   * @param {HTMLElement} container
   * @param {ViewerOptions} [options]
   */
  constructor(container, options = {}) {
    this.container = container;
    this.#win = windowOf(container);
    /** @type {CameraState | null} Initial view from page data; null = automatic framing. */
    this.initialView = options.initialView ? normalizeCamera(options.initialView) : null;
    /** @type {CameraState | null} Automatic framing of the current model; null until a model is set. */
    this.automaticView = null;

    const createRenderer =
      options.createRenderer ??
      // Always with alpha, so a background colour can be removed later without a new renderer.
      (() => new THREE.WebGLRenderer({ antialias: options.antialias ?? true, alpha: true }));
    this.#maxPixelRatio = options.maxPixelRatio ?? 2;
    this.renderer = createRenderer();
    this.renderer.setPixelRatio(Math.min(this.#win.devicePixelRatio ?? 1, this.#maxPixelRatio));
    // A new renderer with alpha already clears to transparent; only a colour needs setting.
    if (options.background) this.renderer.setClearColor(options.background, 1);
    container.append(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera((this.initialView ?? DEFAULT_CAMERA).fov, 1, 0.01, 1000);
    this.target = new THREE.Vector3();
    this.pivot = new THREE.Group();
    this.scene.add(this.pivot);
    /** @type {{ dispose: () => void } | null} */
    this.lighting = null;
    this.disposed = false;
    this.setLighting(options.lighting ?? null);

    this.timer = new THREE.Timer();
    /** @type {ModeInstance | null} */
    this.mode = null;
    this.visible = true;
    /**
     * True once the browser dropped the WebGL context. The render loop stops at its next frame;
     * the camera stays readable so the host can recreate the viewer on the same view.
     */
    this.contextLost = false;
    this.frame = 0;

    this.onContextLost = options.onContextLost ?? null;
    this.renderer.domElement.addEventListener?.("webglcontextlost", this.#handleContextLost);

    this.resetCamera();
    this.#observe();
    this.#loop();
  }

  /** Browsers drop the oldest WebGL contexts when too many are open, or to free GPU memory. */
  #handleContextLost = () => {
    // dispose() forces a context loss on purpose; that one is not reported.
    if (this.disposed || this.contextLost) return;
    this.contextLost = true;
    this.onContextLost?.();
  };

  #observe() {
    const RO = this.#win.ResizeObserver;
    const IO = this.#win.IntersectionObserver;
    if (RO) {
      this.resizeObserver = new RO(() => this.resize());
      this.resizeObserver.observe(this.container);
    }
    if (IO) {
      // Stop rendering while the page is scrolled out of view or hidden.
      this.intersectionObserver = new IO((entries) => {
        this.visible = entries.some((e) => e.isIntersecting);
      });
      this.intersectionObserver.observe(this.container);
    }
    this.resize();
  }

  /**
   * Moves the existing canvas into a new container, keeping the renderer, model and local camera.
   * Hosts that rebuild their DOM on every render (Foundry sheets) call this instead of creating a
   * new viewer, so the model is not reloaded and the user's camera does not move.
   * @param {HTMLElement} container
   */
  mount(container) {
    if (this.disposed || !container) return;
    if (windowOf(container) !== this.#win) {
      container.append(this.renderer.domElement);
      this.#moveToWindow(container);
      return;
    }
    const previous = this.container;
    this.container = container;
    if (previous !== container) {
      this.resizeObserver?.unobserve(previous);
      this.resizeObserver?.observe(container);
      this.intersectionObserver?.unobserve(previous);
      this.intersectionObserver?.observe(container);
    }
    container.append(this.renderer.domElement);
    this.resize();
  }

  /**
   * Call when the container may have moved to another browser window without a new mount (Foundry's
   * `detachWindow()` adopts the same element into the new window). Rebuilds the render loop and the
   * observers there; the model and the local camera stay as they are.
   * @returns {boolean} True when the window had changed.
   */
  syncWindow() {
    if (this.disposed || windowOf(this.container) === this.#win) return false;
    this.#moveToWindow(this.container);
    return true;
  }

  /** @param {HTMLElement} container A container in a different window than the current one. */
  #moveToWindow(container) {
    this.resizeObserver?.disconnect();
    this.intersectionObserver?.disconnect();
    this.resizeObserver = undefined;
    this.intersectionObserver = undefined;
    this.#win.cancelAnimationFrame?.(this.frame);
    this.container = container;
    this.#win = windowOf(container);
    this.renderer.setPixelRatio(Math.min(this.#win.devicePixelRatio ?? 1, this.#maxPixelRatio));
    this.visible = true;
    this.#observe();
    if (!this.contextLost) this.#loop();
  }

  /**
   * Fits the canvas to its container. Changing the canvas size clears what it shows, and the render
   * loop draws only on the next frame, so the browser would paint an empty canvas in between: during
   * a window resize that is a flicker on every step. Draw again right away instead, and leave the
   * canvas alone when its size did not change.
   */
  resize() {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth || 1, 1);
    const height = Math.max(this.container.clientHeight || 1, 1);
    const ratio = this.renderer.getPixelRatio?.() ?? 1;
    const size = `${width}x${height}@${ratio}`;
    if (size === this.#size) return;
    this.#size = size;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    if (this.visible && !this.contextLost) this.renderer.render(this.scene, this.camera);
  }

  #loop() {
    const win = this.#win;
    if (!win.requestAnimationFrame) return;
    const raf = (/** @type {FrameRequestCallback} */ cb) => win.requestAnimationFrame(cb);
    const id = ++this.#loopId;
    const tick = (/** @type {number} */ timestamp) => {
      // A lost context cannot draw; stop the loop instead of rendering into it. A loop replaced by
      // one in another window stops too.
      if (this.disposed || this.contextLost || id !== this.#loopId) return;
      // The container was moved into another browser window (detached Foundry window, or a journal
      // that re-rendered inside one): carry on with that window's frames and observers.
      if (windowOf(this.container) !== win) {
        this.#moveToWindow(this.container);
        return;
      }
      this.frame = raf(tick);
      this.timer.update(timestamp);
      const delta = Math.min(this.timer.getDelta(), 0.1);
      if (!this.visible) return;
      this.mode?.update(delta);
      this.renderer.render(this.scene, this.camera);
    };
    this.frame = raf(tick);
  }

  /**
   * Replaces the model shown. Without an initial view the camera moves to the automatic framing of
   * the new model; with one, the camera is left alone (automatic framing never overwrites it).
   * @param {THREE.Object3D} object
   */
  setModel(object) {
    disposeObject3D(this.pivot);
    this.pivot.clear();
    this.pivot.rotation.set(0, 0, 0);
    this.pivot.add(object);
    this.automaticView = null;
    const box = new THREE.Box3().setFromObject(object);
    if (box.isEmpty()) return;
    const framed = frameBox(box, DEFAULT_CAMERA.fov);
    this.automaticView = { position: framed.position, target: framed.target, fov: framed.fov };
    // Clip planes always follow the model's size, also when an initial view is kept, so a saved
    // view far from the model does not clip it.
    const { near } = framed;
    let { far } = framed;
    if (this.initialView) {
      const centre = new THREE.Vector3(framed.target.x, framed.target.y, framed.target.z);
      const radius = box.getSize(new THREE.Vector3()).length() / 2;
      const { x, y, z } = this.initialView.position;
      far = Math.max(far, (centre.distanceTo(new THREE.Vector3(x, y, z)) + radius) * 2);
    }
    this.camera.near = near;
    this.camera.far = far;
    this.camera.updateProjectionMatrix();
    if (!this.initialView) this.resetCamera();
  }

  /**
   * Replaces the initial view used by the next reset. Does not move the local camera, so a user who
   * is looking at the model when someone else saves a new initial view does not see a jump.
   * @param {unknown} view `{ position, target, fov }`, or null for automatic framing.
   */
  setInitialView(view) {
    this.initialView = view ? normalizeCamera(view) : null;
  }

  /**
   * Changes the background behind the model: a CSS colour is drawn opaque, empty is transparent (the
   * page shows through). Does not touch the camera, the model or the lights.
   * @param {string} [color]
   */
  setBackground(color) {
    if (this.disposed) return;
    if (color) this.renderer.setClearColor(color, 1);
    else this.renderer.setClearColor(0x000000, 0);
  }

  /**
   * Replaces the lighting preset: the current one removes everything it added, then the new one is
   * applied to the same scene. `null` leaves the scene without lights. Does not touch the camera or the model.
   * @param {LightingPreset | null} preset
   */
  setLighting(preset) {
    if (this.disposed) return;
    this.lighting?.dispose();
    this.lighting = preset?.apply({ scene: this.scene, renderer: this.renderer }) ?? null;
  }

  /**
   * Switches display mode. The previous mode is detached first. A different mode starts from an upright
   * model (a turntable spinning on X or Z would otherwise leave it tilted); re-attaching the same mode
   * with new options keeps the pivot, so the spin does not jump.
   * @param {DisplayMode} mode
   * @param {Record<string, unknown>} [options]
   */
  setMode(mode, options = {}) {
    this.mode?.detach();
    if (this.#modeDef && this.#modeDef !== mode) this.pivot.rotation.set(0, 0, 0);
    this.#modeDef = mode;
    this.mode = mode.attach({
      camera: this.camera,
      domElement: this.renderer.domElement,
      pivot: this.pivot,
      target: this.target,
      options,
    });
  }

  /**
   * Puts this user's camera back on the initial view, or on the automatic framing of the current
   * model when there is none. Local only.
   */
  resetCamera() {
    this.#applyCamera(this.initialView ?? this.automaticView ?? DEFAULT_CAMERA);
    this.pivot.rotation.set(0, 0, 0);
  }

  /**
   * Plain snapshot of this user's camera (no three.js objects), safe to store or serialise.
   * @returns {CameraState}
   */
  getLocalCamera() {
    const { x, y, z } = this.camera.position;
    return {
      position: { x, y, z },
      target: { x: this.target.x, y: this.target.y, z: this.target.z },
      fov: this.camera.fov,
    };
  }

  /**
   * Moves this user's camera to a snapshot taken with getLocalCamera(). Local only.
   * @param {unknown} snapshot
   */
  setLocalCamera(snapshot) {
    this.#applyCamera(normalizeCamera(snapshot));
  }

  /** @param {CameraState} view */
  #applyCamera({ position, target, fov }) {
    this.camera.position.set(position.x, position.y, position.z);
    // In place: modes hold this same vector (see ModeContext.target).
    this.target.set(target.x, target.y, target.z);
    this.camera.fov = fov;
    this.camera.lookAt(this.target);
    this.camera.updateProjectionMatrix();
  }

  /** Frees the WebGL context. Browsers allow only a few at once, so always call this on close. */
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.#win.cancelAnimationFrame?.(this.frame);
    this.mode?.detach();
    this.mode = null;
    this.timer.dispose();
    this.resizeObserver?.disconnect();
    this.intersectionObserver?.disconnect();
    this.lighting?.dispose();
    this.lighting = null;
    this.onContextLost = null;
    this.renderer.domElement.removeEventListener?.("webglcontextlost", this.#handleContextLost);
    disposeObject3D(this.scene);
    this.renderer.dispose();
    // A context the browser already dropped is gone; forcing it again only makes three warn.
    if (!this.contextLost) this.renderer.forceContextLoss?.();
    this.renderer.domElement.remove();
  }
}
