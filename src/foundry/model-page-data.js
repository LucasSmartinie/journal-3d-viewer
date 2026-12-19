const { TypeDataModel } = foundry.abstract;
const { FilePathField, NumberField, ObjectField, SchemaField, StringField } = foundry.data.fields;

/** Sub-type id as stored on the document (module id + the key declared in module.json). */
export const MODEL_PAGE_TYPE = "journal-3d-viewer.model";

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
      src: new FilePathField({
        categories: ["GRAPHICS"],
        required: true,
        nullable: false,
        blank: true,
        initial: "",
      }),
      mtl: new FilePathField({
        categories: ["GRAPHICS"],
        required: true,
        nullable: false,
        blank: true,
        initial: "",
      }),
      mode: new StringField({ required: true, nullable: false, blank: false, initial: "orbit" }),
      modeOptions: new ObjectField({ required: true, nullable: false, initial: {} }),
      // null = automatic framing. Only the explicit "save initial view" action writes it (golden rule 1).
      initialView: new SchemaField(
        {
          position: vectorField(),
          target: vectorField(),
          fov: new NumberField({ required: true, nullable: false, positive: true, initial: 45 }),
        },
        { required: true, nullable: true, initial: null },
      ),
      background: new StringField({ required: true, nullable: false, blank: true, initial: "" }),
      lighting: new StringField({ required: true, nullable: false, blank: false, initial: "studio" }),
    };
  }
}
