import { describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import { ModelViewer } from "../../src/core/viewer.js";

function fakeContainer() {
  const children = [];
  return { clientWidth: 400, clientHeight: 300, children, append: (el) => children.push(el) };
}

function fakeRenderer() {
  return {
    domElement: { remove: vi.fn() },
    setPixelRatio: vi.fn(),
    setClearColor: vi.fn(),
    setSize: vi.fn(),
    render: vi.fn(),
    dispose: vi.fn(),
    forceContextLoss: vi.fn(),
  };
}

describe("ModelViewer", () => {
  it("starts on the GM camera and resets to it after the user moves", () => {
    const initialCamera = { position: { x: 1, y: 2, z: 3 }, target: { x: 0, y: 0, z: 0 }, fov: 50 };
    const viewer = new ModelViewer(fakeContainer(), { createRenderer: fakeRenderer, initialCamera });
    expect(viewer.camera.position.toArray()).toEqual([1, 2, 3]);

    viewer.camera.position.set(9, 9, 9); // user orbits locally
    viewer.resetCamera();
    expect(viewer.camera.position.toArray()).toEqual([1, 2, 3]);
    viewer.dispose();
  });

  it("auto-frames a model when there is no initial view", () => {
    const viewer = new ModelViewer(fakeContainer(), { createRenderer: fakeRenderer });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), new THREE.MeshBasicMaterial());
    viewer.setModel(mesh); // no initial view: automatic framing
    expect(viewer.camera.position.length()).toBeGreaterThan(8);
    viewer.dispose();
  });

  it("releases the WebGL context and detaches the mode on dispose", () => {
    const renderer = fakeRenderer();
    const viewer = new ModelViewer(fakeContainer(), { createRenderer: () => renderer });
    const detach = vi.fn();
    viewer.setMode({ id: "test", attach: () => ({ update: vi.fn(), detach }) });
    viewer.dispose();
    viewer.dispose(); // safe to call twice
    expect(detach).toHaveBeenCalledTimes(1);
    expect(renderer.dispose).toHaveBeenCalledTimes(1);
    expect(renderer.forceContextLoss).toHaveBeenCalledTimes(1);
    expect(renderer.domElement.remove).toHaveBeenCalledTimes(1);
  });
});
