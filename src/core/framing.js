/**
 * Pure camera math. No three.js objects in, plain numbers out, so it is unit-testable.
 */

/**
 * @typedef {{ x: number, y: number, z: number }} Vec3
 * @typedef {{ position: Vec3, target: Vec3, fov: number }} CameraState
 */

/** Camera used when the GM has not saved one. */
export const DEFAULT_CAMERA = Object.freeze({
  position: Object.freeze({ x: 0, y: 1, z: 3 }),
  target: Object.freeze({ x: 0, y: 0, z: 0 }),
  fov: 45,
});

/**
 * Places the camera so a bounding box fills the view, looking from the front and slightly above.
 *
 * @param {{ min: Vec3, max: Vec3 }} box
 * @param {number} [fovDeg]
 * @param {number} [padding] Multiplier > 1 leaves room around the model.
 * @returns {CameraState & { near: number, far: number }}
 */
export function frameBox(box, fovDeg = DEFAULT_CAMERA.fov, padding = 1.25) {
  const size = {
    x: box.max.x - box.min.x,
    y: box.max.y - box.min.y,
    z: box.max.z - box.min.z,
  };
  const target = {
    x: (box.min.x + box.max.x) / 2,
    y: (box.min.y + box.max.y) / 2,
    z: (box.min.z + box.max.z) / 2,
  };
  const radius = Math.max(Math.hypot(size.x, size.y, size.z) / 2, 1e-6);
  const halfFov = (fovDeg * Math.PI) / 360;
  const distance = (radius / Math.sin(halfFov)) * padding;
  // Direction: front (+z) and a little above (+y), normalised.
  const dir = { x: 0, y: 0.35, z: 1 };
  const len = Math.hypot(dir.x, dir.y, dir.z);
  return {
    target,
    position: {
      x: target.x + (dir.x / len) * distance,
      y: target.y + (dir.y / len) * distance,
      z: target.z + (dir.z / len) * distance,
    },
    fov: fovDeg,
    near: Math.max(distance / 1000, 0.001),
    far: distance * 100,
  };
}

/**
 * Validates a camera state coming from document data; falls back to the default for
 * anything missing or non-finite, so old or hand-edited pages never break the viewer.
 *
 * @param {unknown} raw
 * @returns {CameraState}
 */
export function normalizeCamera(raw) {
  const r = /** @type {Record<string, any>} */ (raw && typeof raw === "object" ? raw : {});
  const vec = (/** @type {any} */ v, /** @type {Vec3} */ fallback) => ({
    x: Number.isFinite(v?.x) ? v.x : fallback.x,
    y: Number.isFinite(v?.y) ? v.y : fallback.y,
    z: Number.isFinite(v?.z) ? v.z : fallback.z,
  });
  const fov = Number.isFinite(r.fov) && r.fov > 1 && r.fov < 179 ? r.fov : DEFAULT_CAMERA.fov;
  return {
    position: vec(r.position, DEFAULT_CAMERA.position),
    target: vec(r.target, DEFAULT_CAMERA.target),
    fov,
  };
}
