import { describe, expect, it } from "vitest";
import { modeChanged } from "../../src/core/mode-options.js";

describe("modeChanged", () => {
  it("is true when nothing was applied yet", () => {
    expect(modeChanged(null, { id: "orbit", options: {} })).toBe(true);
  });

  it("is false for the same mode id and equal resolved options (new objects)", () => {
    const prev = { id: "turntable", options: { speed: 30, axis: "y", clockwise: true } };
    const next = { id: "turntable", options: { speed: 30, axis: "y", clockwise: true } };
    expect(modeChanged(prev, next)).toBe(false);
  });

  it("is true when the mode id changes", () => {
    expect(modeChanged({ id: "orbit", options: {} }, { id: "turntable", options: {} })).toBe(true);
  });

  it("is true when any resolved option value changes", () => {
    const prev = { id: "turntable", options: { speed: 30, axis: "y" } };
    expect(modeChanged(prev, { id: "turntable", options: { speed: 45, axis: "y" } })).toBe(true);
    expect(modeChanged(prev, { id: "turntable", options: { speed: 30, axis: "x" } })).toBe(true);
  });

  it("ignores key order of the options", () => {
    const prev = { id: "turntable", options: { speed: 30, axis: "y" } };
    expect(modeChanged(prev, { id: "turntable", options: { axis: "y", speed: 30 } })).toBe(false);
  });
});
