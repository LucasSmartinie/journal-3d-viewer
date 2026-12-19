import { OrbitControls } from "three/addons/controls/OrbitControls.js";

/** Default spin, in degrees per second. */
export const DEFAULT_TURNTABLE_SPEED = 30;

/**
 * Next rotation angle in radians. Pure, so it is unit-tested.
 * @param {number} angle Current angle in radians.
 * @param {number} delta Seconds since the last frame.
 * @param {number} speedDeg Degrees per second; negative spins the other way.
 */
export function nextTurntableAngle(angle, delta, speedDeg) {
  const next = angle + (speedDeg * Math.PI * delta) / 180;
  return next % (Math.PI * 2);
}

/**
 * Continuous spin, like an old video game item screen.
 * Options: { speed?: number (deg/s), allowDrag?: boolean }
 * With allowDrag, the user can still orbit; the spin pauses while they drag.
 *
 * @type {import("../core/viewer.js").DisplayMode}
 */
export const turntableMode = {
  id: "turntable",
  label: "JOURNAL3D.Mode.Turntable.Label",
  attach({ camera, domElement, pivot, target, options }) {
    const speed = Number.isFinite(options.speed) ? Number(options.speed) : DEFAULT_TURNTABLE_SPEED;
    let dragging = false;
    /** @type {OrbitControls | null} */
    let controls = null;

    if (options.allowDrag) {
      controls = new OrbitControls(camera, domElement);
      // Share the viewer's vector (not a copy) so framing and reset move the orbit centre too.
      controls.target = target;
      controls.enablePan = false;
      controls.addEventListener("start", () => (dragging = true));
      controls.addEventListener("end", () => (dragging = false));
      controls.update();
    }

    return {
      update(delta) {
        if (!dragging) pivot.rotation.y = nextTurntableAngle(pivot.rotation.y, delta, speed);
        controls?.update();
      },
      detach() {
        controls?.dispose();
      },
    };
  },
};
