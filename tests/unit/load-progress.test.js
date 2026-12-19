import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import * as pageRules from "../../src/core/page-rules.js";
import { gltfLoader } from "../../src/loaders/gltf.js";
import { objLoader } from "../../src/loaders/obj.js";

// F2 ticket 11: load progress and large file warning.

const { LARGE_MODEL_BYTES, isLargeModel, formatLoadProgress, formatMegabytes } = pageRules;

const MB = 1024 * 1024;
const BASE = "http://test.local/models/";

const loadLang = (lang) =>
  JSON.parse(readFileSync(new URL(`../../lang/${lang}.json`, import.meta.url), "utf8"));
const en = loadLang("en");
const ptBR = loadLang("pt-BR");

/** @param {Record<string, any>} obj @param {string} path */
const lookup = (obj, path) => path.split(".").reduce((node, key) => node?.[key], obj);

/** Same stub as tests/unit/obj-loader.test.js: URL -> text map, unknown URLs answer 404. */
function stubFetch(files) {
  const fetchStub = vi.fn(async (input, init) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const method = (
      init?.method ?? (typeof input === "object" && "method" in input ? input.method : "GET")
    ).toUpperCase();
    if (!(url in files)) return new Response("", { status: 404, statusText: "Not Found" });
    return new Response(method === "HEAD" ? null : files[url], { status: 200 });
  });
  vi.stubGlobal("fetch", fetchStub);
  if (typeof globalThis.ProgressEvent === "undefined") {
    vi.stubGlobal(
      "ProgressEvent",
      class ProgressEvent {
        constructor(type, init = {}) {
          Object.assign(this, { type }, init);
        }
      },
    );
  }
}

const CUBE_OBJ = [
  "o Cube",
  "v 0 0 0",
  "v 1 0 0",
  "v 1 1 0",
  "v 0 1 0",
  "v 0 0 1",
  "v 1 0 1",
  "v 1 1 1",
  "v 0 1 1",
  "f 1 2 3 4",
  "f 5 8 7 6",
  "f 1 5 6 2",
  "f 2 6 7 3",
  "f 3 7 8 4",
  "f 5 1 4 8",
].join("\n");

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("LARGE_MODEL_BYTES (arquivo grande, 50 MB)", () => {
  it("is 50 MB", () => {
    expect(LARGE_MODEL_BYTES).toBe(50 * 1024 * 1024);
  });

  it("isLargeModel is true only for finite sizes above 50 MB", () => {
    expect(isLargeModel(LARGE_MODEL_BYTES + 1)).toBe(true);
    expect(isLargeModel(200 * MB)).toBe(true);
    expect(isLargeModel(LARGE_MODEL_BYTES)).toBe(false);
    expect(isLargeModel(10 * MB)).toBe(false);
    expect(isLargeModel(0)).toBe(false);
  });

  it("isLargeModel is false for unknown or invalid sizes (failed HEAD = no warning)", () => {
    expect(isLargeModel(null)).toBe(false);
    expect(isLargeModel(undefined)).toBe(false);
    expect(isLargeModel(Number.NaN)).toBe(false);
    expect(isLargeModel(Number.POSITIVE_INFINITY)).toBe(false);
    expect(isLargeModel(-1)).toBe(false);
    expect(isLargeModel(-200 * MB)).toBe(false);
  });
});

