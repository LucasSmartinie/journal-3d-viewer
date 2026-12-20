import { createLoaderRegistry, createRegistry } from "./core/registry.js";
import { gltfLoader } from "./loaders/gltf.js";
import { objLoader } from "./loaders/obj.js";
import { dramaticLighting } from "./lighting/dramatic.js";
import { softLighting } from "./lighting/soft.js";
import { studioLighting } from "./lighting/studio.js";
import { orbitMode } from "./modes/orbit.js";
import { turntableMode } from "./modes/turntable.js";

/**
 * Builds the plug-in catalogs (loaders, modes, lighting presets) with the built-in entries.
 * Future modes (animation v1.1, physics v2.0) and formats are added here or
 * registered by other modules through the public API, never inside the core.
 */
export function createCatalogs() {
  const loaders = createLoaderRegistry();
  loaders.register(gltfLoader);
  loaders.register(objLoader);

  /** @type {ReturnType<typeof createRegistry<import("./core/viewer.js").DisplayMode>>} */
  const modes = createRegistry("modes");
  modes.register(orbitMode);
  modes.register(turntableMode);

  /** @type {ReturnType<typeof createRegistry<import("./core/viewer.js").LightingPreset>>} */
  const lighting = createRegistry("lighting");
  lighting.register(studioLighting);
  lighting.register(softLighting);
  lighting.register(dramaticLighting);

  return { loaders, modes, lighting };
}
