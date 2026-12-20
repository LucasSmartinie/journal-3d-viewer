import { describe, expect, it } from "vitest";
import { modelWindowId, modelWindowTitle, windowPoolKey } from "../../src/core/model-window.js";

describe("modelWindowId", () => {
  it("derives a stable HTML id from a world page uuid", () => {
    expect(modelWindowId("JournalEntry.abc123.JournalEntryPage.def456")).toBe(
      "journal-3d-viewer-window-JournalEntry-abc123-JournalEntryPage-def456",
    );
  });

  it("replaces every character that is not a letter, digit, - or _ (compendium uuids, spaces)", () => {
    const id = modelWindowId("Compendium.world.my pack.JournalEntry.a1.JournalEntryPage.b2#x");
    expect(id).toBe(
      "journal-3d-viewer-window-Compendium-world-my-pack-JournalEntry-a1-JournalEntryPage-b2-x",
    );
    expect(id).toMatch(/^[A-Za-z][A-Za-z0-9_-]*$/);
  });

  it("gives the same id for the same page and different ids for different pages", () => {
    const a = "JournalEntry.j.JournalEntryPage.p1";
    expect(modelWindowId(a)).toBe(modelWindowId(a));
    expect(modelWindowId(a)).not.toBe(modelWindowId("JournalEntry.j.JournalEntryPage.p2"));
  });
});

describe("windowPoolKey", () => {
  it("keeps the window's slot separate from the page shown in the journal", () => {
    const uuid = "JournalEntry.j.JournalEntryPage.p1";
    expect(windowPoolKey(uuid)).toBe("window:JournalEntry.j.JournalEntryPage.p1");
    expect(windowPoolKey(uuid)).not.toBe(uuid);
  });
});

describe("modelWindowTitle", () => {
  it("is the page name when the user can see the page", () => {
    expect(modelWindowTitle({ name: "Dragon skull", canSeeName: true, fallback: "3D Model" })).toBe(
      "Dragon skull",
    );
  });

  it("is the fallback label when the user cannot see the page at LIMITED", () => {
    expect(modelWindowTitle({ name: "Secret", canSeeName: false, fallback: "3D Model" })).toBe("3D Model");
  });

  it("falls back when the name is empty or blank", () => {
    expect(modelWindowTitle({ name: "   ", canSeeName: true, fallback: "Modelo 3D" })).toBe("Modelo 3D");
    expect(modelWindowTitle({ name: undefined, canSeeName: true, fallback: "Modelo 3D" })).toBe("Modelo 3D");
  });
});

describe("model window i18n", () => {
  it("has the Open in window label in both languages", async () => {
    const { readFileSync } = await import("node:fs");
    const load = (lang) =>
      JSON.parse(readFileSync(new URL(`../../lang/${lang}.json`, import.meta.url), "utf8"));
    expect(load("en").JOURNAL3D.Viewer.OpenWindow).toBe("Open in window");
    expect(load("pt-BR").JOURNAL3D.Viewer.OpenWindow).toBe("Abrir em janela");
  });
});
