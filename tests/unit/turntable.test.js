import { describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { ModelViewer } from "../../src/core/viewer.js";
import { resolveModeOptions } from "../../src/core/mode-options.js";
import { nextTurntableAngle, turntableMode } from "../../src/modes/turntable.js";
import { orbitMode } from "../../src/modes/orbit.js";

describe("nextTurntableAngle", () => {
  it("advances by speed * delta, in radians", () => {
    expect(nextTurntableAngle(0, 1, 90)).toBeCloseTo(Math.PI / 2);
    expect(nextTurntableAngle(0, 0.5, -180)).toBeCloseTo(-Math.PI / 2);
  });
  it("wraps around a full turn", () => {
    expect(nextTurntableAngle(Math.PI * 2 - 0.1, 1, 180 / Math.PI)).toBeCloseTo(0.9);
  });
});

// ---------------------------------------------------------------------------------------------
// Fake renderer / DOM (same pattern as mode-target.test.js): no WebGL in node.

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

/** A real viewer with the turntable attached, options resolved the way the sheet does it. */
function viewerWithTurntable(rawOptions) {
  const viewer = new ModelViewer(fakeContainer(), { createRenderer: fakeRenderer });
  viewer.setMode(turntableMode, resolveModeOptions(turntableMode.options, rawOptions));
  return viewer;
}

function rotation(viewer) {
  const { x, y, z } = viewer.pivot.rotation;
  return { x, y, z };
}

const load = (lang) => JSON.parse(readFileSync(new URL(`../../lang/${lang}.json`, import.meta.url), "utf8"));
const en = load("en");
const ptBR = load("pt-BR");

/** Value at a dotted path, walking nested objects (Foundry merges both shapes). */
function lookup(obj, path) {
  return path
    .split(".")
    .reduce((node, part) => (node && typeof node === "object" ? node[part] : undefined), obj);
}

// ---------------------------------------------------------------------------------------------

describe("turntable declares its label and four options", () => {
  it("declares the label key and speed, direction, axis, allowDrag in order with the agreed defaults", () => {
    expect(turntableMode.label).toBe("JOURNAL3D.Mode.Turntable.Label");
    const options = turntableMode.options;
    expect(Array.isArray(options)).toBe(true);
    expect(options.map((o) => o.key)).toEqual(["speed", "direction", "axis", "allowDrag"]);

    const [speed, direction, axis, allowDrag] = options;
    expect(speed).toMatchObject({ type: "number", default: 30, min: 0, max: 180, step: 5 });
    expect(direction).toMatchObject({ type: "choice", default: "ccw" });
    expect(direction.choices.map((c) => c.value)).toEqual(["ccw", "cw"]);
    expect(axis).toMatchObject({ type: "choice", default: "y" });
    expect(axis.choices.map((c) => c.value)).toEqual(["y", "x", "z"]);
    expect(allowDrag).toMatchObject({ type: "boolean", default: true });

    for (const option of options) {
      expect(option.label, option.key).toMatch(/^JOURNAL3D\.Mode\.Turntable\./);
    }
  });

  it("has every turntable translation key (labels, hints, choices) in en and pt-BR", () => {
    const keys = [turntableMode.label];
    for (const option of turntableMode.options ?? []) {
      keys.push(option.label);
      if (option.hint) keys.push(option.hint);
      for (const choice of option.choices ?? []) keys.push(choice.label);
    }
    expect(keys.length).toBeGreaterThan(1);
    for (const key of keys) {
      expect(typeof key, `${key} is a string`).toBe("string");
      expect(typeof lookup(en, key), `en: ${key}`).toBe("string");
      expect(typeof lookup(ptBR, key), `pt-BR: ${key}`).toBe("string");
    }
  });

  it("resolves empty saved options to the defaults", () => {
    expect(resolveModeOptions(turntableMode.options, {})).toEqual({
      speed: 30,
      direction: "ccw",
      axis: "y",
      allowDrag: true,
    });
  });
});

describe("turntable spins the pivot on the chosen axis and direction", () => {
  it("axis y, ccw: spins counter-clockwise (positive) around y only", () => {
    const viewer = viewerWithTurntable({ speed: 90, direction: "ccw", axis: "y" });
    viewer.mode.update(1);
    const r = rotation(viewer);
    expect(r.y).toBeCloseTo(Math.PI / 2);
    expect(r.x).toBeCloseTo(0);
    expect(r.z).toBeCloseTo(0);
    viewer.dispose();
  });

  it("axis y, cw: spins clockwise (negative) around y", () => {
    const viewer = viewerWithTurntable({ speed: 90, direction: "cw", axis: "y" });
    viewer.mode.update(1);
    const r = rotation(viewer);
    expect(r.y).toBeCloseTo(-Math.PI / 2);
    expect(r.x).toBeCloseTo(0);
    expect(r.z).toBeCloseTo(0);
    viewer.dispose();
  });

  it("axis x: only rotation.x changes", () => {
    const viewer = viewerWithTurntable({ speed: 90, direction: "ccw", axis: "x" });
    viewer.mode.update(1);
    const r = rotation(viewer);
    expect(r.x).toBeCloseTo(Math.PI / 2);
    expect(r.y).toBeCloseTo(0);
    expect(r.z).toBeCloseTo(0);
    viewer.dispose();
  });

  it("axis z: only rotation.z changes", () => {
    const viewer = viewerWithTurntable({ speed: 90, direction: "ccw", axis: "z" });
    viewer.mode.update(1);
    const r = rotation(viewer);
    expect(r.z).toBeCloseTo(Math.PI / 2);
    expect(r.x).toBeCloseTo(0);
    expect(r.y).toBeCloseTo(0);
    viewer.dispose();
  });

  it("speed 0 stops the spin", () => {
    const viewer = viewerWithTurntable({ speed: 0 });
    viewer.mode.update(1);
    const r = rotation(viewer);
    expect(r.x).toBeCloseTo(0);
    expect(r.y).toBeCloseTo(0);
    expect(r.z).toBeCloseTo(0);
    viewer.dispose();
  });

  it("old pages without options (setMode with {}) still spin at 30 deg/s counter-clockwise around y", () => {
    const viewer = new ModelViewer(fakeContainer(), { createRenderer: fakeRenderer });
    viewer.setMode(turntableMode, {});
    viewer.mode.update(1);
    const r = rotation(viewer);
    expect(r.y).toBeCloseTo(Math.PI / 6);
    expect(r.x).toBeCloseTo(0);
    expect(r.z).toBeCloseTo(0);
    viewer.dispose();
  });
});

describe("turntable always has orbit controls: wheel zoom, no pan, mouse rotation only with allowDrag", () => {
  it("with allowDrag false: controls exist, rotation off, zoom on, pan off", () => {
    const viewer = viewerWithTurntable({ allowDrag: false });
    const { controls } = viewer.mode;
    expect(controls).toBeTruthy();
    expect(controls.enableRotate).toBe(false);
    expect(controls.enableZoom).toBe(true);
    expect(controls.enablePan).toBe(false);
    viewer.dispose();
  });

  it("with allowDrag true: rotation on, zoom on, pan off", () => {
    const viewer = viewerWithTurntable({ allowDrag: true });
    const { controls } = viewer.mode;
    expect(controls).toBeTruthy();
    expect(controls.enableRotate).toBe(true);
    expect(controls.enableZoom).toBe(true);
    expect(controls.enablePan).toBe(false);
    viewer.dispose();
  });
});

describe("turntable pauses while dragging and resumes from the current angle", () => {
  it("does not spin between start and end, then advances from where it was", () => {
    const viewer = viewerWithTurntable({ speed: 30, allowDrag: true });
    const { controls } = viewer.mode;
    expect(controls).toBeTruthy();

    viewer.mode.update(1);
    const before = viewer.pivot.rotation.y;
    expect(before).toBeCloseTo(Math.PI / 6);

    controls.dispatchEvent({ type: "start" });
    viewer.mode.update(1);
    expect(viewer.pivot.rotation.y).toBeCloseTo(before);

    controls.dispatchEvent({ type: "end" });
    viewer.mode.update(1);
    expect(viewer.pivot.rotation.y).toBeCloseTo(before + Math.PI / 6);
    viewer.dispose();
  });
});

describe("reset view zeroes the turntable spin", () => {
  it("resetCamera puts the pivot rotation back to 0 on every axis", () => {
    const viewer = viewerWithTurntable({ speed: 90, axis: "x" });
    viewer.mode.update(1);
    viewer.pivot.rotation.set(0.3, 0.4, 0.5);
    viewer.resetCamera();
    expect(rotation(viewer)).toEqual({ x: 0, y: 0, z: 0 });
    viewer.dispose();
  });
});

describe("switching mode or axis leaves no tilt", () => {
  const opts = (raw) => resolveModeOptions(turntableMode.options, raw);

  it("a new axis zeroes the other axes and keeps its own angle", () => {
    const viewer = viewerWithTurntable({ speed: 90, axis: "z" });
    viewer.mode.update(1);
    expect(viewer.pivot.rotation.z).not.toBe(0);
    viewer.pivot.rotation.y = 0.4;
    viewer.setMode(turntableMode, opts({ speed: 90, axis: "y" }));
    expect(rotation(viewer)).toEqual({ x: 0, y: 0.4, z: 0 });
    viewer.dispose();
  });

  it("new options of the same axis keep the current angle (no jump)", () => {
    const viewer = viewerWithTurntable({ speed: 90, axis: "y" });
    viewer.mode.update(1);
    const angle = viewer.pivot.rotation.y;
    viewer.setMode(turntableMode, opts({ speed: 30, axis: "y" }));
    expect(viewer.pivot.rotation.y).toBeCloseTo(angle);
    viewer.dispose();
  });

  it("another mode starts from an upright model", () => {
    const viewer = viewerWithTurntable({ speed: 90, axis: "x" });
    viewer.mode.update(1);
    viewer.setMode(orbitMode, {});
    expect(rotation(viewer)).toEqual({ x: 0, y: 0, z: 0 });
    viewer.dispose();
  });
});
