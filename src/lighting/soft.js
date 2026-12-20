import * as THREE from "three";

/**
 * "soft" lighting preset: even light from a sky/ground hemisphere plus a weak key light, with no
 * environment map (no reflections). Reads well on low-poly or flat-coloured models; metallic PBR
 * materials look darker here than in "studio".
 * @type {import("../core/viewer.js").LightingPreset}
 */
export const softLighting = {
  id: "soft",
  label: "JOURNAL3D.Lighting.Soft.Label",
  apply({ scene }) {
    const hemisphere = new THREE.HemisphereLight(0xffffff, 0x666666, 2.5);
    const key = new THREE.DirectionalLight(0xffffff, 0.8);
    key.position.set(2, 4, 3);
    const lights = [hemisphere, key];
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
