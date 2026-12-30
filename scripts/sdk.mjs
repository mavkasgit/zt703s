// Thin wrapper around vendor/OpenOSC/sdk/plugins/osc-plugin.mjs.
import { spawnSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { toolchainEnv } from "./llvm.mjs";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
export const SDK = join(ROOT, "vendor", "OpenOSC", "sdk", "plugins", "osc-plugin.mjs");

function runSdk(args, { cwd = ROOT } = {}) {
  const result = spawnSync(process.execPath, [SDK, ...args], {
    cwd,
    encoding: "utf8",
    env: toolchainEnv(),
  });
  if (result.error) throw result.error;
  const output = `${result.stdout ?? ""}${result.stderr ?? ""}`.trim();
  if (result.status !== 0) {
    throw new Error(`osc-plugin.mjs ${args.join(" ")} failed (exit ${result.status}):\n${output}`);
  }
  return output;
}

export function buildPlugin(directory, outFile) {
  const dir = resolve(ROOT, directory);
  const out = resolve(outFile);
  mkdirSync(dirname(out), { recursive: true });
  const output = runSdk(["build", dir, "-o", out]);
  return { out, output };
}

export function evalPlugin(opl, readings, { set = [] } = {}) {
  const args = ["eval", resolve(opl)];
  for (const value of set) args.push("--set", value);
  args.push("--", ...readings.map(String));
  return runSdk(args);
}

export function infoPlugin(opl) {
  return runSdk(["info", resolve(opl)]);
}

export function lines(output) {
  return output
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("At most "));
}
