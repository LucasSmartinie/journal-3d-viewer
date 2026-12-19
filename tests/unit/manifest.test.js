import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const manifest = JSON.parse(readFileSync(new URL("../../module.json", import.meta.url), "utf8"));

describe("module.json", () => {
  it("declares the 3D model page sub-type with src as a graphics file path", () => {
    const model = manifest.documentTypes?.JournalEntryPage?.model;
    expect(model).toBeDefined();
    expect(model.filePathFields?.src).toContain("GRAPHICS");
  });
});
