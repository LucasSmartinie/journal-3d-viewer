import { describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import { disposeObject3D } from "../../src/core/dispose.js";

describe("disposeObject3D", () => {
  it("disposes geometries, materials (single and arrays) and their textures in the whole tree", () => {
    const texture = new THREE.Texture();
    const material = new THREE.MeshStandardMaterial({ map: texture });
    const geometry = new THREE.BoxGeometry();
    const childGeometry = new THREE.BoxGeometry();
    const multi = [new THREE.MeshBasicMaterial(), new THREE.MeshBasicMaterial()];
    const root = new THREE.Group();
    const child = new THREE.Mesh(childGeometry, multi);
    root.add(new THREE.Mesh(geometry, material));
    root.add(new THREE.Group().add(child));
    const spies = [texture, material, geometry, childGeometry, ...multi].map((o) => vi.spyOn(o, "dispose"));

    disposeObject3D(root);

    for (const spy of spies) expect(spy).toHaveBeenCalledTimes(1);
  });

  it("accepts null and objects without geometry or material", () => {
    expect(() => disposeObject3D(null)).not.toThrow();
    expect(() => disposeObject3D(new THREE.Group())).not.toThrow();
  });
});
