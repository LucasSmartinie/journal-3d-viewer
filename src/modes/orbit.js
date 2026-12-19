import { OrbitControls } from "three/addons/controls/OrbitControls.js";

/**
 * Mouse orbit: drag to rotate, wheel to zoom, right-drag to pan.
 * Options: { enablePan?: boolean, enableZoom?: boolean }
 *
 * @type {import("../core/viewer.js").DisplayMode}
 */
export const orbitMode = {
  id: "orbit",
  label: "JOURNAL3D.Mode.Orbit.Label",
  attach({ camera, domElement, target, options }) {
    const controls = new OrbitControls(camera, domElement);
    // Share the viewer's vector (not a copy) so framing and reset move the orbit centre too.
    controls.target = target;
    controls.enableDamping = true;
    controls.enablePan = options.enablePan !== false;
    controls.enableZoom = options.enableZoom !== false;
    controls.update();
    return {
      update() {
        controls.update();
      },
      detach() {
        controls.dispose();
      },
    };
  },
};
