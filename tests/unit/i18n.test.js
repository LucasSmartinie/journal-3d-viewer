import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";

const load = (lang) => JSON.parse(readFileSync(new URL(`../../lang/${lang}.json`, import.meta.url), "utf8"));
const en = load("en");
const ptBR = load("pt-BR");
const TYPE = "journal-3d-viewer.model";

/** @returns {string[]} dotted paths of every leaf key */
function keyPaths(obj, prefix = "") {
  return Object.entries(obj).flatMap(([key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return value && typeof value === "object" ? keyPaths(value, path) : [path];
  });
}

describe("i18n", () => {
  it("labels the 3D model page type in both languages", () => {
    expect(en.TYPES?.JournalEntryPage?.[TYPE]).toBe("3D Model");
    expect(ptBR.TYPES?.JournalEntryPage?.[TYPE]).toBe("Modelo 3D");
  });

  it("has a New Page hint for the 3D model page type in both languages", () => {
    expect(en.TYPES?.HINTS?.JournalEntryPage?.[TYPE]).toBe(
      "Shows a .glb or .gltf model that each player rotates on their own screen.",
    );
    expect(ptBR.TYPES?.HINTS?.JournalEntryPage?.[TYPE]).toBe(
      "Mostra um modelo .glb ou .gltf que cada jogador gira na própria tela.",
    );
  });

  it("en and pt-BR have exactly the same keys", () => {
    expect(keyPaths(ptBR).sort()).toEqual(keyPaths(en).sort());
  });
});