describe("formatLoadProgress (formatação pura do progresso)", () => {
  it("shows a floored integer percent when the total is known", () => {
    expect(formatLoadProgress(42, 100, "en")).toEqual({
      key: "JOURNAL3D.Viewer.LoadingPercent",
      data: { percent: "42" },
    });
    expect(formatLoadProgress(429, 1000, "pt-BR")).toEqual({
      key: "JOURNAL3D.Viewer.LoadingPercent",
      data: { percent: "42" },
    });
    expect(formatLoadProgress(999, 1000, "en").data).toEqual({ percent: "99" });
  });

  it("clamps the percent between 0 and 100", () => {
    expect(formatLoadProgress(150, 100, "en").data).toEqual({ percent: "100" });
    expect(formatLoadProgress(100, 100, "en").data).toEqual({ percent: "100" });
    expect(formatLoadProgress(-5, 100, "en").data).toEqual({ percent: "0" });
    expect(formatLoadProgress(0, 100, "en").data).toEqual({ percent: "0" });
  });

  it("shows megabytes with the locale's decimal separator when the total is unknown", () => {
    const loaded = 3.2 * MB;
    expect(formatLoadProgress(loaded, 0, "pt-BR")).toEqual({
      key: "JOURNAL3D.Viewer.LoadingBytes",
      data: { size: "3,2" },
    });
    expect(formatLoadProgress(loaded, 0, "en")).toEqual({
      key: "JOURNAL3D.Viewer.LoadingBytes",
      data: { size: "3.2" },
    });
  });

  it("treats a missing, zero, negative or non-finite total as unknown", () => {
    for (const total of [undefined, null, 0, -1, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(formatLoadProgress(MB, total, "en"), `total=${total}`).toEqual({
        key: "JOURNAL3D.Viewer.LoadingBytes",
        data: { size: "1.0" },
      });
    }
  });

  it("treats a missing or invalid loaded value as 0", () => {
    expect(formatLoadProgress(undefined, 0, "en").data).toEqual({ size: "0.0" });
    expect(formatLoadProgress(Number.NaN, 0, "pt-BR").data).toEqual({ size: "0,0" });
    expect(formatLoadProgress(undefined, 100, "en").data).toEqual({ percent: "0" });
  });
});

describe("formatMegabytes (tamanho do aviso de arquivo grande)", () => {
  it("formats bytes as MB with one decimal by locale", () => {
    expect(formatMegabytes(3.2 * MB, "pt-BR")).toBe("3,2");
    expect(formatMegabytes(3.2 * MB, "en")).toBe("3.2");
    expect(formatMegabytes(50 * MB, "en")).toBe("50.0");
    expect(formatMegabytes(0, "en")).toBe("0.0");
  });
});

describe("gltfLoader repassa onProgress", () => {
  it("calls onProgress(loaded, total) from three's progress events", async () => {
    vi.spyOn(GLTFLoader.prototype, "loadAsync").mockImplementation(async (_url, progress) => {
      progress?.(/** @type {any} */ ({ loaded: 10, total: 100, lengthComputable: true }));
      return /** @type {any} */ ({ scene: new THREE.Group(), animations: [] });
    });
    const onProgress = vi.fn();
    await gltfLoader.load(`${BASE}ship.glb`, { onProgress });
    expect(onProgress).toHaveBeenCalledWith(10, 100);
  });

  it("passes total 0 when the length is not computable", async () => {
    vi.spyOn(GLTFLoader.prototype, "loadAsync").mockImplementation(async (_url, progress) => {
      progress?.(/** @type {any} */ ({ loaded: 10, total: 0, lengthComputable: false }));
      return /** @type {any} */ ({ scene: new THREE.Group(), animations: [] });
    });
    const onProgress = vi.fn();
    await gltfLoader.load(`${BASE}ship.glb`, { onProgress });
    expect(onProgress).toHaveBeenCalledWith(10, 0);
  });
});

describe("objLoader repassa onProgress", () => {
  it("calls onProgress and the last call reports bytes loaded", async () => {
    stubFetch({ [`${BASE}cube.obj`]: CUBE_OBJ });
    const onProgress = vi.fn();
    await objLoader.load(`${BASE}cube.obj`, { onProgress });
    expect(onProgress).toHaveBeenCalled();
    const last = onProgress.mock.calls.at(-1);
    expect(last?.[0]).toBeGreaterThan(0);
  });
});

describe("i18n do progresso e do arquivo grande", () => {
  const KEYS = {
    "JOURNAL3D.Viewer.LoadingPercent": "{percent}",
    "JOURNAL3D.Viewer.LoadingBytes": "{size}",
    "JOURNAL3D.Page.Src.Large": "{size}",
  };

  it("has the progress and large file keys in en and pt-BR, with their placeholders", () => {
    for (const [key, placeholder] of Object.entries(KEYS)) {
      const enText = lookup(en, key);
      const ptText = lookup(ptBR, key);
      expect(typeof enText, `en ${key}`).toBe("string");
      expect(typeof ptText, `pt-BR ${key}`).toBe("string");
      expect(enText).toContain(placeholder);
      expect(ptText).toContain(placeholder);
    }
  });
});
