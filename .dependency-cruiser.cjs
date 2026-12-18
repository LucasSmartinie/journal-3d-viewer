/** Architecture fitness test. Run: npm run arch */
module.exports = {
  forbidden: [
    {
      name: "core-is-framework-free",
      comment:
        "src/core, src/loaders and src/modes must not import src/foundry. Move Foundry-specific code to src/foundry/ " +
        "and pass values into the core as parameters.",
      severity: "error",
      from: { path: "^src/(core|loaders|modes)/" },
      to: { path: "^src/foundry/" },
    },
    {
      name: "core-does-not-know-plugins",
      comment:
        "The viewer core must not import specific loaders or modes; they are plug-ins registered in src/catalogs.js.",
      severity: "error",
      from: { path: "^src/core/" },
      to: { path: "^src/(loaders|modes)/" },
    },
    {
      name: "plugins-are-independent",
      comment:
        "A loader or mode must not import another loader or mode. Share code through src/core/ instead.",
      severity: "error",
      from: { path: "^src/(loaders|modes)/([^/]+)" },
      to: { path: "^src/(loaders|modes)/", pathNot: "^src/$1/$2" },
    },
    {
      name: "no-circular",
      severity: "error",
      from: {},
      to: { circular: true },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    exclude: { path: "node_modules" },
    moduleSystems: ["es6"],
  },
};
