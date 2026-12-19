import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

/** @type {import("../core/registry.js").ModelLoader} */
export const gltfLoader = {
  id: "gltf",
  extensions: ["glb", "gltf"],
  /**
   * @param {string} url
   * @param {{ onProgress?: (loaded: number, total: number) => void }} [options]
   */
  async load(url, options = {}) {
    const onProgress = typeof options.onProgress === "function" ? options.onProgress : undefined;
    // total is 0 when the server did not send a usable Content-Length.
    const progress = onProgress
      ? (/** @type {ProgressEvent} */ event) =>
          onProgress(event.loaded ?? 0, event.lengthComputable ? (event.total ?? 0) : 0)
      : undefined;
    const gltf = await new GLTFLoader().loadAsync(url, progress);
    return { object: gltf.scene, animations: gltf.animations ?? [] };
  },
};
