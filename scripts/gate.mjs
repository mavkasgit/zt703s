#!/usr/bin/env node
// Read-only local gate for zt703s. No CI workflows: everything runs here (ADR-021).
// Usage: node scripts/gate.mjs [fast]
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const REQUIRED_FILES = [
  "AGENTS.md",
  "README.md",
  "GLOSSARY.md",
  "LICENSE",
  "package.json",
  "mise.toml",
  ".gitignore",
  ".githooks/pre-commit",
  "docs/quality/gates.md",
  "docs/device/openosc-install.md",
  "plugins/shunt/plugin.json",
  "plugins/shunt/shunt.c",
  "scripts/gate.mjs",
  "scripts/gate.test.mjs",
  "scripts/sdk.mjs",
  "scripts/llvm.mjs",
  "scripts/build.mjs",
  "scripts/setup.mjs",
  "scripts/hooks-install.mjs",
  "vendor/OpenOSC/sdk/plugins/osc-plugin.mjs",
  "vendor/OpenOSC/include/openosc/plugin/abi.h",
  "vendor/OpenOSC/LICENSE",
];

const CI_NAMES = new Set([".gitlab-ci.yml", "Jenkinsfile", "azure-pipelines.yml", ".circleci", ".travis.yml"]);
const SKIP_DIRS = new Set([".git", "vendor", "node_modules", "dist", ".local"]);

function walk(dir, found = []) {
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) continue;
    const full = join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      if (entry === "workflows" && dirname(full) === join(ROOT, ".github")) found.push(relative(ROOT, full));
      walk(full, found);
    } else if (CI_NAMES.has(entry) || /\.ya?ml$/i.test(entry) && dirname(full) === join(ROOT, ".github", "workflows")) {
      found.push(relative(ROOT, full));
    }
  }
  return found;
}

export const STEPS = [
  {
    name: "required-files",
    tier: "fast",
    run() {
      const missing = REQUIRED_FILES.filter((file) => !existsSync(join(ROOT, file)) || statSync(join(ROOT, file)).size === 0);
      if (missing.length) throw new Error(`missing or empty: ${missing.join(", ")}`);
    },
  },
  {
    name: "no-ci-config",
    tier: "fast",
    run() {
      const found = walk(ROOT);
      if (found.length) throw new Error(`CI config is forbidden (ADR-021): ${found.join(", ")}`);
    },
  },
  {
    name: "toolchain",
    tier: "fast",
    async run() {
      const { findToolchain } = await import("./llvm.mjs");
      const { clang, linker } = findToolchain();
      console.log(`         clang: ${clang}`);
      console.log(`         wasm-ld: ${linker}`);
    },
  },
  {
    name: "tests",
    tier: "gate",
    run() {
      const result = spawnSync(process.execPath, ["--test", "scripts/gate.test.mjs"], { cwd: ROOT, encoding: "utf8" });
      if (result.status !== 0) throw new Error(`${result.stdout ?? ""}${result.stderr ?? ""}`.trim());
    },
  },
  {
    name: "gates-doc",
    tier: "fast",
    run() {
      const doc = readFileSync(join(ROOT, "docs", "quality", "gates.md"), "utf8");
      const missing = STEPS.filter((step) => !doc.includes(`\`${step.name}\``)).map((step) => step.name);
      if (missing.length) throw new Error(`step missing in docs/quality/gates.md: ${missing.join(", ")}`);
    },
  },
];

export async function runGate({ fast = false } = {}) {
  const steps = STEPS.filter((step) => !fast || step.tier === "fast");
  let failed = 0;
  console.log(`gate: ${fast ? "fast " : ""} (zt703s=${ROOT})`);
  for (const step of steps) {
    try {
      await step.run();
      console.log(`[OK     ] ${step.name}`);
    } catch (error) {
      failed += 1;
      console.log(`[FAIL   ] ${step.name} — ${String(error.message).split("\n")[0]}`);
      const details = String(error.message).split("\n").slice(1);
      for (const line of details.slice(0, 12)) console.log(`         ${line}`);
    }
  }
  if (failed) {
    console.log(`GATE RED: ${failed} of ${steps.length} steps failed`);
    process.exitCode = 1;
  } else {
    console.log("gate: ok");
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  await runGate({ fast: process.argv.includes("fast") });
}
