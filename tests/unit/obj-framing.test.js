import { describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { ModelViewer } from "../../src/core/viewer.js";

// F2 ticket 10: automatic framing with OBJ models parsed in memory (tiny, huge, off the origin).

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

/** OBJ text of an axis-aligned cube (no normals) with the given centre and edge size. */
function cubeObjText([cx, cy, cz], size) {
  const h = size / 2;
  const lines = [];
  for (const [x, y, z] of [
    [-1, -1, -1],
    [1, -1, -1],
    [1, 1, -1],
    [-1, 1, -1],
    [-1, -1, 1],
    [1, -1, 1],
    [1, 1, 1],
    [-1, 1, 1],
  ]) {
    lines.push(`v ${cx + x * h} ${cy + y * h} ${cz + z * h}`);
  }
  lines.push("f 1 2 3 4", "f 5 8 7 6", "f 1 5 6 2", "f 2 6 7 3", "f 3 7 8 4", "f 5 1 4 8");
  return lines.join("\n");
}

/** Eight corners of a Box3. */
function corners(box) {
  const out = [];
  for (const x of [box.min.x, box.max.x]) {
    for (const y of [box.min.y, box.max.y]) {
      for (const z of [box.min.z, box.max.z]) out.push(new THREE.Vector3(x, y, z));
    }
  }
  return out;
}

describe("automatic framing with OBJ in memory", () => {
  it.each([
    ["tiny (0.001 units)", [0, 0, 0], 0.001],
    ["huge (10000 units)", [0, 0, 0], 10000],
    ["off the origin (500, 20, -300)", [500, 20, -300], 10],
  ])("frames a %s OBJ: target at the box centre, whole box in view", (_name, centre, size) => {
    const object = new OBJLoader().parse(cubeObjText(centre, size));
    const viewer = new ModelViewer(fakeContainer(), { createRenderer: fakeRenderer });

    viewer.setModel(object); // no initial view: automatic framing

    const box = new THREE.Box3().setFromObject(object);
    const expected = box.getCenter(new THREE.Vector3());
    const tolerance = Math.max(size * 1e-6, 1e-9);
    expect(Math.abs(viewer.target.x - expected.x)).toBeLessThanOrEqual(tolerance);
    expect(Math.abs(viewer.target.y - expected.y)).toBeLessThanOrEqual(tolerance);
    expect(Math.abs(viewer.target.z - expected.z)).toBeLessThanOrEqual(tolerance);
    expect(expected.toArray().map((v, i) => Math.abs(v - centre[i]) <= tolerance)).toEqual([
      true,
      true,
      true,
    ]);

    const camera = viewer.camera;
    camera.updateMatrixWorld();
    camera.updateProjectionMatrix();
    const distance = camera.position.distanceTo(viewer.target);
    expect(camera.near).toBeLessThan(distance);
    expect(distance).toBeLessThan(camera.far);

    const frustum = new THREE.Frustum().setFromProjectionMatrix(
      new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    );
    for (const corner of corners(box)) {
      expect(frustum.containsPoint(corner), `corner ${corner.toArray().join(",")}`).toBe(true);
    }
    viewer.dispose();
  });
});
