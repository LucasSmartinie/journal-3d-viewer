import { afterEach, describe, expect, it, vi } from "vitest";
import { ImageLoader } from "three";
import {
  findMtllib,
  objLoader,
  DEFAULT_OBJ_COLOR,
  resolveTextureUrl,
  slugifyFileName,
  textureCandidates,
} from "../../src/loaders/obj.js";

// F2 ticket 10: OBJ with MTL, mtllib and partial warnings.

const BASE = "http://test.local/models/";

/** A 1-unit cube without normals (no `vn`), optionally with mtllib/usemtl lines. */
function cubeObj({ mtllib, usemtl } = {}) {
  return [
    "# test cube",
    mtllib ? `mtllib ${mtllib}` : "",
    "o Cube",
    "v 0 0 0",
    "v 1 0 0",
    "v 1 1 0",
    "v 0 1 0",
    "v 0 0 1",
    "v 1 0 1",
    "v 1 1 1",
    "v 0 1 1",
    usemtl ? `usemtl ${usemtl}` : "",
    "f 1 2 3 4",
    "f 5 8 7 6",
    "f 1 5 6 2",
    "f 2 6 7 3",
    "f 3 7 8 4",
    "f 5 1 4 8",
  ]
    .filter(Boolean)
    .join("\n");
}

/**
 * Stubs global fetch with a URL -> text map. Unknown URLs answer 404. HEAD requests get the same
 * status with an empty body. Every call is recorded as { url, method }.
 *
 * @param {Record<string, string>} files
 */
function stubFetch(files) {
  /** @type {{ url: string, method: string }[]} */
  const calls = [];
  const fetchStub = vi.fn(async (input, init) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const method = (
      init?.method ?? (typeof input === "object" && "method" in input ? input.method : "GET")
    ).toUpperCase();
    calls.push({ url, method });
    if (!(url in files)) return new Response("", { status: 404, statusText: "Not Found" });
    return new Response(method === "HEAD" ? null : files[url], { status: 200 });
  });
  vi.stubGlobal("fetch", fetchStub);
  // three's FileLoader reports progress with ProgressEvent, a browser global that node lacks.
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
  return calls;
}

/** @param {import("three").Object3D} object */
function meshesOf(object) {
  /** @type {any[]} */
  const meshes = [];
  object.traverse((child) => {
    if (/** @type {any} */ (child).isMesh) meshes.push(child);
  });
  return meshes;
}

/** @param {any} mesh */
const firstMaterial = (mesh) => (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material);

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("findMtllib (extrair mtllib)", () => {
  it("returns the file name on the mtllib line", () => {
    expect(findMtllib(cubeObj({ mtllib: "cube.mtl" }))).toBe("cube.mtl");
  });

  it("keeps spaces inside the name and trims the rest of the line", () => {
    expect(findMtllib("o A\nmtllib   My Ship.mtl  \nv 0 0 0")).toBe("My Ship.mtl");
    expect(findMtllib("mtllib ship.mtl\r\nv 0 0 0\r\n")).toBe("ship.mtl");
  });

  it("returns the first mtllib when there are several", () => {
    expect(findMtllib("mtllib a.mtl\nmtllib b.mtl\n")).toBe("a.mtl");
  });

  it("returns null without an mtllib line (comments do not count)", () => {
    expect(findMtllib(cubeObj())).toBeNull();
    expect(findMtllib("# mtllib commented.mtl\nv 0 0 0")).toBeNull();
    expect(findMtllib("")).toBeNull();
  });
});

describe("slugifyFileName (nome normalizado como o Media Optimizer)", () => {
  it("lower-cases, turns accents into ASCII and spaces into '-', keeping the extension", () => {
    expect(slugifyFileName("Pedra Ácida.PNG")).toBe("pedra-acida.png");
  });

  it("matches the examples from research 02", () => {
    expect(slugifyFileName("Barrel_Diffuse.PNG")).toBe("barrel_diffuse.png");
    expect(slugifyFileName("Wood Planks.jpg")).toBe("wood-planks.jpg");
    expect(slugifyFileName("My Ship.obj")).toBe("my-ship.obj");
    expect(slugifyFileName("Barrel.MTL")).toBe("barrel.mtl");
  });

  it("leaves an already slugged name unchanged", () => {
    expect(slugifyFileName("wood-planks.webp")).toBe("wood-planks.webp");
  });
});

describe("textureCandidates (URLs alternativas de textura)", () => {
  it("tries original, .webp, slug with original extension, slug .webp, in that order", () => {
    expect(textureCandidates(`${BASE}Barrel Diffuse.PNG`)).toEqual([
      `${BASE}Barrel Diffuse.PNG`,
      `${BASE}Barrel Diffuse.webp`,
      `${BASE}barrel-diffuse.png`,
      `${BASE}barrel-diffuse.webp`,
    ]);
  });

  it("turns backslashes into slashes and slugs only the file name, not the folder", () => {
    expect(textureCandidates(`${BASE}Textures\\Wood Planks.jpg`)).toEqual([
      `${BASE}Textures/Wood Planks.jpg`,
      `${BASE}Textures/Wood Planks.webp`,
      `${BASE}Textures/wood-planks.jpg`,
      `${BASE}Textures/wood-planks.webp`,
    ]);
  });

  it("removes duplicates", () => {
    expect(textureCandidates(`${BASE}wood.webp`)).toEqual([`${BASE}wood.webp`]);
    expect(textureCandidates(`${BASE}Textures\\wood.png`)).toEqual([
      `${BASE}Textures/wood.png`,
      `${BASE}Textures/wood.webp`,
    ]);
  });
});

