import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

/**
 * @typedef {object} PmremLike The parts of THREE.PMREMGenerator this preset uses.
 * @property {(scene: THREE.Scene, sigma?: number) => { texture: THREE.Texture, dispose: () => void }} fromScene
 * @property {() => void} dispose
 */

/** Blur of the room environment, as in three's own RoomEnvironment examples. */
const ENVIRONMENT_SIGMA = 0.04;

/**
 * Builds the "studio" lighting preset: a neutral room generated in code (three's RoomEnvironment,
 * bundled, no image files or CDN) used as `scene.environment`, plus a soft key light. Without an
 * environment, metallic PBR materials from GLB files render almost black.
 *
 * @param {{ createPmrem?: (renderer: any) => PmremLike }} [deps] `createPmrem` is injected in tests,
 *   because PMREMGenerator needs a real WebGL renderer.
 * @returns {import("../core/viewer.js").LightingPreset}
 */
export function createStudioPreset({ createPmrem = (renderer) => new THREE.PMREMGenerator(renderer) } = {}) {
  return {
    id: "studio",
    label: "JOURNAL3D.Lighting.Studio.Label",
    apply({ scene, renderer }) {
      const room = new RoomEnvironment();
      const pmrem = createPmrem(renderer);
      const target = pmrem.fromScene(room, ENVIRONMENT_SIGMA);
      // The room scene and the generator are only needed to bake the environment; free them now.
      room.dispose();
      pmrem.dispose();
      scene.environment = target.texture;

      const key = new THREE.DirectionalLight(0xffffff, 1);
      key.position.set(3, 5, 4);
      scene.add(key);

      return {
        dispose() {
          scene.remove(key);
          key.dispose();
          if (scene.environment === target.texture) scene.environment = null;
          // The render target owns the texture; disposing it frees the GPU memory.
          target.dispose();
        },
      };
    },
  };
}

/** Built-in default preset (`system.lighting` = "studio"). */
export const studioLighting = createStudioPreset();
