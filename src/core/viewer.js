import * as THREE from "three";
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
 * @property {(ctx: ModeContext) => ModeInstance} attach
 */

/**
 * @typedef {object} ViewerOptions
 * @property {(canvas?: HTMLCanvasElement) => THREE.WebGLRenderer} [createRenderer] Injected in tests.
 * @property {string} [background] CSS colour; omit for transparent.
 * @property {unknown} [initialCamera] GM-defined camera from page data.
 */

/**
 * The viewer core. It knows three.js and the DOM, never Foundry.
 *
 * Golden rule: camera movement stays in this object's memory. Nothing here writes to a
 * Foundry document, so one user orbiting never changes what other users see.
 */
export class ModelViewer {
  /**
   * @param {HTMLElement} container
   * @param {ViewerOptions} [options]
   */
  constructor(container, options = {}) {
    this.container = container;
    this.initialCamera = normalizeCamera(options.initialCamera ?? DEFAULT_CAMERA);

    const createRenderer =
      options.createRenderer ??
      (() => new THREE.WebGLRenderer({ antialias: true, alpha: !options.background }));
    this.renderer = createRenderer();
    this.renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio ?? 1, 2));
    if (options.background) this.renderer.setClearColor(options.background, 1);
    container.append(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(this.initialCamera.fov, 1, 0.01, 1000);
    this.target = new THREE.Vector3();
    this.pivot = new THREE.Group();
    this.scene.add(this.pivot);
    this.#addLights();

    this.timer = new THREE.Timer();
    /** @type {ModeInstance | null} */
    this.mode = null;
    this.visible = true;
    this.disposed = false;
    this.frame = 0;

    this.resetCamera();
    this.#observe();
    this.#loop();
  }

  #addLights() {
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 1.2));
    const key = new THREE.DirectionalLight(0xffffff, 1.5);
    key.position.set(3, 5, 4);
    this.scene.add(key);
  }

  #observe() {
    const RO = globalThis.ResizeObserver;
    const IO = globalThis.IntersectionObserver;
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

  resize() {
    const width = Math.max(this.container.clientWidth || 1, 1);
    const height = Math.max(this.container.clientHeight || 1, 1);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  #loop() {
    const raf = globalThis.requestAnimationFrame;
    if (!raf) return;
    const tick = (/** @type {number} */ timestamp) => {
      if (this.disposed) return;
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
   * Replaces the model shown and frames it if no GM camera was saved.
   * @param {THREE.Object3D} object
   * @param {{ autoFrame?: boolean }} [opts]
   */
  setModel(object, opts = {}) {
    this.#disposeChildren(this.pivot);
    this.pivot.clear();
    this.pivot.rotation.set(0, 0, 0);
    this.pivot.add(object);
    if (opts.autoFrame) {
      const box = new THREE.Box3().setFromObject(object);
      if (!box.isEmpty()) {
        const framed = frameBox(box, this.initialCamera.fov);
        this.initialCamera = framed;
        this.camera.near = framed.near;
        this.camera.far = framed.far;
        this.resetCamera();
      }
    }
  }

  /**
   * Switches display mode. The previous mode is detached first.
   * @param {DisplayMode} mode
   * @param {Record<string, unknown>} [options]
   */
  setMode(mode, options = {}) {
    this.mode?.detach();
    this.mode = mode.attach({
      camera: this.camera,
      domElement: this.renderer.domElement,
      pivot: this.pivot,
      target: this.target,
      options,
    });
  }

  /** Puts this user's camera back on the GM-defined view. Local only. */
  resetCamera() {
    const { position, target, fov } = this.initialCamera;
    this.camera.position.set(position.x, position.y, position.z);
    this.target.set(target.x, target.y, target.z);
    this.camera.fov = fov;
    this.camera.lookAt(this.target);
    this.camera.updateProjectionMatrix();
    this.pivot.rotation.set(0, 0, 0);
  }

  /** @param {THREE.Object3D} root */
  #disposeChildren(root) {
    root.traverse((node) => {
      const mesh = /** @type {THREE.Mesh} */ (node);
      mesh.geometry?.dispose?.();
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const material of materials) {
        if (!material) continue;
        for (const value of Object.values(material)) {
          if (value && typeof value === "object" && "isTexture" in value) value.dispose();
        }
        material.dispose?.();
      }
    });
  }

  /** Frees the WebGL context. Browsers allow only a few at once, so always call this on close. */
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    globalThis.cancelAnimationFrame?.(this.frame);
    this.mode?.detach();
    this.mode = null;
    this.timer.dispose();
    this.resizeObserver?.disconnect();
    this.intersectionObserver?.disconnect();
    this.#disposeChildren(this.scene);
    this.renderer.dispose();
    this.renderer.forceContextLoss?.();
    this.renderer.domElement.remove();
  }
}
