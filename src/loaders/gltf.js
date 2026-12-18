import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

/** @type {import("../core/registry.js").ModelLoader} */
export const gltfLoader = {
  id: "gltf",
  extensions: ["glb", "gltf"],
  async load(url) {
    const gltf = await new GLTFLoader().loadAsync(url);
    return { object: gltf.scene, animations: gltf.animations ?? [] };
  },
};
