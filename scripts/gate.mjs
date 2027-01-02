#!/usr/bin/env node
// Тонкая обёртка гейта zt703s: данные шагов — gate.steps.mjs,
// CLI/прогон/JSON — канонический движок gate-engine.mjs (копия из канона).
import path from "node:path";
import { fileURLToPath } from "node:url";

import { gateEngine } from "./gate-engine.mjs";
import { STEPS } from "./gate.steps.mjs";

const { isMainModule, runGate } = gateEngine;

export { STEPS };

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export function main() {
  return runGate({
    root: ROOT,
    steps: STEPS,
    defaultTier: "gate",
    fastBudgetMs: 60_000,
  });
}

if (isMainModule(import.meta.url)) {
  main().then((code) => {
    process.exitCode = code;
  });
}
