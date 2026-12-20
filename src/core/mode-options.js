/**
 * Options declared by a display mode, and the pure helper that turns saved `modeOptions` into the
 * values the mode receives. No Foundry here: labels and hints are translation keys that the host
 * localizes; nothing in this file translates.
 */

/**
 * One choice of a `choice` option.
 * @typedef {object} ModeOptionChoice
 * @property {string | number} value Value saved in `modeOptions`.
 * @property {string} label Translation key.
 */

/**
 * One option a display mode declares. The edit sheet builds its field from this; the viewer gets the
 * value resolved by `resolveModeOptions`.
 * @typedef {object} ModeOptionDescriptor
 * @property {string} key Saved as `modeOptions[key]`.
 * @property {"number" | "boolean" | "choice"} type
 * @property {number | boolean | string} default Used when the saved value is missing or invalid.
 * @property {number} [min] `number` only: lower limit (values below are raised to it).
 * @property {number} [max] `number` only: upper limit (values above are lowered to it).
 * @property {number} [step] `number` only: input step in the edit sheet.
 * @property {ModeOptionChoice[]} [choices] `choice` only: the accepted values.
 * @property {string} label Translation key.
 * @property {string} [hint] Translation key.
 */

/**
 * @param {unknown} value
 * @param {ModeOptionDescriptor} descriptor
 * @returns {number}
 */
function resolveNumber(value, descriptor) {
  let n = Number.NaN;
  if (typeof value === "number") n = value;
  else if (typeof value === "string" && value.trim() !== "") n = Number(value);
  if (!Number.isFinite(n)) return /** @type {number} */ (descriptor.default);
  if (typeof descriptor.min === "number" && n < descriptor.min) n = descriptor.min;
  if (typeof descriptor.max === "number" && n > descriptor.max) n = descriptor.max;
  return n;
}

/**
 * @param {unknown} value
 * @param {ModeOptionDescriptor} descriptor
 * @returns {boolean}
 */
function resolveBoolean(value, descriptor) {
  if (typeof value === "boolean") return value;
  if (value === "true" || value === "on") return true;
  if (value === "false") return false;
  return /** @type {boolean} */ (descriptor.default);
}

/**
 * @param {unknown} value
 * @param {ModeOptionDescriptor} descriptor
 * @returns {string | number}
 */
function resolveChoice(value, descriptor) {
  if (typeof value === "string" || typeof value === "number") {
    // Form values arrive as strings: compare as strings, return the declared value.
    const match = (descriptor.choices ?? []).find((c) => String(c.value) === String(value));
    if (match) return match.value;
  }
  return /** @type {string | number} */ (descriptor.default);
}

/** @type {Record<ModeOptionDescriptor["type"], (value: unknown, d: ModeOptionDescriptor) => unknown>} */
const RESOLVERS = {
  number: resolveNumber,
  boolean: resolveBoolean,
  choice: resolveChoice,
};

/**
 * Turns the saved options of a page into the options its mode expects: fills defaults, converts
 * types, clamps numbers to `min`/`max`, replaces invalid choices with the default and drops keys the
 * mode does not declare. Never changes `raw`; always returns a new object.
 *
 * @param {ModeOptionDescriptor[] | undefined | null} descriptors Options the mode declares.
 * @param {unknown} raw Saved `modeOptions` (anything; non-objects count as empty).
 * @returns {Record<string, unknown>}
 */
export function resolveModeOptions(descriptors, raw) {
  /** @type {Record<string, unknown>} */
  const source = raw && typeof raw === "object" ? /** @type {Record<string, unknown>} */ (raw) : {};
  /** @type {Record<string, unknown>} */
  const out = {};
  for (const descriptor of descriptors ?? []) {
    const resolve = RESOLVERS[descriptor.type];
    if (!resolve) continue;
    const value = Object.hasOwn(source, descriptor.key) ? source[descriptor.key] : undefined;
    out[descriptor.key] = resolve(value, descriptor);
  }
  return out;
}

/**
 * @typedef {object} AppliedMode
 * @property {string} id Mode id.
 * @property {Record<string, unknown>} options Resolved options (see resolveModeOptions).
 */

/**
 * Whether a host must call `viewer.setMode` again on re-render: the page's mode id or any resolved
 * option changed since the mode was last applied. Key order does not matter (options are flat).
 * @param {AppliedMode | null} prev What was applied last (null: nothing yet).
 * @param {AppliedMode} next What the page asks for now.
 * @returns {boolean}
 */
export function modeChanged(prev, next) {
  if (!prev || prev.id !== next.id) return true;
  const a = prev.options ?? {};
  const b = next.options ?? {};
  const keys = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return true;
  return keys.some((key) => !Object.hasOwn(b, key) || !Object.is(a[key], b[key]));
}
