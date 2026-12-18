import { describe, expect, it } from "vitest";
import { createLoaderRegistry, createRegistry, extensionOf } from "../../src/core/registry.js";

describe("extensionOf", () => {
  it("reads the lower-case extension and ignores query/hash", () => {
    expect(extensionOf("worlds/x/Dragon.GLB")).toBe("glb");
    expect(extensionOf("a/b/model.obj?v=2#top")).toBe("obj");
  });
  it("returns empty for paths without an extension", () => {
    expect(extensionOf("folder.v2/model")).toBe("");
    expect(extensionOf("")).toBe("");
  });
});

describe("createRegistry", () => {
  it("registers, gets and lists items", () => {
    const reg = createRegistry("modes");
    reg.register({ id: "orbit" });
    expect(reg.has("orbit")).toBe(true);
    expect(reg.get("orbit")).toEqual({ id: "orbit" });
    expect(reg.list()).toHaveLength(1);
  });
  it("rejects duplicates and missing ids with a helpful message", () => {
    const reg = createRegistry("modes");
    reg.register({ id: "orbit" });
    expect(() => reg.register({ id: "orbit" })).toThrow(/already registered/);
    expect(() => reg.register({ id: "" })).toThrow(/non-empty string "id"/);
  });
});

describe("createLoaderRegistry", () => {
  it("finds the loader by file extension", () => {
    const reg = createLoaderRegistry();
    const gltf = { id: "gltf", extensions: ["glb", "gltf"], load: async () => ({}) };
    reg.register(gltf);
    expect(reg.findForPath("m/Ship.glb")).toBe(gltf);
    expect(reg.findForPath("m/Ship.fbx")).toBeUndefined();
    expect(reg.supportedExtensions()).toEqual(["glb", "gltf"]);
  });
});
