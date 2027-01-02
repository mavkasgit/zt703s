// Данные шагов гейта zt703s. Контракт — harness/templates/gate/CONTRACT.md.
export const STEPS = [
  {
    name: "docs-sync",
    tier: "fast",
    command: "node scripts/check-docs.mjs",
    what: "шаг в STEPS без строки в docs/quality/gates.md и наоборот",
  },
  {
    name: "registry-check",
    tier: "fast",
    command: "node scripts/check-registry.mjs",
    what: "версия в tools.json расходится с пином или инструмент без места запуска",
  },
  {
    name: "canon-check",
    tier: "fast",
    command: "node scripts/check-canon.mjs",
    what: "канонические копии гейта разошлись с scripts/gate-canon.json (sha256)",
  },
  {
    name: "required-files",
    tier: "fast",
    command: "node scripts/gate-checks.mjs required-files",
    what: "пропал или опустел обязательный файл проекта, SDK, лицензии или карты",
  },
  {
    name: "no-ci-config",
    tier: "fast",
    command: "node scripts/gate-checks.mjs no-ci-config",
    what: "в дереве появился CI-конфиг (ADR-021 запрещает)",
  },
  {
    name: "toolchain",
    tier: "fast",
    command: "node scripts/gate-checks.mjs toolchain",
    what: "нет clang с целью wasm32 или wasm-ld",
  },
  {
    name: "tests",
    tier: "gate",
    command: "node --test scripts/gate.test.mjs",
    what: "ошибка сборки shunt/pressure или неверный eval/info плагина",
  },
];
