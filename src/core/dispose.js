/**
 * Frees the GPU resources (geometries, materials, textures) of an object tree.
 * Used by the viewer and by hosts that drop a loaded model without showing it (e.g. a stale load).
 * @param {import("three").Object3D | null | undefined} root
 */
export function disposeObject3D(root) {
  root?.traverse((node) => {
    const mesh = /** @type {import("three").Mesh} */ (node);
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
