import { describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import { ModelViewer } from "../../src/core/viewer.js";
import { orbitMode } from "../../src/modes/orbit.js";
import { turntableMode } from "../../src/modes/turntable.js";

function fakeContainer() {
  const children = [];
  return { clientWidth: 400, clientHeight: 300, children, append: (el) => children.push(el) };
}

/** Just enough of a DOM element for OrbitControls to attach its listeners in node. */
function fakeDomElement() {
  const listeners = { addEventListener: vi.fn(), removeEventListener: vi.fn() };
  return { ...listeners, ownerDocument: { ...listeners }, style: {}, remove: vi.fn() };
}

function fakeRenderer() {
  return {
    domElement: fakeDomElement(),
    setPixelRatio: vi.fn(),
    setClearColor: vi.fn(),
    setSize: vi.fn(),
    render: vi.fn(),
    dispose: vi.fn(),
    forceContextLoss: vi.fn(),
  };
}

/** A mesh whose centre is far from the origin, like a GLB with its feet at (0,0,0). */
function offOriginMesh() {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshBasicMaterial());
  mesh.position.set(5, 3, -2);
  mesh.updateMatrixWorld(true);
  return mesh;
}

/** Angle (radians) between where the camera looks and the direction to the viewer's target. */
function aimError(viewer) {
  const looking = viewer.camera.getWorldDirection(new THREE.Vector3());
  const toTarget = viewer.target.clone().sub(viewer.camera.position).normalize();
  return looking.angleTo(toTarget);
}

describe("display modes follow the viewer's target", () => {
  it("hands modes the viewer's own target vector, which automatic framing moves in place", () => {
    /** @type {any} */
    let ctx = null;
    const viewer = new ModelViewer(fakeContainer(), { createRenderer: fakeRenderer });
    viewer.setMode({ id: "spy", attach: (c) => ((ctx = c), { update() {}, detach() {} }) });

    viewer.setModel(offOriginMesh()); // no initial view: automatic framing

    expect(viewer.target.toArray()).toEqual([5, 3, -2]);
    expect(ctx.target).toBe(viewer.target);
    viewer.dispose();
  });

  it.each([
    ["orbit", orbitMode, {}],
    ["turntable with drag", turntableMode, { allowDrag: true, speed: 0 }],
  ])("%s keeps the camera aimed at the framed model after setModel", (_name, mode, options) => {
    const viewer = new ModelViewer(fakeContainer(), { createRenderer: fakeRenderer });
    viewer.setMode(mode, options);

    viewer.setModel(offOriginMesh()); // no initial view: automatic framing
    viewer.mode.update(1 / 60);

    expect(aimError(viewer)).toBeLessThan(1e-6);
    viewer.dispose();
  });
});
