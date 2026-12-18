import { describe, expect, it } from "vitest";
import { nextTurntableAngle } from "../../src/modes/turntable.js";

describe("nextTurntableAngle", () => {
  it("advances by speed * delta, in radians", () => {
    expect(nextTurntableAngle(0, 1, 90)).toBeCloseTo(Math.PI / 2);
    expect(nextTurntableAngle(0, 0.5, -180)).toBeCloseTo(-Math.PI / 2);
  });
  it("wraps around a full turn", () => {
    expect(nextTurntableAngle(Math.PI * 2 - 0.1, 1, 180 / Math.PI)).toBeCloseTo(0.9);
  });
});
