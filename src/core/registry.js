/**
 * Plug-in catalogs. Loaders and display modes are registered here so new formats
 * or modes never require changes to the viewer core.
 *
 * @template {{ id: string }} T
 * @param {string} kind Human-readable catalog name, used in error messages.
 */
export function createRegistry(kind) {
  /** @type {Map<string, T>} */
  const items = new Map();

  return {
    kind,
    /** @param {T} item */
    register(item) {
      if (!item || typeof item.id !== "string" || item.id.length === 0) {
        throw new Error(`[${kind}] register() needs an object with a non-empty string "id".`);
      }
      if (items.has(item.id)) {
        throw new Error(`[${kind}] "${item.id}" is already registered. Use a unique id.`);
      }
      items.set(item.id, item);
      return item;
    },
    /** @param {string} id */
    get(id) {
      return items.get(id);
    },
    /** @param {string} id */
    has(id) {
      return items.has(id);
    },
    list() {
      return [...items.values()];
    },
  };
}

/**
 * @typedef {object} LoadedModel
 * @property {import("three").Object3D} object Root object to add to the scene.
 * @property {import("three").AnimationClip[]} animations Embedded clips (empty for OBJ).
 * @property {LoadWarning[]} [warnings] Partial load problems (the model still shows). Codes only; the
 *   host translates them. Omitted or [] when everything loaded.
 */

/**
 * @typedef {object} LoadWarning
 * @property {string} code e.g. "materialsMissing" (OBJ without its .mtl), "texturesMissing".
 * @property {number} [count] How many items the warning is about (e.g. missing textures).
 */

/**
 * @typedef {object} ModelLoader
 * @property {string} id
 * @property {string[]} extensions Lower-case, without the dot (e.g. "glb").
 * @property {(url: string, options?: Record<string, unknown>) => Promise<LoadedModel>} load
 */

/** Returns the lower-case extension of a path or URL, ignoring query and hash. */
export function extensionOf(path) {
  const clean = String(path).split(/[?#]/)[0];
  const dot = clean.lastIndexOf(".");
  const slash = clean.lastIndexOf("/");
  if (dot === -1 || dot < slash) return "";
  return clean.slice(dot + 1).toLowerCase();
}

export function createLoaderRegistry() {
  /** @type {ReturnType<typeof createRegistry<ModelLoader>>} */
  const base = createRegistry("loaders");
  return {
    ...base,
    /** @param {string} path */
    findForPath(path) {
      const ext = extensionOf(path);
      return base.list().find((loader) => loader.extensions.includes(ext));
    },
    supportedExtensions() {
      return base.list().flatMap((loader) => loader.extensions);
    },
  };
}
