import { describe, expect, it } from "vitest";
import { ACTIVE_VIEWER_LIMIT } from "../../src/core/active-viewers.js";
import {
  MAX_ACTIVE_VIEWER_LIMIT,
  RENDER_QUALITIES,
  activeViewerLimit,
  renderQualityOptions,
} from "../../src/core/client-options.js";

describe("activeViewerLimit", () => {
  it("keeps whole numbers from 1 to 16", () => {
    expect(MAX_ACTIVE_VIEWER_LIMIT).toBe(16);
    expect(activeViewerLimit(1)).toBe(1);
    expect(activeViewerLimit(12)).toBe(12);
    expect(activeViewerLimit(16)).toBe(16);
  });

  it("clamps numbers outside the range and rounds fractions", () => {
    expect(activeViewerLimit(0)).toBe(1);
    expect(activeViewerLimit(-3)).toBe(1);
    expect(activeViewerLimit(40)).toBe(16);
    expect(activeViewerLimit(4.6)).toBe(5);
    expect(activeViewerLimit("9")).toBe(9);
  });

  it.each([null, undefined, NaN, "abc", {}, Infinity].map((v) => [v]))(
    "%s falls back to the default limit (7)",
    (value) => {
      expect(activeViewerLimit(value)).toBe(ACTIVE_VIEWER_LIMIT);
      expect(ACTIVE_VIEWER_LIMIT).toBe(7);
    },
  );
});

describe("renderQualityOptions", () => {
  it("offers quality and performance, quality first (the default)", () => {
    expect(RENDER_QUALITIES).toEqual(["quality", "performance"]);
  });

  it("quality: antialiasing and up to 2x pixel density (as before F3)", () => {
    expect(renderQualityOptions("quality")).toEqual({ antialias: true, maxPixelRatio: 2 });
  });

  it("performance: no antialiasing, 1x pixel density", () => {
    expect(renderQualityOptions("performance")).toEqual({ antialias: false, maxPixelRatio: 1 });
  });

  it.each([undefined, null, "", "ultra", 3].map((v) => [v]))("%s is read as quality", (value) => {
    expect(renderQualityOptions(value)).toEqual({ antialias: true, maxPixelRatio: 2 });
  });
});
