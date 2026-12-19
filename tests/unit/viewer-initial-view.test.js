import { describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import { ModelViewer } from "../../src/core/viewer.js";
import { DEFAULT_CAMERA } from "../../src/core/framing.js";

// Runs in the node environment with no Foundry globals: if any of these methods needed
// game/foundry/ui/Hooks they would throw here (golden rule 2, core is framework-free).

function fakeContainer() {
  const children = [];
  return { clientWidth: 400, clientHeight: 300, children, append: (el) => children.push(el) };
}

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

/** 2x2x2 box centred at (5, 3, -2), like a GLB whose origin is not its centre. */
function offOriginMesh() {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.MeshBasicMaterial());
  mesh.position.set(5, 3, -2);
  mesh.updateMatrixWorld(true);
  return mesh;
}

const CENTRE = [5, 3, -2];

const VIEW_A = Object.freeze({
  position: { x: 1, y: 2, z: 3 },
  target: { x: 0.5, y: -1, z: 0.25 },
  fov: 30,
});

const VIEW_B = Object.freeze({
  position: { x: -4, y: 6, z: 7 },
  target: { x: 1, y: 1, z: 1 },
  fov: 60,
});

const toArr = (v) => [v.x, v.y, v.z];

function expectOnView(viewer, view) {
  expect(viewer.camera.position.toArray()).toEqual(toArr(view.position));
  expect(viewer.target.toArray()).toEqual(toArr(view.target));
  expect(viewer.camera.fov).toBe(view.fov);
}

/** The camera looks at the box centre from a distance where the whole box is in the frustum. */
function expectAutoFramed(viewer) {
  viewer.target.toArray().forEach((c, i) => expect(c).toBeCloseTo(CENTRE[i], 6));
  const distance = viewer.camera.position.distanceTo(viewer.target);
  // Box half-diagonal is sqrt(3) ~ 1.73: the camera must be outside it but not absurdly far.
  expect(distance).toBeGreaterThan(Math.sqrt(3));
  expect(distance).toBeLessThan(20);
  viewer.camera.updateMatrixWorld(true);
  viewer.camera.updateProjectionMatrix();
  const frustum = new THREE.Frustum().setFromProjectionMatrix(
    new THREE.Matrix4().multiplyMatrices(viewer.camera.projectionMatrix, viewer.camera.matrixWorldInverse),
  );
  const box = new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(...CENTRE), new THREE.Vector3(2, 2, 2));
  for (const x of [box.min.x, box.max.x])
    for (const y of [box.min.y, box.max.y])
      for (const z of [box.min.z, box.max.z])
        expect(frustum.containsPoint(new THREE.Vector3(x, y, z))).toBe(true);
}

/** Simulates the user orbiting: what OrbitControls does to the shared camera and target. */
function userOrbits(viewer) {
  viewer.camera.position.set(11, -2, 8);
  viewer.target.set(2, 2, 2);
  viewer.camera.fov = 70;
  viewer.camera.lookAt(viewer.target);
  viewer.camera.updateProjectionMatrix();
}

