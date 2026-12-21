import { describe, expect, it, vi } from "vitest";
import { ModelViewer } from "../../src/core/viewer.js";

/*
 * Ticket 14: when the browser drops the WebGL context, the viewer tells its host through the
 * `onContextLost` option, so the page shows "O navegador descarregou o modelo 3D..." with "Recarregar"
 * instead of a black canvas. The viewer's own dispose() forces a context loss to free WebGL; that one
 * is not a browser drop and must not be reported.
 */

function fakeContainer() {
  const children = [];
  return { clientWidth: 400, clientHeight: 300, children, append: (el) => children.push(el) };
}

/** Canvas with a working listener table, so the test can fire "webglcontextlost". */
function fakeCanvas() {
  /** @type {Map<string, Set<Function>>} */
  const listeners = new Map();
  return {
    style: {},
    remove: vi.fn(),
    ownerDocument: { addEventListener: vi.fn(), removeEventListener: vi.fn() },
    addEventListener: vi.fn((type, fn) => {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type).add(fn);
    }),
    removeEventListener: vi.fn((type, fn) => listeners.get(type)?.delete(fn)),
    fire(type) {
      const event = { type, preventDefault: vi.fn() };
      for (const fn of [...(listeners.get(type) ?? [])]) fn(event);
      return event;
    },
  };
}

function fakeRenderer() {
  const domElement = fakeCanvas();
  return {
    domElement,
    setPixelRatio: vi.fn(),
    setClearColor: vi.fn(),
    setSize: vi.fn(),
    render: vi.fn(),
    dispose: vi.fn(),
    // Like a real browser: forcing the loss fires the event on the canvas.
    forceContextLoss: vi.fn(() => domElement.fire("webglcontextlost")),
  };
}

describe("ModelViewer: lost WebGL context", () => {
  it("reports a context the browser dropped through onContextLost", () => {
    const renderer = fakeRenderer();
    const onContextLost = vi.fn();
    const viewer = new ModelViewer(fakeContainer(), { createRenderer: () => renderer, onContextLost });

    renderer.domElement.fire("webglcontextlost");

    expect(onContextLost).toHaveBeenCalledTimes(1);
    viewer.dispose();
  });

  it("does not report the context loss its own dispose() forces", () => {
    const renderer = fakeRenderer();
    const onContextLost = vi.fn();
    const viewer = new ModelViewer(fakeContainer(), { createRenderer: () => renderer, onContextLost });

    viewer.dispose();
    renderer.domElement.fire("webglcontextlost");

    expect(renderer.forceContextLoss).toHaveBeenCalledTimes(1);
    expect(onContextLost).not.toHaveBeenCalled();
  });

  it("does not force a context loss on dispose() when the browser already dropped the context", () => {
    // Forcing it again makes three warn "WEBGL_lose_context extension not supported" (seen in Foundry on Recarregar).
    const renderer = fakeRenderer();
    const viewer = new ModelViewer(fakeContainer(), {
      createRenderer: () => renderer,
      onContextLost: vi.fn(),
    });

    renderer.domElement.fire("webglcontextlost");
    viewer.dispose();

    expect(renderer.forceContextLoss).not.toHaveBeenCalled();
    expect(renderer.dispose).toHaveBeenCalledTimes(1);
  });

  it("works without onContextLost", () => {
    const renderer = fakeRenderer();
    const viewer = new ModelViewer(fakeContainer(), { createRenderer: () => renderer });
    expect(() => renderer.domElement.fire("webglcontextlost")).not.toThrow();
    viewer.dispose();
  });

  it("keeps the local camera snapshot readable after the context is lost, for Recarregar", () => {
    const renderer = fakeRenderer();
    const viewer = new ModelViewer(fakeContainer(), {
      createRenderer: () => renderer,
      onContextLost: vi.fn(),
    });
    viewer.camera.position.set(4, 5, 6); // user orbited locally

    renderer.domElement.fire("webglcontextlost");

    expect(viewer.getLocalCamera().position).toEqual({ x: 4, y: 5, z: 6 });
    viewer.dispose();
  });
});

describe("ModelViewer: render loop after a lost WebGL context", () => {
  it("stops calling renderer.render once the browser drops the context", () => {
    /** @type {Function[]} */
    const frames = [];
    vi.stubGlobal("requestAnimationFrame", (fn) => frames.push(fn));
    vi.stubGlobal("cancelAnimationFrame", vi.fn());
    const runFrame = (t) => {
      const fn = frames.shift();
      fn?.(t);
    };
    try {
      const renderer = fakeRenderer();
      const viewer = new ModelViewer(fakeContainer(), {
        createRenderer: () => renderer,
        onContextLost: vi.fn(),
      });
      // The first resize draws once on its own; count only what the loop draws.
      renderer.render.mockClear();
      runFrame(16);
      expect(renderer.render).toHaveBeenCalledTimes(1); // the loop is reached in this setup

      renderer.domElement.fire("webglcontextlost");
      renderer.render.mockClear();
      runFrame(32);
      runFrame(48);

      expect(renderer.render).not.toHaveBeenCalled();
      viewer.dispose();
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
