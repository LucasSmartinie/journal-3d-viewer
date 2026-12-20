import { FileLoader, LoadingManager } from "three";
import { OBJLoader } from "three/addons/loaders/OBJLoader.js";
import { MTLLoader } from "three/addons/loaders/MTLLoader.js";

/**
 * OBJ loader with an optional .mtl (F2 decision 03).
 *
 * - The .mtl comes from `options.mtl` or, when empty, from the OBJ's `mtllib` line, in the OBJ's folder.
 * - A .mtl that cannot be fetched or read never rejects: the OBJ shows with the default material and the
 *   result carries the `materialsMissing` warning.
 * - Every texture the .mtl names is checked before three requests it: `\` becomes `/`, then `.webp` and
 *   the Media Optimizer's normalized name are tried. A texture that is still missing is removed from the
 *   material (no black or invisible surfaces) and counted in the `texturesMissing` warning.
 */

/** MTL keys (lower case, as MTLLoader stores them) that hold a texture path. */
/** Colour of an OBJ without materials (no .mtl, or one that could not be read): neutral gray, not white. */
export const DEFAULT_OBJ_COLOR = 0x9a9a9a;

const TEXTURE_KEYS = ["map_kd", "map_ks", "map_ke", "norm", "map_bump", "bump", "disp", "map_d"];

/**
 * The file named on the OBJ's first `mtllib` line, or null. Comments do not count.
 *
 * @param {string} text OBJ source.
 * @returns {string | null}
 */
export function findMtllib(text) {
  for (const raw of String(text ?? "").split(/\r?\n/)) {
    const line = raw.trim();
    const match = /^mtllib\s+(.+)$/.exec(line);
    if (match) {
      const name = match[1].trim();
      if (name) return name;
    }
  }
  return null;
}

/**
 * A file name normalized like the Media Optimizer does on upload: accents become ASCII, lower case,
 * runs of spaces (and dashes) become a single `-`. Other characters, including the extension, stay.
 *
 * @param {string} name
 * @returns {string}
 */
export function slugifyFileName(name) {
  return String(name)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, "-");
}

/**
 * URLs to try for a texture, in order: the original (with `\` turned into `/`), the same name as
 * `.webp`, the normalized name with the original extension, the normalized name as `.webp`. Only the
 * file name is normalized, never the folder. Duplicates are removed.
 *
 * @param {string} url
 * @returns {string[]}
 */
export function textureCandidates(url) {
  const original = String(url).replace(/\\/g, "/");
  const slash = original.lastIndexOf("/");
  const folder = original.slice(0, slash + 1);
  const name = original.slice(slash + 1);
  const dot = name.lastIndexOf(".");
  const stem = dot > 0 ? name.slice(0, dot) : name;
  const slug = slugifyFileName(name);
  const slugDot = slug.lastIndexOf(".");
  const slugStem = slugDot > 0 ? slug.slice(0, slugDot) : slug;
  const list = [original, `${folder}${stem}.webp`, `${folder}${slug}`, `${folder}${slugStem}.webp`];
  return [...new Set(list)];
}

/**
 * The first texture candidate that exists. `exists` answers true, false or null (unknown, e.g. a HEAD
 * blocked by CORS or the network): on unknown the normalized original URL is kept, since nothing better
 * can be proven, unless an earlier candidate was already refused (404): then the unknown candidate is
 * the better guess.
 *
 * @param {string} url
 * @param {(url: string) => Promise<boolean | null>} exists
 * @returns {Promise<string | null>} The URL to load, or null when no candidate exists.
 */
export async function resolveTextureUrl(url, exists) {
  const candidates = textureCandidates(url);
  let refused = false;
  for (const candidate of candidates) {
    const found = await exists(candidate);
    if (found === true) return candidate;
    // Unknown (CORS, network): keep the original unless the server already said it is gone; then
    // this unverified candidate is the better guess.
    if (found == null) return refused ? candidate : candidates[0];
    refused = true;
  }
  return null;
}

/**
 * Does this file exist on the server? HEAD request: 2xx = yes, 404/410 = no, anything else (another
 * status, CORS or network failure) = unknown.
 *
 * @param {string} url
 * @returns {Promise<boolean | null>}
 */
async function headExists(url) {
  try {
    const response = await fetch(url, { method: "HEAD" });
    if (response.ok) return true;
    if (response.status === 404 || response.status === 410) return false;
    return null;
  } catch {
    return null;
  }
}

