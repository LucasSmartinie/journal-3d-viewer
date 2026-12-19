import { describe, expect, it } from "vitest";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { join } from "node:path";

// The Foundry layer cannot run in node, so the removal of the G0 cube is guarded through the files as text/JSON.
const root = fileURLToPath(new URL("../../", import.meta.url));
const read = (rel) => readFileSync(join(root, rel), "utf8");
const loadLang = (lang) => JSON.parse(read(`lang/${lang}.json`));
const TYPE = "journal-3d-viewer.model";

/** @returns {string[]} paths (relative to the repo root) of every file under `dir` */
function filesUnder(dir) {
  return readdirSync(join(root, dir), { withFileTypes: true }).flatMap((entry) => {
    const rel = `${dir}/${entry.name}`;
    return entry.isDirectory() ? filesUnder(rel) : [rel];
  });
}

/** @returns {string[]} dotted paths of every key (leaf or not) */
function allKeyPaths(obj, prefix = "") {
  return Object.entries(obj).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return value && typeof value === "object" ? [path, ...allKeyPaths(value, path)] : [path];
  });
}

describe("G0 prototype cube is removed", () => {
  it("src/foundry/prototype-app.js no longer exists", () => {
    expect(existsSync(join(root, "src/foundry/prototype-app.js"))).toBe(false);
  });

  it("no file under src/ references the prototype app or api.openPrototype", () => {
    const offenders = filesUnder("src").filter((file) =>
      /prototype-app|openPrototype|PrototypeApp|PrototypeCubeApp/.test(read(file)),
    );
    expect(offenders).toEqual([]);
  });

  it("no file under src/foundry/ mentions the word prototype", () => {
    const offenders = filesUnder("src/foundry").filter((file) => /prototype/i.test(read(file)));
    expect(offenders).toEqual([]);
  });

  it("lang files have no prototype translation keys", () => {
    for (const lang of ["en", "pt-BR"]) {
      const keys = allKeyPaths(loadLang(lang)).filter((key) => /prototype/i.test(key));
      expect(keys, lang).toEqual([]);
    }
  });

  it("README no longer explains the cube test or openPrototype", () => {
    const readme = read("README.md");
    expect(readme).not.toMatch(/openPrototype/);
    expect(readme).not.toMatch(/prot[oó]tipo/i);
    expect(readme).not.toMatch(/\bcubo\b/i);
  });

  it("README explains how to create a 3D model page using the page type label shown in Foundry", () => {
    // The README is in Portuguese, so it must name the page type exactly as the pt-BR UI shows it in the
    // New Page dialog. Reading the label from lang/pt-BR.json keeps this test stable if the label is renamed.
    const label = loadLang("pt-BR").TYPES.JournalEntryPage[TYPE];
    expect(label).toBeTruthy();
    expect(read("README.md")).toContain(label);
  });

  it("public API still exposes loaders, modes and lighting with register and list", () => {
    const index = read("src/foundry/index.js");
    for (const catalog of ["loaders", "modes", "lighting"]) {
      const pattern = new RegExp(
        `${catalog}\\s*:\\s*\\{\\s*register\\s*:\\s*catalogs\\.${catalog}\\.register\\s*,\\s*list\\s*:\\s*catalogs\\.${catalog}\\.list\\s*\\}`,
      );
      expect(index, catalog).toMatch(pattern);
    }
  });
});
