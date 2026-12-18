import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { MTLLoader } from "three/addons/loaders/MTLLoader.js";

/**
 * OBJ has no animations or rig. Materials come from an optional .mtl file whose
 * texture paths are relative to the .mtl's own folder.
 * Options: { mtl?: string } URL of the .mtl file.
 *
 * @type {import("../core/registry.js").ModelLoader}
 */
export const objLoader = {
  id: "obj",
  extensions: ["obj"],
  async load(url, options = {}) {
    const loader = new OBJLoader();
    if (typeof options.mtl === "string" && options.mtl) {
      const mtlUrl = options.mtl;
      const mtlLoader = new MTLLoader();
      mtlLoader.setResourcePath(mtlUrl.slice(0, mtlUrl.lastIndexOf("/") + 1));
      const materials = await mtlLoader.loadAsync(mtlUrl);
      materials.preload();
      loader.setMaterials(materials);
    }
    const object = await loader.loadAsync(url);
    return { object, animations: [] };
  },
};
