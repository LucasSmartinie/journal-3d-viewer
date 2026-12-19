import { describe, expect, it } from "vitest";
import { resolveModeOptions } from "../../src/core/mode-options.js";
import { orbitMode } from "../../src/modes/orbit.js";

/** Descriptors shaped like the turntable options in the F2 spec. */
const descriptors = [
  { key: "speed", type: "number", default: 30, min: 0, max: 180, step: 5, label: "speed.label" },
  {
    key: "direction",
    type: "choice",
    default: "ccw",
    choices: [
      { value: "ccw", label: "ccw.label" },
      { value: "cw", label: "cw.label" },
    ],
    label: "direction.label",
  },
  { key: "allowDrag", type: "boolean", default: true, label: "allowDrag.label" },
];

describe("resolveModeOptions (helper puro no core)", () => {
  it("completa padrões para chaves ausentes", () => {
    expect(resolveModeOptions(descriptors, {})).toEqual({ speed: 30, direction: "ccw", allowDrag: true });
    expect(resolveModeOptions(descriptors, undefined)).toEqual({
      speed: 30,
      direction: "ccw",
      allowDrag: true,
    });
  });

  it("trata raw que não é objeto como vazio", () => {
    const defaults = { speed: 30, direction: "ccw", allowDrag: true };
    expect(resolveModeOptions(descriptors, null)).toEqual(defaults);
    expect(resolveModeOptions(descriptors, "speed=90")).toEqual(defaults);
    expect(resolveModeOptions(descriptors, 42)).toEqual(defaults);
  });

  it("mantém valores válidos", () => {
    expect(resolveModeOptions(descriptors, { speed: 90, direction: "cw", allowDrag: false })).toEqual({
      speed: 90,
      direction: "cw",
      allowDrag: false,
    });
  });

  it("converte tipos: número em string vira número", () => {
    expect(resolveModeOptions(descriptors, { speed: "45" }).speed).toBe(45);
  });

  it("converte tipos: número não finito ou não numérico cai no padrão", () => {
    expect(resolveModeOptions(descriptors, { speed: "abc" }).speed).toBe(30);
    expect(resolveModeOptions(descriptors, { speed: Number.NaN }).speed).toBe(30);
    expect(resolveModeOptions(descriptors, { speed: Number.POSITIVE_INFINITY }).speed).toBe(30);
    expect(resolveModeOptions(descriptors, { speed: null }).speed).toBe(30);
    expect(resolveModeOptions(descriptors, { speed: {} }).speed).toBe(30);
  });

  it("converte tipos: booleano aceita true/false, 'true'/'false' e 'on'", () => {
    expect(resolveModeOptions(descriptors, { allowDrag: false }).allowDrag).toBe(false);
    expect(resolveModeOptions(descriptors, { allowDrag: true }).allowDrag).toBe(true);
    expect(resolveModeOptions(descriptors, { allowDrag: "false" }).allowDrag).toBe(false);
    expect(resolveModeOptions(descriptors, { allowDrag: "true" }).allowDrag).toBe(true);
    const off = [{ key: "flag", type: "boolean", default: false, label: "x" }];
    expect(resolveModeOptions(off, { flag: "on" }).flag).toBe(true);
    expect(resolveModeOptions(off, { flag: "true" }).flag).toBe(true);
  });

  it("converte tipos: booleano inválido cai no padrão", () => {
    expect(resolveModeOptions(descriptors, { allowDrag: "yes" }).allowDrag).toBe(true);
    expect(resolveModeOptions(descriptors, { allowDrag: 0 }).allowDrag).toBe(true);
    expect(resolveModeOptions(descriptors, { allowDrag: null }).allowDrag).toBe(true);
    const off = [{ key: "flag", type: "boolean", default: false, label: "x" }];
    expect(resolveModeOptions(off, { flag: 1 }).flag).toBe(false);
  });

  it("limita números a min/max", () => {
    expect(resolveModeOptions(descriptors, { speed: 500 }).speed).toBe(180);
    expect(resolveModeOptions(descriptors, { speed: -10 }).speed).toBe(0);
    expect(resolveModeOptions(descriptors, { speed: "999" }).speed).toBe(180);
    expect(resolveModeOptions(descriptors, { speed: 0 }).speed).toBe(0);
    expect(resolveModeOptions(descriptors, { speed: 180 }).speed).toBe(180);
  });

  it("número sem min/max não é limitado", () => {
    const free = [{ key: "n", type: "number", default: 1, label: "x" }];
    expect(resolveModeOptions(free, { n: -1000 }).n).toBe(-1000);
    expect(resolveModeOptions(free, { n: 1e6 }).n).toBe(1e6);
  });

  it("troca escolha inválida pelo padrão", () => {
    expect(resolveModeOptions(descriptors, { direction: "up" }).direction).toBe("ccw");
    expect(resolveModeOptions(descriptors, { direction: "" }).direction).toBe("ccw");
    expect(resolveModeOptions(descriptors, { direction: null }).direction).toBe("ccw");
    expect(resolveModeOptions(descriptors, { direction: "cw" }).direction).toBe("cw");
  });

  it("descarta chaves desconhecidas", () => {
    const out = resolveModeOptions(descriptors, { speed: 60, enablePan: false, foo: "bar" });
    expect(Object.keys(out).sort()).toEqual(["allowDrag", "direction", "speed"]);
    expect(out).not.toHaveProperty("enablePan");
    expect(out).not.toHaveProperty("foo");
  });

  it("sem descritores devolve objeto vazio", () => {
    expect(resolveModeOptions(undefined, { speed: 60 })).toEqual({});
    expect(resolveModeOptions([], { speed: 60 })).toEqual({});
  });

  it("não altera raw e devolve um objeto novo", () => {
    const raw = { speed: "500", direction: "up", extra: 1 };
    const snapshot = structuredClone(raw);
    const out = resolveModeOptions(descriptors, raw);
    expect(raw).toEqual(snapshot);
    expect(out).not.toBe(raw);

    const valid = { speed: 30, direction: "ccw", allowDrag: true };
    expect(resolveModeOptions(descriptors, valid)).not.toBe(valid);
  });

  it("a órbita não declara opções no F2", () => {
    expect(orbitMode.options === undefined || orbitMode.options.length === 0).toBe(true);
    expect(resolveModeOptions(orbitMode.options, { enablePan: false })).toEqual({});
  });
});
