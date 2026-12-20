import { OrbitControls } from "three/addons/controls/OrbitControls.js";

/** Default spin, in degrees per second. */
export const DEFAULT_TURNTABLE_SPEED = 30;

const KEY = "JOURNAL3D.Mode.Turntable";

/** Rotation component of the pivot that each axis option spins. */
const AXES = /** @type {const} */ ({ y: "y", x: "x", z: "z" });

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
 * Options are declared below and resolved by the host (src/core/mode-options.js); the mode still
 * tolerates missing or odd values, so a page saved before F2 spins at the default speed.
 * The wheel always zooms (orbit controls without pan). With `allowDrag` the user can also rotate the
 * view; the spin pauses while they drag and resumes from the current angle when they let go.
 *
 * @type {import("../core/viewer.js").DisplayMode}
 */
export const turntableMode = {
  id: "turntable",
  label: `${KEY}.Label`,
  options: [
    {
      key: "speed",
      type: "number",
      default: DEFAULT_TURNTABLE_SPEED,
      min: 0,
      max: 180,
      step: 5,
      label: `${KEY}.Speed`,
    },
    {
      key: "direction",
      type: "choice",
      default: "ccw",
      label: `${KEY}.Direction`,
      choices: [
        { value: "ccw", label: `${KEY}.DirectionCcw` },
        { value: "cw", label: `${KEY}.DirectionCw` },
      ],
    },
    {
      key: "axis",
      type: "choice",
      default: "y",
      label: `${KEY}.Axis`,
      hint: `${KEY}.AxisHint`,
      choices: [
        { value: "y", label: `${KEY}.AxisY` },
        { value: "x", label: `${KEY}.AxisX` },
        { value: "z", label: `${KEY}.AxisZ` },
      ],
    },
    {
      key: "allowDrag",
      type: "boolean",
      default: true,
      label: `${KEY}.AllowDrag`,
      hint: `${KEY}.AllowDragHint`,
    },
  ],
  attach({ camera, domElement, pivot, target, options }) {
    const rawSpeed = Number(options.speed);
    const magnitude = Number.isFinite(rawSpeed) && options.speed !== "" ? rawSpeed : DEFAULT_TURNTABLE_SPEED;
    const speed = options.direction === "cw" ? -magnitude : magnitude;
    const axis = AXES[/** @type {keyof typeof AXES} */ (String(options.axis))] ?? "y";
    let dragging = false;
    // Only the chosen axis spins: switching axis leaves no tilt from the previous one.
    for (const other of Object.values(AXES)) if (other !== axis) pivot.rotation[other] = 0;

    const controls = new OrbitControls(camera, domElement);
    // Share the viewer's vector (not a copy) so framing and reset move the orbit centre too.
    controls.target = target;
    controls.enablePan = false;
    controls.enableZoom = true;
    controls.enableRotate = options.allowDrag !== false;
    controls.addEventListener("start", () => (dragging = true));
    controls.addEventListener("end", () => (dragging = false));
    controls.update();

    return {
      controls,
      update(delta) {
        if (!dragging) pivot.rotation[axis] = nextTurntableAngle(pivot.rotation[axis], delta, speed);
        controls.update();
      },
      detach() {
        controls.dispose();
      },
    };
  },
};
