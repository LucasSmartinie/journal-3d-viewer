import { describe, expect, it, vi } from "vitest";
import { createShowModelHandler } from "../../src/foundry/show-model.js";

const valid = {
  uuid: "JournalEntry.a.JournalEntryPage.b",
  name: "Ship",
  src: "models/ship.glb",
  camera: { x: 1 },
};

describe("showModel query receiver", () => {
  it.each([
    ["a player", { user: { isGM: false } }],
    ["no sender", {}],
    ["no context", undefined],
  ])("refuses %s and opens nothing", async (_name, context) => {
    const open = vi.fn();
    const handler = createShowModelHandler(open);
    await expect(handler(valid, context)).rejects.toThrow(/not a GM/);
    expect(open).not.toHaveBeenCalled();
  });

  it("refuses an invalid payload from a GM", async () => {
    const open = vi.fn();
    const handler = createShowModelHandler(open);
    await expect(handler({ uuid: "x", src: "a.png" }, { user: { isGM: true } })).rejects.toThrow(/invalid/);
    expect(open).not.toHaveBeenCalled();
  });

  it("opens the sanitised snapshot (no extra keys, no camera) for a GM and answers ok", async () => {
    const open = vi.fn(async () => {});
    const handler = createShowModelHandler(open);
    await expect(handler(valid, { user: { isGM: true } })).resolves.toEqual({ ok: true });
    expect(open).toHaveBeenCalledTimes(1);
    const snapshot = open.mock.calls[0][0];
    expect(Object.keys(snapshot).sort()).toEqual(
      ["uuid", "name", "src", "mtl", "mode", "modeOptions", "initialView", "lighting", "background"].sort(),
    );
    expect(snapshot).not.toHaveProperty("camera");
  });
});
