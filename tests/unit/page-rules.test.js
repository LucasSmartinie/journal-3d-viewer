import { describe, expect, it } from "vitest";
import { clearsInitialView, initialViewClearedBySrcChange } from "../../src/core/page-rules.js";

const VIEW = { position: { x: 1, y: 2, z: 3 }, target: { x: 0, y: 0, z: 0 }, fov: 45 };

describe("clearsInitialView", () => {
  it("clears the initial view when src changes on a page that has one", () => {
    expect(clearsInitialView({ src: "b.glb" }, { src: "a.glb", initialView: VIEW })).toBe(true);
    expect(clearsInitialView({ src: "" }, { src: "a.glb", initialView: VIEW })).toBe(true);
  });

  it("does nothing when src is absent or unchanged (a form submit resends the same src)", () => {
    expect(clearsInitialView({ mode: "orbit" }, { src: "a.glb", initialView: VIEW })).toBe(false);
    expect(clearsInitialView({ src: "a.glb" }, { src: "a.glb", initialView: VIEW })).toBe(false);
    expect(clearsInitialView(undefined, { src: "a.glb", initialView: VIEW })).toBe(false);
  });

  it("does nothing when there is no initial view to clear", () => {
    expect(clearsInitialView({ src: "b.glb" }, { src: "a.glb", initialView: null })).toBe(false);
    expect(clearsInitialView({ src: "b.glb" }, { src: "a.glb" })).toBe(false);
  });

  it("respects an initial view set in the same update", () => {
    expect(clearsInitialView({ src: "b.glb", initialView: VIEW }, { src: "a.glb", initialView: VIEW })).toBe(
      false,
    );
  });
});

describe("initialViewClearedBySrcChange", () => {
  it("is true only when the applied changes hold a new src and a cleared initial view", () => {
    expect(initialViewClearedBySrcChange({ src: "b.glb", initialView: null })).toBe(true);
    expect(initialViewClearedBySrcChange({ src: "b.glb" })).toBe(false);
    expect(initialViewClearedBySrcChange({ initialView: null })).toBe(false);
    expect(initialViewClearedBySrcChange({ src: "b.glb", initialView: VIEW })).toBe(false);
    expect(initialViewClearedBySrcChange(undefined)).toBe(false);
  });
});