/** Folder part of a URL or path, with its trailing slash ("" when there is none). Query/hash ignored. */
function folderOf(url) {
  const clean = String(url).split(/[?#]/)[0];
  return clean.slice(0, clean.lastIndexOf("/") + 1);
}

/** Same rule as MTLLoader's MaterialCreator: absolute http(s) URLs stay, the rest is appended to the base. */
function joinTextureUrl(base, url) {
  if (/^https?:\/\//i.test(url)) return url;
  return base + url;
}

/**
 * @param {FileLoader} loader
 * @param {string} url
 * @param {((loaded: number, total: number) => void) | undefined} onProgress
 * @returns {Promise<string>}
 */
function fetchText(loader, url, onProgress) {
  const progress = onProgress
    ? (/** @type {ProgressEvent} */ event) => onProgress(event.loaded ?? 0, event.total ?? 0)
    : undefined;
  return /** @type {Promise<string>} */ (loader.loadAsync(url, progress));
}

/**
 * Parses the .mtl and settles its textures before any of them is requested.
 *
 * @param {string} mtlText
 * @param {string} mtlUrl
 * @param {{ code: string, count?: number }[]} warnings
 */
async function prepareMaterials(mtlText, mtlUrl, warnings) {
  /** @type {Map<string, string>} three's texture URL (NFC) -> URL that exists */
  const redirects = new Map();
  const manager = new LoadingManager();
  manager.setURLModifier((url) => redirects.get(url) ?? url);
  const mtlLoader = new MTLLoader(manager);
  const materials = mtlLoader.parse(mtlText, folderOf(mtlUrl));

  /** @type {{ info: Record<string, any>, key: string, raw: string, url: string }[]} */
  const maps = [];
  for (const info of Object.values(materials.materialsInfo)) {
    for (const key of TEXTURE_KEYS) {
      const value = info[key];
      if (typeof value !== "string" || !value) continue;
      const path = materials.getTextureParams(value, {}).url;
      if (!path) continue;
      const raw = joinTextureUrl(materials.baseUrl, path);
      maps.push({ info, key, raw, url: raw.normalize("NFC") });
    }
  }

  /** @type {Map<string, Promise<string | null>>} */
  const lookups = new Map();
  for (const { url } of maps) {
    if (!lookups.has(url)) lookups.set(url, resolveTextureUrl(url, headExists));
  }
  /** @type {Map<string, string | null>} */
  const resolved = new Map();
  for (const [url, promise] of lookups) resolved.set(url, await promise);

  /** @type {Set<string>} */
  const missing = new Set();
  for (const { info, key, raw, url } of maps) {
    const target = resolved.get(url);
    if (target == null) {
      // MTLLoader never requests a map that is not in the material info.
      delete info[key];
      missing.add(url);
    } else if (target !== raw) {
      // MTLLoader asks for the URL as written in the .mtl (maybe NFD, e.g. from macOS): map that one.
      redirects.set(raw, target);
      redirects.set(url, target);
    }
  }
  if (missing.size > 0) {
    console.warn("journal-3d-viewer | Textures not found for the OBJ's .mtl:", [...missing]);
    warnings.push({ code: "texturesMissing", count: missing.size });
  }
  return materials;
}

/** @type {import("../core/registry.js").ModelLoader} */
export const objLoader = {
  id: "obj",
  extensions: ["obj"],
  /**
   * @param {string} url
   * @param {{ mtl?: unknown, onProgress?: (loaded: number, total: number) => void }} [options]
   */
  async load(url, options = {}) {
    /** @type {{ code: string, count?: number }[]} */
    const warnings = [];
    const fileLoader = new FileLoader();
    const onProgress = typeof options.onProgress === "function" ? options.onProgress : undefined;
    const text = await fetchText(fileLoader, url, onProgress);

    const explicit = typeof options.mtl === "string" ? options.mtl.trim() : "";
    const mtllib = explicit ? null : findMtllib(text);
    const mtlUrl = explicit || (mtllib ? folderOf(url) + mtllib.replace(/\\/g, "/") : "");

    const parser = new OBJLoader();
    let hasMaterials = false;
    if (mtlUrl) {
      let mtlText = null;
      try {
        mtlText = await fetchText(new FileLoader(), mtlUrl, undefined);
      } catch (error) {
        console.warn(`journal-3d-viewer | Could not load the .mtl "${mtlUrl}"`, error);
      }
      let materials = null;
      if (typeof mtlText === "string") {
        try {
          materials = await prepareMaterials(mtlText, mtlUrl, warnings);
        } catch (error) {
          console.warn(`journal-3d-viewer | Could not read the .mtl "${mtlUrl}"`, error);
        }
      }
      if (materials) parser.setMaterials(materials);
      else warnings.push({ code: "materialsMissing" });
      hasMaterials = !!materials;
    }

    const object = parser.parse(text);
    // OBJLoader's fallback material is white, which reads as "blown out" under the viewer's lights.
    // It creates one material per mesh, so recolouring them touches nothing shared.
    if (!hasMaterials) {
      object.traverse((child) => {
        const material = /** @type {any} */ (child).material;
        for (const m of Array.isArray(material) ? material : [material]) m?.color?.setHex(DEFAULT_OBJ_COLOR);
      });
    }
    return { object, animations: [], warnings };
  },
};
