import { defineConfig } from "vite";

// Builds one self-contained ES module that Foundry loads via module.json "esmodules".
// three.js is bundled inside (never exposed as a global) so it cannot clash with
// other modules that ship their own copy (3D Canvas, Dice So Nice).
export default defineConfig(({ mode }) => ({
  publicDir: false,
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
