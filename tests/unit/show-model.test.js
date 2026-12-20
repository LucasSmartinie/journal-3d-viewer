// Ticket F2-14 "Mostrar modelo aos jogadores": pure payload rules of the showModel query.
// The query registration, the GM-only check of the receiver, the DialogV2 and the notifications live in
// src/foundry and are checked by hand in Foundry (DECISIONS #12).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Dynamic import: each test fails on its own (missing module) instead of the whole file failing to load,
// so the i18n tests below report their own reason.
const showModel = () => import("../../src/core/show-model.js");

const PAYLOAD_KEYS = [
  "background",
  "initialView",
  "lighting",
  "mode",
  "modeOptions",
  "mtl",
  "name",
  "src",
  "uuid",
].sort();

const view = () => ({ position: { x: 1, y: 2, z: 3 }, target: { x: 0, y: 0.5, z: 0 }, fov: 45 });

const page = () => ({
  uuid: "JournalEntry.j.JournalEntryPage.p1",
  name: "Dragon skull",
  system: {
    src: "worlds/w/models/skull.obj",
    mtl: "worlds/w/models/skull.mtl",
    mode: "turntable",
    modeOptions: { speed: 2, direction: "cw", axis: "y", dragPauses: true },
    initialView: view(),
    lighting: "neutral",
    background: "#202020",
    // Anything else on the page must never travel.
    camera: { position: { x: 9, y: 9, z: 9 } },
    secretNotes: "do not send",
  },
});

describe("showModel query name", () => {
  it("is journal-3d-viewer.showModel", async () => {
    const { SHOW_MODEL_QUERY } = await showModel();
    expect(SHOW_MODEL_QUERY).toBe("journal-3d-viewer.showModel");
  });
});

describe("buildShowPayload", () => {
  it("carries only the spec fields (uuid, name, src, mtl, mode, modeOptions, initialView, lighting, background)", async () => {
    const { buildShowPayload } = await showModel();
    const payload = buildShowPayload(page());
    expect(Object.keys(payload).sort()).toEqual(PAYLOAD_KEYS);
    expect(payload).toEqual({
      uuid: "JournalEntry.j.JournalEntryPage.p1",
      name: "Dragon skull",
      src: "worlds/w/models/skull.obj",
      mtl: "worlds/w/models/skull.mtl",
      mode: "turntable",
      modeOptions: { speed: 2, direction: "cw", axis: "y", dragPauses: true },
      initialView: view(),
      lighting: "neutral",
      background: "#202020",
    });
  });

  it("never sends camera or local view state of the sender", async () => {
    const { buildShowPayload } = await showModel();
    const payload = buildShowPayload(page());
    for (const key of [
      "camera",
      "localCamera",
      "view",
      "position",
      "target",
      "angle",
      "secretNotes",
      "system",
    ]) {
      expect(payload).not.toHaveProperty(key);
    }
  });

  it("is a deep copy: mutating the payload never changes the page", async () => {
    const { buildShowPayload } = await showModel();
    const source = page();
    const payload = buildShowPayload(source);
    expect(payload.modeOptions).not.toBe(source.system.modeOptions);
    expect(payload.initialView).not.toBe(source.system.initialView);
    payload.modeOptions.speed = 99;
    payload.initialView.position.x = 99;
    payload.initialView.target.y = 99;
    expect(source.system.modeOptions.speed).toBe(2);
    expect(source.system.initialView.position.x).toBe(1);
    expect(source.system.initialView.target.y).toBe(0.5);
  });

  it("is plain data that survives a JSON round trip (query transport)", async () => {
    const { buildShowPayload } = await showModel();
    const payload = buildShowPayload(page());
    expect(JSON.parse(JSON.stringify(payload))).toEqual(payload);
  });

  it("keeps a null initial view as null (automatic framing)", async () => {
    const { buildShowPayload } = await showModel();
    const source = page();
    source.system.initialView = null;
    expect(buildShowPayload(source).initialView).toBeNull();
  });
});

