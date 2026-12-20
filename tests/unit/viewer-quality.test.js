import { afterEach, describe, expect, it, vi } from "vitest";

// Replace only WebGLRenderer so the test sees the options the viewer creates it with.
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

const noLighting = { id: "none", apply: () => ({ dispose() {} }) };

afterEach(() => {
  created.length = 0;
  delete globalThis.devicePixelRatio;
});

describe("ModelViewer render quality options", () => {
  it("defaults: antialiasing on and pixel ratio capped at 2", () => {
    globalThis.devicePixelRatio = 3;
    const viewer = new ModelViewer(fakeContainer(), { lighting: noLighting });

    expect(created[0].params).toMatchObject({ antialias: true });
    expect(created[0].setPixelRatio).toHaveBeenCalledWith(2);
    viewer.dispose();
  });

  it("antialias: false and maxPixelRatio: 1 reach the renderer", () => {
    globalThis.devicePixelRatio = 3;
    const viewer = new ModelViewer(fakeContainer(), {
      lighting: noLighting,
      antialias: false,
      maxPixelRatio: 1,
    });

    expect(created[0].params).toMatchObject({ antialias: false });
    expect(created[0].setPixelRatio).toHaveBeenCalledWith(1);
    viewer.dispose();
  });

  it("a screen with a lower density than the cap keeps its own density", () => {
    globalThis.devicePixelRatio = 1.5;
    const viewer = new ModelViewer(fakeContainer(), { lighting: noLighting, maxPixelRatio: 2 });

    expect(created[0].setPixelRatio).toHaveBeenCalledWith(1.5);
    viewer.dispose();
  });
});
