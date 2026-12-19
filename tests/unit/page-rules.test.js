import { describe, expect, it } from "vitest";
import {
  ACCEPTED_MODEL_EXTENSIONS,
  clearsInitialView,
  initialViewClearedBySrcChange,
  isAcceptedModelPath,
  usesMaterialFile,
  validateModelSrc,
  validateMtlPath,
} from "../../src/core/page-rules.js";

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

describe("src aceita .glb, .gltf e .obj (F2 ticket 10)", () => {
  it("accepted extensions are glb, gltf and obj", () => {
    expect([...ACCEPTED_MODEL_EXTENSIONS]).toEqual(["glb", "gltf", "obj"]);
  });

  it("accepts an .obj path regardless of case and query string", () => {
    expect(isAcceptedModelPath("a/b.OBJ?x=1")).toBe(true);
    expect(validateModelSrc("models/ship.obj")).toBeNull();
  });

  it("still rejects other formats with the src message", () => {
    expect(validateModelSrc("m.fbx")).toBe("JOURNAL3D.Page.Src.Invalid");
    expect(validateModelSrc("m.mtl")).toBe("JOURNAL3D.Page.Src.Invalid");
  });
});

describe("mtl aceita vazio ou .mtl (F2 ticket 10)", () => {
  it("allows an empty, blank or absent mtl (the loader then uses the OBJ's mtllib)", () => {
    expect(validateMtlPath("")).toBeNull();
    expect(validateMtlPath("   ")).toBeNull();
    expect(validateMtlPath(undefined)).toBeNull();
  });

  it("allows a path ending in .mtl, any case, query ignored", () => {
    expect(validateMtlPath("models/ship/ship.mtl")).toBeNull();
    expect(validateMtlPath("models/Ship.MTL")).toBeNull();
    expect(validateMtlPath("https://cdn.example.com/a b/ship.mtl?v=2#x")).toBeNull();
    expect(validateMtlPath(" models/ship.mtl ")).toBeNull();
  });

  it("rejects anything else with the mtl message", () => {
    expect(validateMtlPath("models/ship.obj")).toBe("JOURNAL3D.Page.Mtl.Invalid");
    expect(validateMtlPath("models/tex.png")).toBe("JOURNAL3D.Page.Mtl.Invalid");
    expect(validateMtlPath("models/ship")).toBe("JOURNAL3D.Page.Mtl.Invalid");
    expect(validateMtlPath("models/ship.mtl.txt")).toBe("JOURNAL3D.Page.Mtl.Invalid");
  });
});

describe("campo mtl só aparece para .obj (usesMaterialFile)", () => {
  it("is true only when src is an .obj", () => {
    expect(usesMaterialFile("models/ship.obj")).toBe(true);
    expect(usesMaterialFile("https://x.io/Ship.OBJ?v=1")).toBe(true);
    expect(usesMaterialFile("models/ship.glb")).toBe(false);
    expect(usesMaterialFile("models/ship.gltf")).toBe(false);
    expect(usesMaterialFile("models/ship.mtl")).toBe(false);
    expect(usesMaterialFile("")).toBe(false);
    expect(usesMaterialFile(undefined)).toBe(false);
  });
});
