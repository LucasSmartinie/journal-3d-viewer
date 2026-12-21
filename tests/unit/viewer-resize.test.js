import { afterEach, describe, expect, it, vi } from "vitest";

// Replace only WebGLRenderer so the test sees when the viewer resizes and draws.
const created = [];
vi.mock("three", async (importOriginal) => {
  const actual = await importOriginal();
  const WebGLRenderer = vi.fn(function () {
    const listeners = { addEventListener: vi.fn(), removeEventListener: vi.fn() };
    let ratio = 1;
    const renderer = {
      domElement: { ...listeners, ownerDocument: { ...listeners }, style: {}, remove: vi.fn() },
      setPixelRatio: vi.fn((value) => {
        ratio = value;
      }),
      getPixelRatio: () => ratio,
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
});

describe("ModelViewer resize", () => {
  it("draws again right after a new size, so the cleared canvas is never painted empty", () => {
    const container = fakeContainer();
    const viewer = new ModelViewer(container, { lighting: noLighting });
    const renderer = created[0];
    renderer.render.mockClear();

    container.clientWidth = 640;
    viewer.resize();

    expect(renderer.setSize).toHaveBeenLastCalledWith(640, 300, false);
    expect(renderer.render).toHaveBeenCalledTimes(1);
    expect(viewer.camera.aspect).toBeCloseTo(640 / 300);
    viewer.dispose();
  });

  it("leaves the canvas alone when the size did not change", () => {
    const viewer = new ModelViewer(fakeContainer(), { lighting: noLighting });
    const renderer = created[0];
    renderer.setSize.mockClear();
    renderer.render.mockClear();

    viewer.resize();

    expect(renderer.setSize).not.toHaveBeenCalled();
    expect(renderer.render).not.toHaveBeenCalled();
    viewer.dispose();
  });

  it("does not draw while hidden, after the context was lost or once disposed", () => {
    const container = fakeContainer();
    const viewer = new ModelViewer(container, { lighting: noLighting });
    const renderer = created[0];
    renderer.render.mockClear();

    viewer.visible = false;
    container.clientWidth = 500;
    viewer.resize();
    viewer.visible = true;
    viewer.contextLost = true;
    container.clientWidth = 520;
    viewer.resize();
    expect(renderer.render).not.toHaveBeenCalled();

    viewer.dispose();
    renderer.setSize.mockClear();
    container.clientWidth = 540;
    viewer.resize();
    expect(renderer.setSize).not.toHaveBeenCalled();
  });
});
