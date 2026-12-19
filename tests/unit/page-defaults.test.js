import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { PAGE_DEFAULTS, isAcceptedModelPath, validateModelSrc } from "../../src/core/page-rules.js";
import { extensionOf } from "../../src/core/registry.js";

const read = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");

/**
 * Field -> default from the "Page data" table of docs/ARCHITECTURE.md. The default cell's first
 * backtick literal is parsed as JSON (`""`, `"orbit"`, `{}`, `null`).
 * @returns {Record<string, unknown>}
 */
function documentedDefaults() {
  const doc = read("../../docs/ARCHITECTURE.md");
  const section = doc.split(/^## Page data/m)[1].split(/^## /m)[0];
  /** @type {Record<string, unknown>} */
  const defaults = {};
  for (const line of section.split("\n")) {
    const cells = line.split("|").map((c) => c.trim());
    const field = /^`(\w+)`$/.exec(cells[1] ?? "");
    const value = /`([^`]+)`/.exec(cells[3] ?? "");
    if (field && value) defaults[field[1]] = JSON.parse(value[1]);
  }
  return defaults;
}

const DOCUMENTED = documentedDefaults();

describe("PAGE_DEFAULTS", () => {
  it("reads the documented table (sanity check of the parser)", () => {
    expect(Object.keys(DOCUMENTED).sort()).toEqual(
      ["background", "initialView", "lighting", "mode", "modeOptions", "mtl", "src"].sort(),
    );
  });

  it("has exactly the fields of the Page data table", () => {
    expect(PAGE_DEFAULTS).toBeDefined();
    expect(Object.keys(PAGE_DEFAULTS).sort()).toEqual(Object.keys(DOCUMENTED).sort());
  });

  for (const [field, value] of Object.entries(DOCUMENTED)) {
    it(`defaults ${field} to ${JSON.stringify(value)} as documented`, () => {
      expect(PAGE_DEFAULTS?.[field]).toEqual(value);
    });
  }

  it("is frozen", () => {
    expect(PAGE_DEFAULTS).toBeDefined();
    expect(Object.isFrozen(PAGE_DEFAULTS)).toBe(true);
  });

  it("is used by the page data model (schema cannot drift from the pure defaults)", () => {
    const source = read("../../src/foundry/model-page-data.js");
    const importsDefaults =
      /import\s*\{[^}]*\bPAGE_DEFAULTS\b[^}]*\}\s*from\s*["']\.\.\/core\/page-rules\.js["']/.test(source);
    expect(importsDefaults).toBe(true);
  });
});

describe("validateModelSrc trims", () => {
  it("accepts accepted paths with surrounding spaces", () => {
    expect(validateModelSrc("ship.glb ")).toBeNull();
    expect(validateModelSrc("  models/ship.gltf")).toBeNull();
  });

  it("allows a src of only spaces (blank)", () => {
    expect(validateModelSrc("   ")).toBeNull();
  });

  it("still rejects a wrong extension with trailing spaces", () => {
    expect(validateModelSrc("ship.fbx ")).toBe("JOURNAL3D.Page.Src.Invalid");
  });
});

describe("isAcceptedModelPath agrees with the registry", () => {
  it("matches the registry's extension rule for .glb/.gltf/.obj", () => {
    for (const path of ["a.GLB", "dir/a.gltf?x=1#y", "a.obj", "a.fbx", "a.glb.txt", "https://x.io/m/a.glb"]) {
      expect(isAcceptedModelPath(path), path).toBe(["glb", "gltf", "obj"].includes(extensionOf(path)));
    }
  });
});