describe("parseShowPayload", () => {
  const valid = () => ({
    uuid: "JournalEntry.j.JournalEntryPage.p1",
    name: "Dragon skull",
    src: "worlds/w/models/skull.glb",
    mtl: "",
    mode: "turntable",
    modeOptions: { speed: 2 },
    initialView: view(),
    lighting: "neutral",
    background: "#202020",
  });

  it("accepts a valid payload with exactly the spec keys", async () => {
    const { parseShowPayload } = await showModel();
    const parsed = parseShowPayload(valid());
    expect(Object.keys(parsed).sort()).toEqual(PAYLOAD_KEYS);
    expect(parsed).toEqual(valid());
  });

  it("round-trips what buildShowPayload builds", async () => {
    const { buildShowPayload, parseShowPayload } = await showModel();
    const payload = buildShowPayload(page());
    expect(parseShowPayload(payload)).toEqual(payload);
  });

  it("returns null when the payload is not an object", async () => {
    const { parseShowPayload } = await showModel();
    for (const raw of [null, undefined, "x", 42, true]) expect(parseShowPayload(raw)).toBeNull();
  });

  it("returns null without a non-empty string uuid", async () => {
    const { parseShowPayload } = await showModel();
    for (const uuid of [undefined, "", 42, null, {}]) {
      expect(parseShowPayload({ ...valid(), uuid })).toBeNull();
    }
  });

  it("returns null when src is not an accepted model path", async () => {
    const { parseShowPayload } = await showModel();
    for (const src of [undefined, "", "worlds/w/image.png", "worlds/w/skull.mtl", 42]) {
      expect(parseShowPayload({ ...valid(), src })).toBeNull();
    }
    expect(parseShowPayload({ ...valid(), src: "worlds/w/skull.OBJ" })).not.toBeNull();
    expect(parseShowPayload({ ...valid(), src: "https://cdn.example.com/a.gltf?v=2" })).not.toBeNull();
  });

  it("falls back to the page defaults for missing fields (old pages keep working)", async () => {
    const { parseShowPayload } = await showModel();
    const parsed = parseShowPayload({ uuid: "JournalEntry.j.JournalEntryPage.p1", src: "a.glb" });
    expect(parsed).toEqual({
      uuid: "JournalEntry.j.JournalEntryPage.p1",
      name: "",
      src: "a.glb",
      mtl: "",
      mode: "orbit",
      modeOptions: {},
      initialView: null,
      lighting: "studio",
      background: "",
    });
  });

  it("falls back to the page defaults for fields of the wrong type", async () => {
    const { parseShowPayload } = await showModel();
    const parsed = parseShowPayload({
      ...valid(),
      name: 7,
      mtl: 3,
      mode: 5,
      modeOptions: "fast",
      initialView: "front",
      lighting: {},
      background: [],
    });
    expect(parsed).toEqual({
      uuid: "JournalEntry.j.JournalEntryPage.p1",
      name: "",
      src: "worlds/w/models/skull.glb",
      mtl: "",
      mode: "orbit",
      modeOptions: {},
      initialView: null,
      lighting: "studio",
      background: "",
    });
  });

  it("treats an array modeOptions as invalid", async () => {
    const { parseShowPayload } = await showModel();
    expect(parseShowPayload({ ...valid(), modeOptions: [1, 2] }).modeOptions).toEqual({});
  });

  it("keeps initialView only when it has position and target objects", async () => {
    const { parseShowPayload } = await showModel();
    expect(
      parseShowPayload({ ...valid(), initialView: { position: { x: 1, y: 2, z: 3 } } }).initialView,
    ).toBeNull();
    expect(
      parseShowPayload({ ...valid(), initialView: { target: { x: 0, y: 0, z: 0 } } }).initialView,
    ).toBeNull();
    expect(
      parseShowPayload({ ...valid(), initialView: { position: "p", target: { x: 0, y: 0, z: 0 } } })
        .initialView,
    ).toBeNull();
    expect(parseShowPayload({ ...valid(), initialView: null }).initialView).toBeNull();
    expect(parseShowPayload(valid()).initialView).toEqual(view());
  });

  it("drops unknown keys (no camera state can sneak in)", async () => {
    const { parseShowPayload } = await showModel();
    const parsed = parseShowPayload({ ...valid(), camera: { position: { x: 9, y: 9, z: 9 } }, extra: 1 });
    expect(Object.keys(parsed).sort()).toEqual(PAYLOAD_KEYS);
  });

  it("does not share objects with the raw payload", async () => {
    const { parseShowPayload } = await showModel();
    const raw = valid();
    const parsed = parseShowPayload(raw);
    parsed.modeOptions.speed = 99;
    parsed.initialView.position.x = 99;
    expect(raw.modeOptions.speed).toBe(2);
    expect(raw.initialView.position.x).toBe(1);
  });
});

describe("summarizeShowResults", () => {
  it("counts who received the model and lists who failed", async () => {
    const { summarizeShowResults } = await showModel();
    expect(
      summarizeShowResults([
        { userId: "u1", ok: true },
        { userId: "u2", ok: false },
        { userId: "u3", ok: true },
        { userId: "u4", ok: false },
      ]),
    ).toEqual({ shown: 2, failed: 2, failedIds: ["u2", "u4"] });
  });

  it("is all zero for no recipients", async () => {
    const { summarizeShowResults } = await showModel();
    expect(summarizeShowResults([])).toEqual({ shown: 0, failed: 0, failedIds: [] });
  });

  it("counts everyone as shown when all succeed", async () => {
    const { summarizeShowResults } = await showModel();
    expect(summarizeShowResults([{ userId: "a", ok: true }])).toEqual({ shown: 1, failed: 0, failedIds: [] });
  });
});

describe("show to players i18n", () => {
  const load = (lang) =>
    JSON.parse(readFileSync(new URL(`../../lang/${lang}.json`, import.meta.url), "utf8"));
  const keys = ["Button", "Title", "AllPlayers", "NoPlayers", "Confirm", "Shown", "Failed"];

  for (const lang of ["en", "pt-BR"]) {
    it(`has every JOURNAL3D.Show key in ${lang}`, () => {
      const show = load(lang).JOURNAL3D?.Show;
      expect(show).toBeTypeOf("object");
      for (const key of keys) {
        expect(typeof show[key], `JOURNAL3D.Show.${key}`).toBe("string");
        expect(show[key].trim(), `JOURNAL3D.Show.${key}`).not.toBe("");
      }
    });

    it(`puts {count} in the Shown and Failed messages in ${lang}`, () => {
      const show = load(lang).JOURNAL3D?.Show ?? {};
      expect(show.Shown).toContain("{count}");
      expect(show.Failed).toContain("{count}");
    });
  }
});
