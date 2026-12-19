import js from "@eslint/js";
import globals from "globals";
import prettier from "eslint-config-prettier";

// Messages are written for the agent that reads them: say what is wrong and how to fix it.
const FOUNDRY_ONLY =
  "Foundry globals are only allowed in src/foundry/. Keep the core and plug-ins framework-free: " +
  "pass what you need in as a parameter from src/foundry/, or move this code there.";

const foundryGlobals = ["game", "foundry", "Hooks", "ui", "CONFIG", "canvas", "fromUuid"];

export default [
  { ignores: ["dist/", "node_modules/", "coverage/"] },
  js.configs.recommended,
  {
    files: ["**/*.js", "**/*.mjs", "**/*.cjs"],
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: "module",
      globals: { ...globals.browser },
    },
    rules: {
      "no-unused-vars": ["error", { argsIgnorePattern: "^_" }],
      "no-console": ["warn", { allow: ["warn", "error", "log"] }],
      eqeqeq: ["error", "smart"],
    },
  },
  {
    files: ["src/foundry/**/*.js"],
    languageOptions: {
      globals: Object.fromEntries(foundryGlobals.map((name) => [name, "readonly"])),
    },
  },
  {
    files: [
      "src/core/**/*.js",
      "src/loaders/**/*.js",
      "src/modes/**/*.js",
      "src/lighting/**/*.js",
      "src/catalogs.js",
    ],
    rules: {
      "no-restricted-globals": ["error", ...foundryGlobals.map((name) => ({ name, message: FOUNDRY_ONLY }))],
      "no-restricted-syntax": [
        "error",
        // Document writes look like doc.update({...}), doc.setFlag(...), doc.updateSource(...).
        // three.js calls such as controls.update() or timer.update(t) are fine and not matched.
        ...[
          "CallExpression[callee.property.name='update'][arguments.0.type='ObjectExpression']",
          "CallExpression[callee.property.name=/^(setFlag|unsetFlag|updateSource|updateEmbeddedDocuments)$/]",
        ].map((selector) => ({
          selector,
          message:
            "Golden rule: camera/view state never goes to a Foundry document (that would sync it to every " +
            "player). Keep it in the viewer's memory; only the GM sheet in src/foundry/ saves the initial camera.",
        })),
      ],
    },
  },
  {
    files: ["tests/**/*.js", "scripts/**/*.mjs", "*.config.js", "*.config.cjs", ".dependency-cruiser.cjs"],
    languageOptions: { globals: { ...globals.node } },
  },
  prettier,
];
