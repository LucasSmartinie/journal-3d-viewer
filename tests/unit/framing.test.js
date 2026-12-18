import { describe, expect, it } from "vitest";
import { DEFAULT_CAMERA, frameBox, normalizeCamera } from "../../src/core/framing.js";

describe("frameBox", () => {
  it("targets the centre of the box and stands back far enough", () => {
    const view = frameBox({ min: { x: -1, y: 0, z: -1 }, max: { x: 1, y: 2, z: 1 } }, 45);
    expect(view.target).toEqual({ x: 0, y: 1, z: 0 });
    const dist = Math.hypot(
      view.position.x - view.target.x,
      view.position.y - view.target.y,
      view.position.z - view.target.z,
    );
    const radius = Math.hypot(2, 2, 2) / 2;
    expect(dist).toBeGreaterThan(radius);
    expect(view.near).toBeLessThan(view.far);
  });
  it("survives an empty (zero-size) box", () => {
    const view = frameBox({ min: { x: 0, y: 0, z: 0 }, max: { x: 0, y: 0, z: 0 } });
    expect(Number.isFinite(view.position.z)).toBe(true);
  });
});

describe("normalizeCamera", () => {
  it("falls back to defaults for missing or broken data", () => {
    expect(normalizeCamera(undefined)).toEqual({
      position: { ...DEFAULT_CAMERA.position },
      target: { ...DEFAULT_CAMERA.target },
      fov: DEFAULT_CAMERA.fov,
    });
    const cam = normalizeCamera({ position: { x: 5, y: "a", z: NaN }, fov: 500 });
    expect(cam.position).toEqual({ x: 5, y: DEFAULT_CAMERA.position.y, z: DEFAULT_CAMERA.position.z });
    expect(cam.fov).toBe(DEFAULT_CAMERA.fov);
  });
});
