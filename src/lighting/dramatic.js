import * as THREE from "three";

/**
 * "dramatic" lighting preset: a strong warm key light from the side, a cool rim light from behind and
 * a faint fill, with no environment map. Deep shadows on one side; pairs well with a dark background.
 * @type {import("../core/viewer.js").LightingPreset}
 */
export const dramaticLighting = {
  id: "dramatic",
  label: "JOURNAL3D.Lighting.Dramatic.Label",
  apply({ scene }) {
    const fill = new THREE.HemisphereLight(0xffffff, 0x111111, 0.4);
    const key = new THREE.DirectionalLight(0xffe2c4, 3.5);
    key.position.set(5, 3, 2);
    const rim = new THREE.DirectionalLight(0xa8c8ff, 2.5);
    rim.position.set(-3, 2, -5);
    const lights = [fill, key, rim];
    scene.add(...lights);
    return {
      dispose() {
        for (const light of lights) {
          scene.remove(light);
          light.dispose();
        }
      },
    };
  },
};
