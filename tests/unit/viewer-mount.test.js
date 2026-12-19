import { afterEach, describe, expect, it, vi } from "vitest";
import { ModelViewer } from "../../src/core/viewer.js";

function fakeContainer(clientWidth = 400, clientHeight = 300) {
  const children = [];
  return { clientWidth, clientHeight, children, append: (el) => children.push(el) };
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

describe("ModelViewer.mount (viewer survives re-renders)", () => {
  const originalRO = globalThis.ResizeObserver;
  afterEach(() => {
    globalThis.ResizeObserver = originalRO;
  });

  it("moves the existing canvas into the new container without creating a new renderer", () => {
    const renderer = fakeRenderer();
    const createRenderer = vi.fn(() => renderer);
    const viewer = new ModelViewer(fakeContainer(), { createRenderer });
    const next = fakeContainer();

    viewer.mount(next);

    expect(next.children).toContain(renderer.domElement);
    expect(createRenderer).toHaveBeenCalledTimes(1);
    viewer.dispose();
  });

  it("keeps the local camera where the user left it", () => {
    const viewer = new ModelViewer(fakeContainer(), { createRenderer: fakeRenderer });
    viewer.camera.position.set(7, 8, 9); // user orbited locally

    viewer.mount(fakeContainer());

    expect(viewer.camera.position.toArray()).toEqual([7, 8, 9]);
    viewer.dispose();
  });

  it("resizes to the new container", () => {
    const renderer = fakeRenderer();
    const viewer = new ModelViewer(fakeContainer(400, 300), { createRenderer: () => renderer });

    viewer.mount(fakeContainer(800, 450));

    expect(renderer.setSize).toHaveBeenLastCalledWith(800, 450, false);
    expect(viewer.camera.aspect).toBeCloseTo(800 / 450);
    viewer.dispose();
  });

  it("re-points the resize observer at the new container", () => {
    const instances = [];
    globalThis.ResizeObserver = class {
      constructor() {
        this.observed = [];
        this.disconnected = false;
        instances.push(this);
      }
      observe(el) {
        this.observed.push(el);
      }
      unobserve(el) {
        this.observed = this.observed.filter((o) => o !== el);
      }
      disconnect() {
        this.disconnected = true;
        this.observed = [];
      }
    };
    const viewer = new ModelViewer(fakeContainer(), { createRenderer: fakeRenderer });
    const next = fakeContainer();

    viewer.mount(next);

    const active = instances.filter((ro) => !ro.disconnected && ro.observed.length > 0);
    expect(active.length).toBe(1);
    expect(active[0].observed).toEqual([next]);
    viewer.dispose();
  });

  it("does nothing and does not throw after dispose", () => {
    const renderer = fakeRenderer();
    const createRenderer = vi.fn(() => renderer);
    const viewer = new ModelViewer(fakeContainer(), { createRenderer });
    viewer.dispose();
    const next = fakeContainer();

    expect(() => viewer.mount(next)).not.toThrow();
    expect(next.children).toHaveLength(0);
    expect(createRenderer).toHaveBeenCalledTimes(1);
  });
});
