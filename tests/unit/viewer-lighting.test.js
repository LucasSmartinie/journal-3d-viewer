import { describe, expect, it, vi } from "vitest";
import { ModelViewer } from "../../src/core/viewer.js";

// Runs in node with the fake renderer: no WebGL, no Foundry globals.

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

/** A lighting preset that records how the viewer uses it and adds nothing to the scene. */
function fakePreset() {
  const handle = { dispose: vi.fn() };
  return { id: "fake", apply: vi.fn(() => handle), handle };
}

function lightsIn(scene) {
  const lights = [];
  scene.traverse((o) => {
    if (o.isLight) lights.push(o);
  });
  return lights;
}

describe("ModelViewer lighting", () => {
  it("applies the lighting preset once with the viewer's scene and renderer", () => {
    const preset = fakePreset();
    const viewer = new ModelViewer(fakeContainer(), { createRenderer: fakeRenderer, lighting: preset });

    expect(preset.apply).toHaveBeenCalledTimes(1);
    const [ctx] = preset.apply.mock.calls[0];
    expect(ctx.scene).toBe(viewer.scene);
    expect(ctx.renderer).toBe(viewer.renderer);
    viewer.dispose();
  });

  it("lights come only from the preset: the core adds no lights of its own", () => {
    const viewer = new ModelViewer(fakeContainer(), { createRenderer: fakeRenderer, lighting: fakePreset() });

    expect(lightsIn(viewer.scene)).toHaveLength(0);
    viewer.dispose();
  });

  it("disposes the lighting preset on viewer.dispose(), only once", () => {
    const preset = fakePreset();
    const viewer = new ModelViewer(fakeContainer(), { createRenderer: fakeRenderer, lighting: preset });
    expect(preset.handle.dispose).not.toHaveBeenCalled();

    viewer.dispose();
    viewer.dispose();

    expect(preset.handle.dispose).toHaveBeenCalledTimes(1);
  });

  it("construction without a lighting option adds no lights and does not throw", () => {
    let viewer;
    expect(() => {
      viewer = new ModelViewer(fakeContainer(), { createRenderer: fakeRenderer });
    }).not.toThrow();
    expect(lightsIn(viewer.scene)).toHaveLength(0);
    expect(() => viewer.dispose()).not.toThrow();
  });

  it("setLighting(preset) disposes the current preset and applies the new one on the same scene", () => {
    const first = fakePreset();
    const second = fakePreset();
    const viewer = new ModelViewer(fakeContainer(), { createRenderer: fakeRenderer, lighting: first });

    viewer.setLighting(second);

    expect(first.handle.dispose).toHaveBeenCalledTimes(1);
    expect(second.apply).toHaveBeenCalledTimes(1);
    expect(second.apply.mock.calls[0][0].scene).toBe(viewer.scene);
    viewer.dispose();
    expect(second.handle.dispose).toHaveBeenCalledTimes(1);
    expect(first.handle.dispose).toHaveBeenCalledTimes(1);
  });

  it("setLighting(null) removes the current preset and leaves no lights", () => {
    const first = fakePreset();
    const viewer = new ModelViewer(fakeContainer(), { createRenderer: fakeRenderer, lighting: first });

    viewer.setLighting(null);

    expect(first.handle.dispose).toHaveBeenCalledTimes(1);
    expect(lightsIn(viewer.scene)).toHaveLength(0);
    expect(() => viewer.dispose()).not.toThrow();
  });

  it("setLighting does not move the local camera", () => {
    const viewer = new ModelViewer(fakeContainer(), { createRenderer: fakeRenderer, lighting: fakePreset() });
    viewer.setLocalCamera({ position: { x: 4, y: 5, z: 6 }, target: { x: 1, y: 0, z: 0 }, fov: 30 });
    const before = viewer.getLocalCamera();

    viewer.setLighting(fakePreset());

    expect(viewer.getLocalCamera()).toEqual(before);
    viewer.dispose();
  });

  it("setLighting after dispose applies nothing", () => {
    const viewer = new ModelViewer(fakeContainer(), { createRenderer: fakeRenderer, lighting: fakePreset() });
    viewer.dispose();
    const late = fakePreset();

    viewer.setLighting(late);

    expect(late.apply).not.toHaveBeenCalled();
  });
});
