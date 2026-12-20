/**
 * Stages a GitHub release of the module: checks the tag against the manifests and the CHANGELOG, copies
 * exactly the files Foundry needs into `release/stage/` (zipped by the release workflow), writes the
 * published `module.json` (download pointing at this tag's zip) and the release notes.
 *
 * Usage: node scripts/release.mjs vX.Y.Z   (run after `npm run build`)
 */
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

/** What the module zip holds; nothing else (no src, tests, node_modules, .claude). */
export const RELEASE_FILES = Object.freeze([
  "module.json",
  "dist",
  "styles",
  "templates",
  "lang",
  "README.md",
  "LICENSE",
  "CHANGELOG.md",
]);

const TAG = /^v(\d+\.\d+\.\d+)$/;

/**
 * @param {{ tag: string, moduleVersion: unknown, packageVersion: unknown }} versions
 * @returns {string[]} Problems found; empty when the tag is `v<version>` of both manifests.
 */
export function checkVersions({ tag, moduleVersion, packageVersion }) {
  const match = TAG.exec(tag ?? "");
  if (!match) return [`Tag "${tag}" is not v<major>.<minor>.<patch>.`];
  const version = match[1];
  const problems = [];
  if (moduleVersion !== version)
    problems.push(`Tag ${tag} does not match module.json version ${moduleVersion}.`);
  if (packageVersion !== version) {
    problems.push(`Tag ${tag} does not match package.json version ${packageVersion}.`);
  }
  return problems;
}

/**
 * The body of a version's CHANGELOG section (`## [X.Y.Z] ...` up to the next `## ` heading).
 * @param {string} changelog
 * @param {string} version
 * @returns {string | null} Trimmed body, or null when the section is missing or empty.
 */
export function changelogSection(changelog, version) {
  const lines = String(changelog).split(/\r?\n/);
  const start = lines.findIndex((line) => line.startsWith(`## [${version}]`));
  if (start < 0) return null;
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => line.startsWith("## "));
  const body = (end < 0 ? rest : rest.slice(0, end)).join("\n").trim();
  return body || null;
}

/**
 * The manifest attached to a release: `download` points at this tag's zip, so a version installed by
 * URL always downloads its own files; `manifest` stays on `latest` for updates.
 * @param {Record<string, any>} manifest
 * @param {string} tag
 * @returns {Record<string, any>}
 */
export function releaseManifest(manifest, tag) {
  const repo = String(manifest.url ?? "").replace(/\/+$/, "");
  return { ...manifest, download: `${repo}/releases/download/${tag}/module.zip` };
}

/**
 * @param {{ root: string, tag: string, outDir: string }} options
 */
export async function prepareRelease({ root, tag, outDir }) {
  const manifest = JSON.parse(await readFile(join(root, "module.json"), "utf8"));
  const pkg = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
  const problems = checkVersions({ tag, moduleVersion: manifest.version, packageVersion: pkg.version });
  const changelog = await readFile(join(root, "CHANGELOG.md"), "utf8").catch(() => "");
  const notes = changelogSection(changelog, String(manifest.version));
  if (!notes) problems.push(`CHANGELOG.md has no section for ${manifest.version}.`);
  if (!existsSync(join(root, "dist", "main.mjs")))
    problems.push("dist/main.mjs is missing: run npm run build.");
  for (const file of RELEASE_FILES) {
    if (!existsSync(join(root, file))) problems.push(`${file} is missing.`);
  }
  if (problems.length) throw new Error(`Cannot release ${tag}:\n- ${problems.join("\n- ")}`);

  const stage = join(outDir, "stage");
  await rm(outDir, { recursive: true, force: true });
  await mkdir(stage, { recursive: true });
  for (const file of RELEASE_FILES) {
    if (file === "module.json") continue;
    await cp(join(root, file), join(stage, file), { recursive: true });
  }
  const published = `${JSON.stringify(releaseManifest(manifest, tag), null, 2)}\n`;
  await writeFile(join(stage, "module.json"), published);
  await writeFile(join(outDir, "module.json"), published);
  await writeFile(join(outDir, "notes.md"), `${notes}\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const tag = process.argv[2] ?? "";
  prepareRelease({ root: process.cwd(), tag, outDir: join(process.cwd(), "release") }).then(
    () => console.log(`Release ${tag} staged in release/`),
    (error) => {
      console.error(error.message);
      process.exitCode = 1;
    },
  );
}
