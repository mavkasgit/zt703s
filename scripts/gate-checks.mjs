#!/usr/bin/env node
// Проверки zt703s, вынесенные в отдельные команды для канонического движка гейта.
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
  "scripts/gate.steps.mjs",
  "scripts/gate-checks.mjs",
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
    } else if (
      CI_NAMES.has(entry) ||
      (/\.ya?ml$/i.test(entry) && dirname(full) === join(ROOT, ".github", "workflows"))
    ) {
      found.push(relative(ROOT, full));
    }
  }
  return found;
}

function requiredFiles() {
  const missing = REQUIRED_FILES.filter(
    (file) => !existsSync(join(ROOT, file)) || statSync(join(ROOT, file)).size === 0,
  );
  if (missing.length) throw new Error(`missing or empty: ${missing.join(", ")}`);
}

function noCiConfig() {
  const found = walk(ROOT);
  if (found.length) throw new Error(`CI config is forbidden (ADR-021): ${found.join(", ")}`);
}

async function toolchain() {
  const { findToolchain } = await import("./llvm.mjs");
  const { clang, linker } = findToolchain();
  console.log(`clang: ${clang}`);
  console.log(`wasm-ld: ${linker}`);
}

const command = process.argv[2];
try {
  if (command === "required-files") requiredFiles();
  else if (command === "no-ci-config") noCiConfig();
  else if (command === "toolchain") await toolchain();
  else {
    console.error(`gate-checks: неизвестная проверка «${command ?? ""}»`);
    process.exit(2);
  }
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
