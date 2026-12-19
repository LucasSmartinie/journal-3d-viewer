/** Architecture fitness test. Run: npm run arch */
module.exports = {
  forbidden: [
    {
      name: "core-is-framework-free",
      comment:
        "src/core, src/loaders, src/modes and src/lighting must not import src/foundry. Move Foundry-specific code to src/foundry/ " +
        "and pass values into the core as parameters.",
      severity: "error",
      from: { path: "^src/(core|loaders|modes|lighting)/" },
      to: { path: "^src/foundry/" },
    },
    {
      name: "core-does-not-know-plugins",
      comment:
        "The viewer core must not import specific loaders, modes or lighting presets; they are plug-ins " +
        "registered in src/catalogs.js and passed into the viewer.",
      severity: "error",
      from: { path: "^src/core/" },
      to: { path: "^src/(loaders|modes|lighting)/" },
    },
    {
      name: "plugins-are-independent",
      comment:
        "A plug-in (loader, mode or lighting preset) must not import another plug-in. Share code through " +
        "src/core/ instead.",
      severity: "error",
      from: { path: "^src/(loaders|modes|lighting)/([^/]+)" },
      to: { path: "^src/(loaders|modes|lighting)/", pathNot: "^src/$1/$2" },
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
