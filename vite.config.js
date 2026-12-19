import { defineConfig } from "vite";

/** Classes Foundry identifies by `constructor.name` (sheet registration id = `${scope}.${name}`). */
const NAMED_CLASSES = ["ModelPageSheet"];

/** Fails the build if minification renamed a class that Foundry identifies by name. */
const guardClassNames = {
  name: "journal-3d-viewer:guard-class-names",
  /** @param {unknown} _options @param {Record<string, any>} bundle */
  generateBundle(_options, bundle) {
    const code = Object.values(bundle)
      .filter((file) => file.type === "chunk")
      .map((file) => file.code)
      .join("\n");
    for (const name of NAMED_CLASSES) {
      if (!code.includes(`class ${name} `)) {
        this.error(
          `"class ${name}" is missing from the bundle: the minifier renamed it, which changes the Foundry ` +
            "sheet registration id. Keep build.rolldownOptions.output.keepNames enabled.",
        );
      }
    }
  },
};

// Builds one self-contained ES module that Foundry loads via module.json "esmodules".
// three.js is bundled inside (never exposed as a global) so it cannot clash with
// other modules that ship their own copy (3D Canvas, Dice So Nice).
export default defineConfig(({ mode }) => ({
  publicDir: false,
  plugins: [guardClassNames],
  build: {
    outDir: "dist",
    emptyOutDir: true,
    sourcemap: mode === "development",
    minify: mode !== "development",
    target: "es2022",
    rolldownOptions: {
      // Foundry builds the sheet registration id from the class name
      // (`journal-3d-viewer.ModelPageSheet`); minified names would break saved sheet preferences.
      output: { keepNames: true },
    },
    lib: {
      entry: "src/main.js",
      formats: ["es"],
      fileName: () => "main.mjs",
    },
  },
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.js"],
  },
}));
