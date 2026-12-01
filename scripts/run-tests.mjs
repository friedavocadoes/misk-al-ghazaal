import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
const files = readdirSync(new URL("../tests/", import.meta.url))
  .filter((name) => name.endsWith(".test.cjs"))
  .map((name) => new URL(`../tests/${name}`, import.meta.url));
const result = spawnSync(
  process.execPath,
  ["--test", "--test-concurrency=2", ...files.map(fileURLToPath)],
  { stdio: "inherit", env: process.env },
);
process.exitCode = result.status ?? 1;