describe("resolveTextureUrl", () => {
  const url = `${BASE}Barrel Diffuse.PNG`;

  it("returns the first candidate that exists", async () => {
    const exists = vi.fn(
      async (u) => u === `${BASE}barrel-diffuse.webp` || u === `${BASE}barrel-diffuse.png`,
    );
    expect(await resolveTextureUrl(url, exists)).toBe(`${BASE}barrel-diffuse.png`);
  });

  it("returns the original url when it exists", async () => {
    expect(await resolveTextureUrl(url, async () => true)).toBe(url);
  });

  it("keeps the normalized original url when existence is unknown (HEAD blocked by CORS/network)", async () => {
    expect(await resolveTextureUrl(`${BASE}Textures\\wood.png`, async () => null)).toBe(
      `${BASE}Textures/wood.png`,
    );
    const exists = async (/** @type {string} */ u) =>
      u === `${BASE}Barrel Diffuse.webp` ? null : u === `${BASE}barrel-diffuse.webp`;
    // The original already answered 404, so the unverified .webp is the better guess (F2 review).
    expect(await resolveTextureUrl(url, exists)).toBe(`${BASE}Barrel Diffuse.webp`);
  });

  it("returns null when no candidate exists", async () => {
    expect(await resolveTextureUrl(url, async () => false)).toBeNull();
  });

  it("does not fall back to an original the server already refused when a later candidate is unknown", async () => {
    const url = `${BASE}Barrel Diffuse.png`;
    const answers = [false, null];
    const exists = vi.fn(async () => (answers.length ? answers.shift() : false));
    expect(await resolveTextureUrl(url, exists)).toBe(`${BASE}Barrel Diffuse.webp`);
  });
});

describe("objLoader.load", () => {
  it("loads an OBJ without mtllib, mtl or normals: a mesh and no warnings", async () => {
    stubFetch({ [`${BASE}cube.obj`]: cubeObj() });

    const result = await objLoader.load(`${BASE}cube.obj`, {});

    expect(result.animations).toEqual([]);
    expect(result.warnings).toEqual([]);
    const meshes = meshesOf(result.object);
    expect(meshes.length).toBeGreaterThan(0);
    expect(meshes[0].geometry.getAttribute("position").count).toBeGreaterThan(0);
  });

  it("a missing .mtl does not reject: default material and the materialsMissing warning", async () => {
    stubFetch({ [`${BASE}cube.obj`]: cubeObj({ usemtl: "red" }) });

    const result = await objLoader.load(`${BASE}cube.obj`, { mtl: `${BASE}missing.mtl` });

    expect(result.warnings).toContainEqual(expect.objectContaining({ code: "materialsMissing" }));
    expect(meshesOf(result.object).length).toBeGreaterThan(0);
    // Neutral gray, not OBJLoader's white fallback.
    expect(firstMaterial(meshesOf(result.object)[0]).color.getHex()).toBe(DEFAULT_OBJ_COLOR);
  });

  it("empty mtl uses the OBJ's mtllib from the OBJ's folder", async () => {
    const calls = stubFetch({
      [`${BASE}cube.obj`]: cubeObj({ mtllib: "cube.mtl", usemtl: "red" }),
      [`${BASE}cube.mtl`]: "newmtl red\nKd 1 0 0\n",
    });

    const result = await objLoader.load(`${BASE}cube.obj`, { mtl: "" });

    expect(calls.map((c) => c.url)).toContain(`${BASE}cube.mtl`);
    const material = firstMaterial(meshesOf(result.object)[0]);
    expect(material.color.r).toBeCloseTo(1);
    expect(material.color.g).toBeCloseTo(0);
    expect(material.color.b).toBeCloseTo(0);
    expect(result.warnings).toEqual([]);
  });

  it("a texture missing under every candidate gives texturesMissing with a count and leaves map null", async () => {
    const calls = stubFetch({
      [`${BASE}cube.obj`]: cubeObj({ mtllib: "cube.mtl", usemtl: "wood" }),
      [`${BASE}cube.mtl`]: "newmtl wood\nKd 1 1 1\nmap_Kd tex.png\n",
    });
    vi.spyOn(console, "warn").mockImplementation(() => {});

    const result = await objLoader.load(`${BASE}cube.obj`, {});

    expect(result.warnings).toContainEqual(expect.objectContaining({ code: "texturesMissing", count: 1 }));
    expect(firstMaterial(meshesOf(result.object)[0]).map).toBeNull();
    // The .webp fallback (Media Optimizer) was tried before giving up.
    expect(calls.map((c) => c.url)).toContain(`${BASE}tex.webp`);
  });

  it("loads a texture from the fallback the server has (renamed to .webp), not from the original name", async () => {
    stubFetch({
      [`${BASE}cube.obj`]: cubeObj({ mtllib: "cube.mtl", usemtl: "wood" }),
      [`${BASE}cube.mtl`]: "newmtl wood\nKd 1 1 1\nmap_Kd tex.png\n",
      [`${BASE}tex.webp`]: "image bytes",
    });
    /** @type {string[]} */
    const requested = [];
    vi.spyOn(ImageLoader.prototype, "load").mockImplementation(function (url) {
      requested.push(this.manager.resolveURL(url));
      return /** @type {any} */ ({});
    });

    const result = await objLoader.load(`${BASE}cube.obj`, {});

    expect(requested).toEqual([`${BASE}tex.webp`]);
    expect(result.warnings).toEqual([]);
    expect(firstMaterial(meshesOf(result.object)[0]).map).not.toBeNull();
  });
});
