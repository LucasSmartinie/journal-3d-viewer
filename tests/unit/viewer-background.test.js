import { afterEach, describe, expect, it, vi } from "vitest";

// The default renderer path builds a THREE.WebGLRenderer, which cannot run in node. Replace only that
// class so the test can see the options the viewer passes to it (alpha) and the clear colour it sets.
const created = [];
vi.mock("three", async (importOriginal) => {
  const actual = await importOriginal();
  const WebGLRenderer = vi.fn(function (params) {
    const listeners = { addEventListener: vi.fn(), removeEventListener: vi.fn() };
    const renderer = {
      params,
      domElement: { ...listeners, ownerDocument: { ...listeners }, style: {}, remove: vi.fn() },
      setPixelRatio: vi.fn(),
      setClearColor: vi.fn(),
      setSize: vi.fn(),
      render: vi.fn(),
      dispose: vi.fn(),
      forceContextLoss: vi.fn(),
    };
    created.push(renderer);
    return renderer;
  });
  return { ...actual, WebGLRenderer };
});

const { ModelViewer } = await import("../../src/core/viewer.js");

function fakeContainer() {
  const children = [];
  return { clientWidth: 400, clientHeight: 300, children, append: (el) => children.push(el) };
}

/** Lighting is not under test here; keep it out of the way. */
const noLighting = { id: "none", apply: () => ({ dispose() {} }) };

afterEach(() => {
  created.length = 0;
});

describe("ModelViewer background", () => {
  it.each([
    ["absent", {}],
    ["empty string", { background: "" }],
  ])(
    "background %s: renderer is created with alpha and no clear colour is set (transparent canvas)",
    (_label, extra) => {
      const viewer = new ModelViewer(fakeContainer(), { lighting: noLighting, ...extra });

      expect(created).toHaveLength(1);
      expect(created[0].params).toMatchObject({ alpha: true });
      expect(created[0].setClearColor).not.toHaveBeenCalled();
      viewer.dispose();
    },
  );

  it("a background colour is set as an opaque clear colour", () => {
    const viewer = new ModelViewer(fakeContainer(), { lighting: noLighting, background: "#123456" });

    expect(created).toHaveLength(1);
    expect(created[0].setClearColor).toHaveBeenCalledWith("#123456", 1);
    viewer.dispose();
  });

  it("the renderer is created with alpha even with a background colour, so the colour can be removed later", () => {
    const viewer = new ModelViewer(fakeContainer(), { lighting: noLighting, background: "#123456" });

    expect(created[0].params).toMatchObject({ alpha: true });
    viewer.dispose();
  });

  it("setBackground(colour) on an open viewer sets an opaque clear colour", () => {
    const viewer = new ModelViewer(fakeContainer(), { lighting: noLighting });

    viewer.setBackground("#abcdef");

    expect(created[0].setClearColor).toHaveBeenLastCalledWith("#abcdef", 1);
    viewer.dispose();
  });

  it("setBackground('') makes the canvas transparent again", () => {
    const viewer = new ModelViewer(fakeContainer(), { lighting: noLighting, background: "#123456" });

    viewer.setBackground("");

    expect(created[0].setClearColor).toHaveBeenLastCalledWith(0x000000, 0);
    viewer.dispose();
  });

  it("setBackground does not move the local camera or rebuild the renderer", () => {
    const viewer = new ModelViewer(fakeContainer(), { lighting: noLighting });
    viewer.setLocalCamera({ position: { x: 4, y: 5, z: 6 }, target: { x: 1, y: 0, z: 0 }, fov: 30 });
    const before = viewer.getLocalCamera();

    viewer.setBackground("#101010");

    expect(viewer.getLocalCamera()).toEqual(before);
    expect(created).toHaveLength(1);
    viewer.dispose();
  });

  it("setBackground after dispose does nothing", () => {
    const viewer = new ModelViewer(fakeContainer(), { lighting: noLighting });
    viewer.dispose();
    const calls = created[0].setClearColor.mock.calls.length;

    viewer.setBackground("#101010");

    expect(created[0].setClearColor.mock.calls.length).toBe(calls);
  });
});
