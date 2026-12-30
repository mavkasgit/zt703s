// Idempotent setup: init the OpenOSC submodule and enable project git hooks.
import { execFileSync } from "node:child_process";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

function run(args) {
  execFileSync("git", args, { cwd: root, stdio: "inherit" });
}

run(["submodule", "update", "--init", "--recursive"]);
run(["config", "core.hooksPath", ".githooks"]);
console.log("setup: ok");
