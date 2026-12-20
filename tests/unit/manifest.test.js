import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const manifest = JSON.parse(readFileSync(new URL("../../module.json", import.meta.url), "utf8"));

describe("module.json", () => {
  it("declares the 3D model page sub-type with src as a graphics file path", () => {
    const model = manifest.documentTypes?.JournalEntryPage?.model;
    expect(model).toBeDefined();
    expect(model.filePathFields?.src).toContain("GRAPHICS");
  });

  it("is version 1.0.0, the same as package.json (F3 ticket 12)", () => {
    const pkg = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8"));
    expect(manifest.version).toBe("1.0.0");
    expect(pkg.version).toBe(manifest.version);
  });

  it("links the package page to the repository: readme, changelog, bugs and licence (F3 ticket 12)", () => {
    for (const key of ["url", "readme", "changelog", "bugs", "license"]) {
      expect(manifest[key], key).toMatch(/^https:\/\/github\.com\/lucassmartinie\/journal-3d-viewer/);
    }
  });

  it("installs by URL: manifest on the latest release, Foundry V14 only", () => {
    expect(manifest.manifest).toBe(`${manifest.url}/releases/latest/download/module.json`);
    expect(manifest.download).toBe(`${manifest.url}/releases/latest/download/module.zip`);
    expect(manifest.compatibility).toMatchObject({ minimum: "14", verified: "14" });
  });
});
