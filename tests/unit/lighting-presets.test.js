import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { createCatalogs } from "../../src/catalogs.js";
import { dramaticLighting } from "../../src/lighting/dramatic.js";
import { softLighting } from "../../src/lighting/soft.js";
import { studioLighting } from "../../src/lighting/studio.js";

function lightsIn(scene) {
  const lights = [];
  scene.traverse((o) => {
    if (o.isLight) lights.push(o);
  });
  return lights;
}

describe("built-in lighting presets (F3)", () => {
  it("the catalog lists studio, soft and dramatic, studio first", () => {
    const ids = createCatalogs()
      .lighting.list()
      .map((p) => p.id);
    expect(ids.slice(0, 3)).toEqual(["studio", "soft", "dramatic"]);
  });

  it.each([
    ["studio", studioLighting, "JOURNAL3D.Lighting.Studio.Label"],
    ["soft", softLighting, "JOURNAL3D.Lighting.Soft.Label"],
    ["dramatic", dramaticLighting, "JOURNAL3D.Lighting.Dramatic.Label"],
  ])("%s declares its translatable label", (id, preset, label) => {
    expect(preset.id).toBe(id);
    expect(preset.label).toBe(label);
  });

  it.each([
    ["soft", softLighting],
    ["dramatic", dramaticLighting],
  ])("%s adds lights without an environment map, and dispose() removes only what it added", (_id, preset) => {
    const scene = new THREE.Scene();
    const pivot = new THREE.Group();
    scene.add(pivot);

    const handle = preset.apply({ scene, renderer: /** @type {any} */ ({}) });

    expect(lightsIn(scene).length).toBeGreaterThan(0);
    expect(scene.environment).toBeNull();
    expect(pivot.children).toHaveLength(0);

    handle.dispose();

    expect(lightsIn(scene)).toHaveLength(0);
    expect(scene.children).toEqual([pivot]);
  });

  it("dramatic has a stronger key light than soft (a different look, not a copy)", () => {
    const strongest = (preset) => {
      const scene = new THREE.Scene();
      const handle = preset.apply({ scene, renderer: /** @type {any} */ ({}) });
      const max = Math.max(
        ...lightsIn(scene)
          .filter((l) => l.isDirectionalLight)
          .map((l) => l.intensity),
      );
      handle.dispose();
      return max;
    };
    expect(strongest(dramaticLighting)).toBeGreaterThan(strongest(softLighting));
  });
});
