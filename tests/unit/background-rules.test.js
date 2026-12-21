import { describe, expect, it } from "vitest";
import {
  backgroundFieldStale,
  DEFAULT_SOLID_BACKGROUND,
  normalizeBackgroundColor,
  resolveBackgroundSubmit,
} from "../../src/core/page-rules.js";

describe("normalizeBackgroundColor", () => {
  it.each([
    ["#123456", "#123456"],
    ["#ABCDEF", "#abcdef"],
    ["  #a1b2c3 ", "#a1b2c3"],
    ["#abc", "#aabbcc"],
    ["#F0a", "#ff00aa"],
  ])("%s becomes %s", (input, expected) => {
    expect(normalizeBackgroundColor(input)).toBe(expected);
  });

  it.each(
    ["", "red", "123456", "#12345", "#1234567", "#ggg", "rgb(0,0,0)", null, undefined, 42, {}].map((v) => [
      v,
    ]),
  )("%s is not a colour (null)", (input) => {
    expect(normalizeBackgroundColor(input)).toBeNull();
  });
});

describe("resolveBackgroundSubmit", () => {
  it("transparent always saves an empty background, whatever the colour field holds", () => {
    expect(resolveBackgroundSubmit({ transparent: true, color: "#123456", previous: "#654321" })).toBe("");
    expect(resolveBackgroundSubmit({ transparent: true, color: "", previous: "" })).toBe("");
  });

  it("a valid colour is saved normalized", () => {
    expect(resolveBackgroundSubmit({ transparent: false, color: "#ABC", previous: "" })).toBe("#aabbcc");
  });

  it("an invalid colour keeps the previous colour", () => {
    expect(resolveBackgroundSubmit({ transparent: false, color: "banana", previous: "#654321" })).toBe(
      "#654321",
    );
  });

  it("unticking transparent without a colour uses the neutral dark grey", () => {
    expect(DEFAULT_SOLID_BACKGROUND).toBe("#202020");
    expect(resolveBackgroundSubmit({ transparent: false, color: "", previous: "" })).toBe("#202020");
    expect(resolveBackgroundSubmit({ transparent: false, color: undefined, previous: undefined })).toBe(
      "#202020",
    );
  });
});

describe("backgroundFieldStale", () => {
  it("is stale when an unreadable colour was replaced by the saved one", () => {
    expect(backgroundFieldStale({ transparent: false, color: "azulzinho", saved: "#335588" })).toBe(true);
  });

  it("is stale when the colour was normalized or left blank", () => {
    expect(backgroundFieldStale({ transparent: false, color: "#ABC", saved: "#aabbcc" })).toBe(true);
    expect(backgroundFieldStale({ transparent: false, color: "", saved: DEFAULT_SOLID_BACKGROUND })).toBe(
      true,
    );
  });

  it("is not stale when the field already shows the saved colour", () => {
    expect(backgroundFieldStale({ transparent: false, color: "#335588", saved: "#335588" })).toBe(false);
  });

  it("is never stale while the background is transparent (the field is disabled)", () => {
    expect(backgroundFieldStale({ transparent: true, color: "azulzinho", saved: "" })).toBe(false);
  });
});
