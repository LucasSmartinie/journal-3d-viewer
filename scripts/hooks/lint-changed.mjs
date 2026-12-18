// PostToolUse hook (Edit/Write): formats and lints the file the agent just changed.
// Exit code 2 sends stderr back to Claude so it fixes the problem right away.
import path from "node:path";
import { ESLint } from "eslint";
import * as prettier from "prettier";
import { readFile, writeFile } from "node:fs/promises";
import { readHookInput } from "./read-input.mjs";

if (process.env.CLAUDE_PROJECT_DIR) process.chdir(process.env.CLAUDE_PROJECT_DIR);

const input = await readHookInput();
const filePath = input?.tool_input?.file_path;
if (!filePath) process.exit(0);

const root = process.cwd();
const rel = path.relative(root, path.resolve(filePath));
if (rel.startsWith("..") || rel.startsWith("node_modules") || rel.startsWith("dist")) process.exit(0);

const ext = path.extname(rel);
if ([".js", ".mjs", ".cjs", ".json", ".css", ".md", ".yml", ".yaml"].includes(ext)) {
  const info = await prettier.getFileInfo(rel, { ignorePath: ".prettierignore" });
  if (!info.ignored && info.inferredParser) {
    const source = await readFile(rel, "utf8");
    const options = (await prettier.resolveConfig(rel)) ?? {};
    const formatted = await prettier.format(source, { ...options, filepath: rel });
    if (formatted !== source) await writeFile(rel, formatted);
  }
}

if (![".js", ".mjs", ".cjs"].includes(ext)) process.exit(0);

const eslint = new ESLint({ fix: true });
if (await eslint.isPathIgnored(rel)) process.exit(0);
const results = await eslint.lintFiles([rel]);
await ESLint.outputFixes(results);
const errors = results.flatMap((r) => r.messages.filter((m) => m.severity === 2));
if (errors.length === 0) process.exit(0);

const lines = errors.map((m) => `${rel}:${m.line}:${m.column} ${m.ruleId ?? ""}: ${m.message}`);
process.stderr.write(
  `ESLint found ${errors.length} error(s). Fix them before continuing:\n${lines.join("\n")}\n`,
);
process.exit(2);
