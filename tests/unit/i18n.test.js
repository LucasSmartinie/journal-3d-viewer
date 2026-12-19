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
      "Shows a .glb, .gltf or .obj model that each player rotates on their own screen.",
    );
    expect(ptBR.TYPES?.HINTS?.JournalEntryPage?.[TYPE]).toBe(
      "Mostra um modelo .glb, .gltf ou .obj que cada jogador gira na própria tela.",
    );
  });

  it("has the empty, loading, load error and invalid file messages in both languages", () => {
    const keys = [
      "JOURNAL3D.Viewer.Empty",
      "JOURNAL3D.Viewer.EmptyHint",
      "JOURNAL3D.Viewer.Loading",
      "JOURNAL3D.Viewer.Error.NotFound",
      "JOURNAL3D.Viewer.Error.Blocked",
      "JOURNAL3D.Viewer.Error.Invalid",
      "JOURNAL3D.Page.Src.Invalid",
    ];
    const lookup = (obj, path) => path.split(".").reduce((node, key) => node?.[key], obj);
    for (const key of keys) {
      for (const [lang, data] of [
        ["en", en],
        ["pt-BR", ptBR],
      ]) {
        const value = lookup(data, key);
        expect(typeof value === "string" && value.trim().length > 0, `${key} in ${lang}`).toBe(true);
      }
    }
  });

  it("has the too-many-viewers and lost-context messages with their buttons in both languages", () => {
    const lookup = (obj, path) => path.split(".").reduce((node, key) => node?.[key], obj);
    expect(lookup(ptBR, "JOURNAL3D.Viewer.TooMany")).toBe("Muitos modelos 3D abertos");
    expect(lookup(ptBR, "JOURNAL3D.Viewer.LoadHere")).toBe("Carregar aqui");
    expect(lookup(ptBR, "JOURNAL3D.Viewer.ContextLost")).toBe(
      "O navegador descarregou o modelo 3D para liberar memória",
    );
    expect(lookup(ptBR, "JOURNAL3D.Viewer.Reload")).toBe("Recarregar");
    for (const key of ["TooMany", "LoadHere", "ContextLost", "Reload"]) {
      const value = lookup(en, `JOURNAL3D.Viewer.${key}`);
      expect(typeof value === "string" && value.trim().length > 0, `${key} in en`).toBe(true);
    }
  });

  it("en and pt-BR have exactly the same keys", () => {
    expect(keyPaths(ptBR).sort()).toEqual(keyPaths(en).sort());
  });

  it("has the mtl field (label, hint, invalid) and the partial load warnings in both languages (F2 ticket 10)", () => {
    const lookup = (obj, path) => path.split(".").reduce((node, key) => node?.[key], obj);
    const keys = [
      "JOURNAL3D.Page.Mtl.Label",
      "JOURNAL3D.Page.Mtl.Hint",
      "JOURNAL3D.Page.Mtl.Invalid",
      "JOURNAL3D.Viewer.Warning.MaterialsMissing",
      "JOURNAL3D.Viewer.Warning.TexturesMissing",
    ];
    for (const key of keys) {
      for (const [lang, data] of [
        ["en", en],
        ["pt-BR", ptBR],
      ]) {
        const value = lookup(data, key);
        expect(typeof value === "string" && value.trim().length > 0, `${key} in ${lang}`).toBe(true);
      }
    }
  });
});
