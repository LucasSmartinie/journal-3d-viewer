import {
  PAGE_DEFAULTS,
  clearsInitialView,
  initialViewClearedBySrcChange,
  validateModelSrc,
  validateMtlPath,
} from "../core/page-rules.js";

const { TypeDataModel } = foundry.abstract;
const { FilePathField, NumberField, ObjectField, SchemaField, StringField } = foundry.data.fields;

/** Sub-type id as stored on the document (module id + the key declared in module.json). */
export const MODEL_PAGE_TYPE = "journal-3d-viewer.model";

/**
 * Model file path. Keeps the core file picker of the GRAPHICS category (which also lists .fbx, .obj,
 * .stl...), but accepts only the extensions the page can show, with a translated message. Any origin
 * is fine (Data folder, S3, Forge, a pasted URL): only the extension is checked. Empty is handled by
 * `blank: true` before this runs. StringField's default `trim: true` trims the value in `clean()`, so
 * what is validated and saved has no surrounding spaces (the `<file-picker>` does not trim).
 */
class ModelFilePathField extends FilePathField {
  /**
   * @param {unknown} value
   * @param {object} _options
   */
  _validateType(value, _options) {
    const key = validateModelSrc(value);
    if (key) throw new Error(game.i18n?.localize(key) ?? key);
  }
}

/**
 * Material file of an OBJ page. Same GRAPHICS picker (it lists .mtl), but only empty or a `.mtl` path is
 * accepted, with a translated message. Trimmed like the model file. Empty = the OBJ's `mtllib` line.
 */
class MtlFilePathField extends FilePathField {
  /**
   * @param {unknown} value
   * @param {object} _options
   */
  _validateType(value, _options) {
    const key = validateMtlPath(value);
    if (key) throw new Error(game.i18n?.localize(key) ?? key);
  }
}

/** A `{x, y, z}` vector stored inside the initial view. */
function vectorField() {
  return new SchemaField({
    x: new NumberField({ required: true, nullable: false, initial: 0 }),
    y: new NumberField({ required: true, nullable: false, initial: 0 }),
    z: new NumberField({ required: true, nullable: false, initial: 0 }),
  });
}

/**
 * Data of a 3D model page (`system` of a `journal-3d-viewer.model` JournalEntryPage).
 * Schema and defaults follow "Page data" in docs/ARCHITECTURE.md. Every field has a default, so a
 * page created without data, or saved by an older version, stays valid (golden rule 8).
 */
export class ModelPageData extends TypeDataModel {
  static defineSchema() {
    return {
      src: new ModelFilePathField({
        categories: ["GRAPHICS"],
        required: true,
        nullable: false,
        blank: true,
        trim: true,
        initial: PAGE_DEFAULTS.src,
      }),
      mtl: new MtlFilePathField({
        categories: ["GRAPHICS"],
        required: true,
        nullable: false,
        blank: true,
        trim: true,
        initial: PAGE_DEFAULTS.mtl,
      }),
      mode: new StringField({ required: true, nullable: false, blank: false, initial: PAGE_DEFAULTS.mode }),
      // A function initial: every page gets its own mutable copy, never the frozen shared default.
      modeOptions: new ObjectField({
        required: true,
        nullable: false,
        initial: () => ({ ...PAGE_DEFAULTS.modeOptions }),
      }),
      // null = automatic framing. Only the explicit "save initial view" action writes it (golden rule 1).
      initialView: new SchemaField(
        {
          position: vectorField(),
          target: vectorField(),
          fov: new NumberField({ required: true, nullable: false, positive: true, initial: 45 }),
        },
        { required: true, nullable: true, initial: PAGE_DEFAULTS.initialView },
      ),
      background: new StringField({
        required: true,
        nullable: false,
        blank: true,
        initial: PAGE_DEFAULTS.background,
      }),
      lighting: new StringField({
        required: true,
        nullable: false,
        blank: false,
        initial: PAGE_DEFAULTS.lighting,
      }),
    };
  }

  /**
   * Changing the model file clears the initial view in the same update (spec F1, decision 03-3).
   * Runs on the client that requested the update, before the diff is computed, so the added
   * `initialView: null` is saved together with the new `src`.
   * @param {Record<string, any>} changes
   * @param {object} options
   * @param {any} user
   */
  async _preUpdate(changes, options, user) {
    const allowed = await super._preUpdate(changes, options, user);
    if (allowed === false) return false;
    if (clearsInitialView(changes.system, this)) changes.system.initialView = null;
  }

  /**
   * Tells the user who changed the file that the initial view was cleared. Other clients stay quiet.
   * @param {Record<string, any>} changed
   * @param {object} options
   * @param {string} userId
   */
  _onUpdate(changed, options, userId) {
    super._onUpdate(changed, options, userId);
    if (userId !== game.user.id) return;
    if (initialViewClearedBySrcChange(changed.system)) {
      ui.notifications.info(game.i18n.localize("JOURNAL3D.Page.InitialViewClearedBySrc"));
    }
  }
}
