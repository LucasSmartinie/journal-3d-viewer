// Stop hook: before the agent says "done", run the full fast check (lint, format, types,
// architecture, unit tests, build). If anything fails, Claude keeps working on it.
import { spawnSync } from "node:child_process";
import { readHookInput } from "./read-input.mjs";

if (process.env.CLAUDE_PROJECT_DIR) process.chdir(process.env.CLAUDE_PROJECT_DIR);

const input = await readHookInput();
// Avoid an endless loop: if we already blocked once in this stop sequence, let it stop.
if (input?.stop_hook_active) process.exit(0);

// Skip when nothing in the working tree changed (pure Q&A turns).
const status = spawnSync("git", ["status", "--porcelain"], { encoding: "utf8" });
if (status.status === 0 && status.stdout.trim() === "") process.exit(0);

const run = spawnSync("npm", ["run", "check", "--silent"], {
  encoding: "utf8",
  shell: process.platform === "win32",
  maxBuffer: 10 * 1024 * 1024,
});
if (run.status === 0) process.exit(0);

const tail = `${run.stdout}\n${run.stderr}`.trim().split("\n").slice(-60).join("\n");
process.stderr.write(
  `"npm run check" failed. Read the output below, fix the cause (do not weaken tests or lint rules), ` +
    `then finish.\n\n${tail}\n`,
);
process.exit(2);