describe("ModelViewer initial view", () => {
  it("without an initial view, setModel applies automatic framing to the model", () => {
    const viewer = new ModelViewer(fakeContainer(), { createRenderer: fakeRenderer });

    viewer.setModel(offOriginMesh());

    expectAutoFramed(viewer);
    viewer.dispose();
  });

  it("with an initial view, setModel keeps the camera on it (automatic framing does not overwrite it)", () => {
    const viewer = new ModelViewer(fakeContainer(), {
      createRenderer: fakeRenderer,
      initialView: VIEW_A,
    });

    viewer.setModel(offOriginMesh());

    expectOnView(viewer, VIEW_A);
    viewer.dispose();
  });

  it("setInitialView on an open viewer does not move the local camera; resetCamera then goes to it", () => {
    const viewer = new ModelViewer(fakeContainer(), {
      createRenderer: fakeRenderer,
      initialView: VIEW_A,
    });
    viewer.setModel(offOriginMesh());
    userOrbits(viewer);
    const position = viewer.camera.position.toArray();
    const target = viewer.target.toArray();
    const fov = viewer.camera.fov;

    viewer.setInitialView(VIEW_B);

    expect(viewer.camera.position.toArray()).toEqual(position);
    expect(viewer.target.toArray()).toEqual(target);
    expect(viewer.camera.fov).toBe(fov);

    viewer.resetCamera();
    expectOnView(viewer, VIEW_B);
    viewer.dispose();
  });

  it("setInitialView(null) then resetCamera goes to the automatic framing of the current model", () => {
    const viewer = new ModelViewer(fakeContainer(), {
      createRenderer: fakeRenderer,
      initialView: VIEW_A,
    });
    viewer.setModel(offOriginMesh());
    expectOnView(viewer, VIEW_A);

    viewer.setInitialView(null);
    expectOnView(viewer, VIEW_A); // clearing does not move the camera by itself

    viewer.resetCamera();
    expectAutoFramed(viewer);
    viewer.dispose();
  });

  it("getLocalCamera returns a plain, JSON-serialisable snapshot of the user's current camera", () => {
    const viewer = new ModelViewer(fakeContainer(), { createRenderer: fakeRenderer });
    viewer.setModel(offOriginMesh());
    userOrbits(viewer);

    const snapshot = viewer.getLocalCamera();

    expect(snapshot).toEqual({
      position: { x: 11, y: -2, z: 8 },
      target: { x: 2, y: 2, z: 2 },
      fov: 70,
    });
    // Plain data, not three.js objects, so it can be saved as page data.
    expect(snapshot.position).not.toBeInstanceOf(THREE.Vector3);
    expect(snapshot.target).not.toBeInstanceOf(THREE.Vector3);
    expect(JSON.parse(JSON.stringify(snapshot))).toEqual(snapshot);
    // A snapshot, not a live view: later movement does not change it.
    viewer.camera.position.set(0, 0, 50);
    expect(snapshot.position).toEqual({ x: 11, y: -2, z: 8 });
    viewer.dispose();
  });

  it("setLocalCamera restores position, target and fov, and the attached mode sees the restored target", () => {
    /** @type {any} */
    let ctx = null;
    const viewer = new ModelViewer(fakeContainer(), { createRenderer: fakeRenderer });
    viewer.setMode({ id: "spy", attach: (c) => ((ctx = c), { update() {}, detach() {} }) });
    viewer.setModel(offOriginMesh());

    viewer.setLocalCamera(VIEW_B);

    expectOnView(viewer, VIEW_B);
    expect(ctx.target).toBe(viewer.target);
    expect(ctx.target.toArray()).toEqual(toArr(VIEW_B.target));
    viewer.dispose();
  });

  it("getLocalCamera round-trips through setLocalCamera", () => {
    const viewer = new ModelViewer(fakeContainer(), { createRenderer: fakeRenderer });
    viewer.setModel(offOriginMesh());
    userOrbits(viewer);
    const snapshot = viewer.getLocalCamera();

    viewer.resetCamera();
    viewer.setLocalCamera(snapshot);

    expect(viewer.getLocalCamera()).toEqual(snapshot);
    viewer.dispose();
  });

  it("keeps a model far from a saved initial view inside the far clip plane", () => {
    const farView = { position: { x: 505, y: 3, z: -2 }, target: { x: 5, y: 3, z: -2 }, fov: 45 };
    const viewer = new ModelViewer(fakeContainer(), { createRenderer: fakeRenderer, initialView: farView });
    viewer.setModel(offOriginMesh());
    const distanceToFarSide = 500 + Math.sqrt(3);
    expect(viewer.camera.far).toBeGreaterThan(distanceToFarSide);
    expect(viewer.camera.far).toBeLessThan(distanceToFarSide * 10);
    viewer.dispose();
  });

  it("resets to the default camera when there is neither a model nor an initial view", () => {
    const viewer = new ModelViewer(fakeContainer(), { createRenderer: fakeRenderer });
    viewer.camera.position.set(9, 9, 9);
    viewer.resetCamera();
    const { position, target, fov } = viewer.getLocalCamera();
    expect(position).toEqual({ ...DEFAULT_CAMERA.position });
    expect(target).toEqual({ ...DEFAULT_CAMERA.target });
    expect(fov).toBe(DEFAULT_CAMERA.fov);
    viewer.dispose();
  });
});
