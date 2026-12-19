import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as THREE from "three";
import { ModelViewer } from "../../src/core/viewer.js";

// Ticket F2-12: the viewer follows the window of its container (Foundry's detachWindow moves the
// same element into another browser window). Fake windows stand in for the real ones.

function fakeObserverClass() {
  const instances = [];
  class FakeObserver {
    constructor(callback) {
      this.callback = callback;
      this.observe = vi.fn();
      this.unobserve = vi.fn();
      this.disconnect = vi.fn();
      instances.push(this);
    }
  }
  return { FakeObserver, instances };
}

function fakeWindow(frameId, devicePixelRatio = 1) {
  const ro = fakeObserverClass();
  const io = fakeObserverClass();
  return {
    requestAnimationFrame: vi.fn(() => frameId),
    cancelAnimationFrame: vi.fn(),
    ResizeObserver: ro.FakeObserver,
    IntersectionObserver: io.FakeObserver,
    devicePixelRatio,
    resizeObservers: ro.instances,
    intersectionObservers: io.instances,
  };
}

function fakeContainer(win, clientWidth = 400, clientHeight = 300) {
  const children = [];
  const container = { clientWidth, clientHeight, children, append: (el) => children.push(el) };
  if (win) container.ownerDocument = { defaultView: win };
  return container;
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

/** Global stand-ins that must never be used while the container has its own window. */
let globals;
beforeEach(() => {
  const ro = fakeObserverClass();
  const io = fakeObserverClass();
  globals = {
    requestAnimationFrame: vi.fn(() => 999),
    cancelAnimationFrame: vi.fn(),
    ResizeObserver: ro.FakeObserver,
    IntersectionObserver: io.FakeObserver,
    resizeObservers: ro.instances,
    intersectionObservers: io.instances,
  };
  vi.stubGlobal("requestAnimationFrame", globals.requestAnimationFrame);
  vi.stubGlobal("cancelAnimationFrame", globals.cancelAnimationFrame);
  vi.stubGlobal("ResizeObserver", globals.ResizeObserver);
  vi.stubGlobal("IntersectionObserver", globals.IntersectionObserver);
  vi.stubGlobal("devicePixelRatio", 1);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function expectGlobalsUnused() {
  expect(globals.requestAnimationFrame).not.toHaveBeenCalled();
  expect(globals.cancelAnimationFrame).not.toHaveBeenCalled();
  expect(globals.resizeObservers).toHaveLength(0);
  expect(globals.intersectionObservers).toHaveLength(0);
}

const camera = { position: { x: 4, y: 5, z: 6 }, target: { x: 1, y: 0, z: -1 }, fov: 40 };

/** Viewer in window A with a model and a local camera, as a user would leave it. */
function viewerInWindowA() {
  const A = fakeWindow(11, 3);
  const renderer = fakeRenderer();
  const container = fakeContainer(A);
  const viewer = new ModelViewer(container, { createRenderer: () => renderer });
  const model = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial());
  viewer.setModel(model);
  viewer.setLocalCamera(camera);
  return { A, renderer, container, viewer, model };
}

function expectRebuiltInWindowB({ A, B, viewer, model, target }) {
  // Window A is let go.
  for (const o of [...A.resizeObservers, ...A.intersectionObservers]) {
    expect(o.disconnect).toHaveBeenCalled();
  }
  expect(A.cancelAnimationFrame).toHaveBeenCalledWith(11);
  // Window B takes over.
  expect(B.resizeObservers).toHaveLength(1);
  expect(B.intersectionObservers).toHaveLength(1);
  expect(B.resizeObservers[0].observe).toHaveBeenCalledWith(target);
  expect(B.intersectionObservers[0].observe).toHaveBeenCalledWith(target);
  expect(B.requestAnimationFrame).toHaveBeenCalledTimes(1);
  expect(B.requestAnimationFrame).toHaveBeenCalledWith(expect.any(Function));
  // Same model, same local camera: nothing reloaded or moved.
  expect(viewer.pivot.children).toEqual([model]);
  expect(viewer.getLocalCamera()).toEqual(camera);
}

describe("ModelViewer in the window of its container (detached windows)", () => {
  it("uses requestAnimationFrame, observers and devicePixelRatio of the container's window", () => {
    const A = fakeWindow(11, 3);
    const renderer = fakeRenderer();
    const container = fakeContainer(A);

    const viewer = new ModelViewer(container, { createRenderer: () => renderer });

    expect(A.requestAnimationFrame).toHaveBeenCalledTimes(1);
    expect(A.resizeObservers).toHaveLength(1);
    expect(A.intersectionObservers).toHaveLength(1);
    expect(A.resizeObservers[0].observe).toHaveBeenCalledWith(container);
    expect(A.intersectionObservers[0].observe).toHaveBeenCalledWith(container);
    expect(renderer.setPixelRatio).toHaveBeenCalledWith(2); // min(3, 2)
    expectGlobalsUnused();
    viewer.dispose();
  });

  it("mount() into a container of another window rebuilds the loop and observers there, keeping model and local camera", () => {
    const { A, viewer, model } = viewerInWindowA();
    const B = fakeWindow(22);
    const target = fakeContainer(B);

    viewer.mount(target);

    expectRebuiltInWindowB({ A, B, viewer, model, target });
    expect(A.requestAnimationFrame).toHaveBeenCalledTimes(1); // only the constructor's frame
    expectGlobalsUnused();
    viewer.dispose();
  });

  it("mount() into another container of the same window keeps the observers and the loop", () => {
    const { A, container, viewer } = viewerInWindowA();
    const next = fakeContainer(A);

    viewer.mount(next);

    expect(A.resizeObservers).toHaveLength(1);
    expect(A.intersectionObservers).toHaveLength(1);
    for (const o of [A.resizeObservers[0], A.intersectionObservers[0]]) {
      expect(o.unobserve).toHaveBeenCalledWith(container);
      expect(o.observe).toHaveBeenLastCalledWith(next);
      expect(o.disconnect).not.toHaveBeenCalled();
    }
    expect(A.cancelAnimationFrame).not.toHaveBeenCalled();
    expect(A.requestAnimationFrame).toHaveBeenCalledTimes(1);
    expectGlobalsUnused();
    viewer.dispose();
  });

  it("syncWindow() rebinds when the same container moved to another window, and is a no-op otherwise", () => {
    const { A, container, viewer, model } = viewerInWindowA();
    const B = fakeWindow(22);

    expect(viewer.syncWindow()).toBe(false); // still in window A
    expect(A.cancelAnimationFrame).not.toHaveBeenCalled();

    container.ownerDocument = { defaultView: B }; // adoptNode into the detached window
    expect(viewer.syncWindow()).toBe(true);
    expectRebuiltInWindowB({ A, B, viewer, model, target: container });

    expect(viewer.syncWindow()).toBe(false);
    expect(B.resizeObservers).toHaveLength(1);
    expect(B.intersectionObservers).toHaveLength(1);
    expect(B.requestAnimationFrame).toHaveBeenCalledTimes(1);
    expect(B.cancelAnimationFrame).not.toHaveBeenCalled();
    expect(B.resizeObservers[0].disconnect).not.toHaveBeenCalled();
    expectGlobalsUnused();
    viewer.dispose();
  });

  it("after dispose, syncWindow() does nothing; dispose cancels the frame in the current window", () => {
    const { A, container, viewer } = viewerInWindowA();
    const B = fakeWindow(22);
    container.ownerDocument = { defaultView: B };
    viewer.syncWindow();
    const aCancels = A.cancelAnimationFrame.mock.calls.length;

    viewer.dispose();

    expect(B.cancelAnimationFrame).toHaveBeenCalledWith(22);
    expect(A.cancelAnimationFrame).toHaveBeenCalledTimes(aCancels);
    expect(B.resizeObservers[0].disconnect).toHaveBeenCalled();
    expect(B.intersectionObservers[0].disconnect).toHaveBeenCalled();

    const C = fakeWindow(33);
    container.ownerDocument = { defaultView: C };
    expect(viewer.syncWindow()).toBe(false);
    expect(C.requestAnimationFrame).not.toHaveBeenCalled();
    expect(C.resizeObservers).toHaveLength(0);
    expect(C.intersectionObservers).toHaveLength(0);
    expectGlobalsUnused();
  });

  it("falls back to globalThis when the container has no ownerDocument", () => {
    const renderer = fakeRenderer();
    vi.stubGlobal("devicePixelRatio", 1.5);
    const container = fakeContainer(null);

    const viewer = new ModelViewer(container, { createRenderer: () => renderer });

    expect(globals.requestAnimationFrame).toHaveBeenCalledTimes(1);
    expect(globals.resizeObservers).toHaveLength(1);
    expect(globals.intersectionObservers).toHaveLength(1);
    expect(globals.resizeObservers[0].observe).toHaveBeenCalledWith(container);
    expect(renderer.setPixelRatio).toHaveBeenCalledWith(1.5);
    viewer.dispose();
    expect(globals.cancelAnimationFrame).toHaveBeenCalledWith(999);
  });
  it("follows the container into another window on the next frame, without being told", () => {
    const { A, container, viewer, model } = viewerInWindowA();
    const B = fakeWindow(22);
    const tick = A.requestAnimationFrame.mock.calls[0][0];
    container.ownerDocument = { defaultView: B }; // the journal re-rendered inside a detached window

    tick(16);

    expectRebuiltInWindowB({ A, B, viewer, model, target: container });
    expect(viewer.syncWindow()).toBe(false);
    viewer.dispose();
  });
});
