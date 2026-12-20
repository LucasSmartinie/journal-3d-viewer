import { afterEach, describe, expect, it } from "vitest";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  RELEASE_FILES,
  changelogSection,
  checkVersions,
  prepareRelease,
  releaseManifest,
} from "../../scripts/release.mjs";

const REPO = "https://github.com/someone/journal-3d-viewer";
const MANIFEST = {
  id: "journal-3d-viewer",
  version: "1.2.3",
  url: REPO,
  manifest: `${REPO}/releases/latest/download/module.json`,
  download: `${REPO}/releases/latest/download/module.zip`,
};
const CHANGELOG = `# Changelog

## [Unreleased]

## [1.2.3] - 2026-12-20

### Added

- Thing one.

## [1.2.2] - 2026-12-01

- Old thing.
`;

describe("release files", () => {
  it("are exactly what the zip must hold", () => {
    expect([...RELEASE_FILES].sort()).toEqual(
      ["CHANGELOG.md", "LICENSE", "README.md", "dist", "lang", "module.json", "styles", "templates"].sort(),
    );
  });
});

describe("checkVersions", () => {
  it("accepts a tag v<version> that matches both manifests", () => {
    expect(checkVersions({ tag: "v1.2.3", moduleVersion: "1.2.3", packageVersion: "1.2.3" })).toEqual([]);
  });

  it("reports a tag that does not match module.json or package.json", () => {
    expect(checkVersions({ tag: "v1.2.4", moduleVersion: "1.2.3", packageVersion: "1.2.3" })).toHaveLength(2);
    expect(checkVersions({ tag: "v1.2.3", moduleVersion: "1.2.3", packageVersion: "1.2.0" })).toHaveLength(1);
  });

  it("reports a tag that is not v<major>.<minor>.<patch>", () => {
    expect(
      checkVersions({ tag: "1.2.3", moduleVersion: "1.2.3", packageVersion: "1.2.3" }).length,
    ).toBeGreaterThan(0);
  });
});

describe("changelogSection", () => {
  it("returns the body of the version's section, without its heading", () => {
    expect(changelogSection(CHANGELOG, "1.2.3")).toBe("### Added\n\n- Thing one.");
  });

  it("returns null when the version has no section or it is empty", () => {
    expect(changelogSection(CHANGELOG, "9.9.9")).toBeNull();
    expect(changelogSection("## [1.0.0]\n\n## [0.9.0]\n- x", "1.0.0")).toBeNull();
  });
});

describe("releaseManifest", () => {
  it("points download at the zip of this tag and keeps manifest on latest", () => {
    const published = releaseManifest(MANIFEST, "v1.2.3");
    expect(published.download).toBe(`${REPO}/releases/download/v1.2.3/module.zip`);
    expect(published.manifest).toBe(MANIFEST.manifest);
    expect(MANIFEST.download).toBe(`${REPO}/releases/latest/download/module.zip`);
  });
});

describe("prepareRelease", () => {
  /** @type {string[]} */
  const dirs = [];
  afterEach(() => {
    for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true });
  });

  function fakeRepo({ version = "1.2.3", changelog = CHANGELOG } = {}) {
    const root = mkdtempSync(join(tmpdir(), "j3d-release-"));
    dirs.push(root);
    writeFileSync(join(root, "module.json"), JSON.stringify({ ...MANIFEST, version }));
    writeFileSync(join(root, "package.json"), JSON.stringify({ version }));
    writeFileSync(join(root, "CHANGELOG.md"), changelog);
    writeFileSync(join(root, "README.md"), "readme");
    writeFileSync(join(root, "LICENSE"), "MIT");
    for (const dir of ["dist", "styles", "templates", "lang", "src", "tests"]) {
      mkdirSync(join(root, dir));
      writeFileSync(join(root, dir, "file.txt"), dir);
    }
    writeFileSync(join(root, "dist", "main.mjs"), "bundle");
    return root;
  }

  it("stages only the release files, with the published manifest, plus module.json and notes beside it", async () => {
    const root = fakeRepo();
    const outDir = join(root, "release");

    await prepareRelease({ root, tag: "v1.2.3", outDir });

    expect(readdirSync(join(outDir, "stage")).sort()).toEqual([...RELEASE_FILES].sort());
    const staged = JSON.parse(readFileSync(join(outDir, "stage", "module.json"), "utf8"));
    const beside = JSON.parse(readFileSync(join(outDir, "module.json"), "utf8"));
    expect(staged.download).toBe(`${REPO}/releases/download/v1.2.3/module.zip`);
    expect(beside).toEqual(staged);
    expect(readFileSync(join(outDir, "stage", "dist", "main.mjs"), "utf8")).toBe("bundle");
    expect(readFileSync(join(outDir, "notes.md"), "utf8")).toContain("- Thing one.");
    expect(existsSync(join(outDir, "stage", "src"))).toBe(false);
    // The repository's own manifest is not touched.
    expect(JSON.parse(readFileSync(join(root, "module.json"), "utf8")).download).toBe(MANIFEST.download);
  });

  it("fails with a clear message when the tag does not match the version", async () => {
    const root = fakeRepo();
    await expect(prepareRelease({ root, tag: "v2.0.0", outDir: join(root, "release") })).rejects.toThrow(
      /v2\.0\.0/,
    );
  });

  it("fails when the CHANGELOG has no section for the version", async () => {
    const root = fakeRepo({ changelog: "# Changelog\n\n## [Unreleased]\n" });
    await expect(prepareRelease({ root, tag: "v1.2.3", outDir: join(root, "release") })).rejects.toThrow(
      /CHANGELOG/,
    );
  });

  it("fails when the build is missing", async () => {
    const root = fakeRepo();
    rmSync(join(root, "dist", "main.mjs"));
    await expect(prepareRelease({ root, tag: "v1.2.3", outDir: join(root, "release") })).rejects.toThrow(
      /dist\/main\.mjs/,
    );
  });
});

describe("release workflow", () => {
  const workflow = readFileSync(new URL("../../.github/workflows/release.yml", import.meta.url), "utf8");

  it("runs on version tags, checks the project, stages with the script and publishes the zip and manifest", () => {
    expect(workflow).toMatch(/tags:\s*\[?\s*["']v\*\.\*\.\*["']/);
    expect(workflow).toContain("contents: write");
    expect(workflow).toContain("npm run check");
    expect(workflow).toContain("node scripts/release.mjs");
    expect(workflow).toContain("gh release create");
    expect(workflow).toContain("release/module.zip");
    expect(workflow).toContain("release/module.json");
  });
});
