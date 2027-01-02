# AGENTS.md — zt703s

Устройство-ориентированный проект по ZT-703S: OpenOSC v0.24.8 (не сток ZOYI) и свои плагины к нему. Лицензия проекта и производных — GPL-3.0-only.

## Overview

- `plugins/` — свои плагины OpenOSC: папка с `plugin.json` и C-исходниками, собирается в `.OPL`.
- `vendor/OpenOSC/` — git submodule `bve/OpenOSC`, закреплён на теге `v0.24.8`; здесь же SDK плагинов и ABI.
- `docs/` — инструкции (установка OpenOSC на прибор, карта защит).
- `scripts/` — сборка, гейт, тесты, установка git-хуков.
- `dist/` — собранные `.OPL` (в git не идут).
- `.local/` — служебные файлы: скачанные релизы, бэкапы прибора, черновики (в git не идут).

## Stack

| Слой | Технологии |
|---|---|
| Runtime | Node.js 24 (без npm-зависимостей, `node:test`) |
| Тулчейн плагинов | LLVM clang 22.1.8 (`wasm32`) + `wasm-ld`; `CLANG`/`WASM_LD` могут переопределять путь |
| SDK | `vendor/OpenOSC/sdk/plugins/osc-plugin.mjs` (OpenOSC v0.24.8) |
| Плагины | C11, freestanding, WebAssembly; скалярный DMM — ABI 0.1/0.2 (`osc_eval_v1`), расширения — ABI 0.3 (эксперимент) |
| Прибор | ZT-703S (STM32); целевая прошивка — OpenOSC v0.24.8 (pre-release) |

## Commands

Полный список npm-скриптов — в `package.json` (`npm run`). Неочевидные примеры:

```bash
mise run check                # полный гейт (= npm run gate)
npm run gate:fast             # статические шаги без сборки плагинов
npm run build                 # dist/SHUNT.OPL
npm run setup                 # submodule + git hooks (идемпотентно)

# SDK-команды напрямую (из корня проекта)
node vendor/OpenOSC/sdk/plugins/osc-plugin.mjs build plugins/shunt -o dist/SHUNT.OPL
node vendor/OpenOSC/sdk/plugins/osc-plugin.mjs eval dist/SHUNT.OPL 0.05 0.025
node vendor/OpenOSC/sdk/plugins/osc-plugin.mjs eval dist/SHUNT.OPL 0.05 --set "Shunt mohm=50"
node vendor/OpenOSC/sdk/plugins/osc-plugin.mjs build vendor/OpenOSC/sdk/plugins/examples/pressure -o .local/PRESSURE.OPL
```

## Architecture

- `plugins/shunt/` — первый плагин: `id: mavkas.shunt`, `source: dc_voltage`, `unit: A`, `decimals: 3`, параметр `Shunt mohm` (100 мОм по умолчанию, 1–1000); формула `I = V / (R/1000)`, нечисловые/неположительные R → `OSC_NAN`.
- `scripts/gate.mjs` — тонкая обёртка канонического движка (`scripts/gate-engine.mjs`); шаги — `scripts/gate.steps.mjs` (`docs-sync`, `registry-check`, `canon-check`, `required-files`, `no-ci-config`, `toolchain`, `tests`), проверки — `scripts/gate-checks.mjs`; `fast` — без `tests`. `scripts/gate.test.mjs` собирает плагины во временный каталог и проверяет `eval`.
- `scripts/build.mjs` — сборка `dist/SHUNT.OPL`; `scripts/setup.mjs`, `scripts/hooks-install.mjs` — окружение и хуки.
- `docs/device/openosc-install.md` — пошаговая установка OpenOSC v0.24.8 на прибор через Recovery (кнопки нажимает человек).
- `docs/quality/gates.md` — карта шагов гейта (сверяется шагом `docs-sync`).

## Critical rules

- **Только локальные гейты.** CI-воркфлоу не пишем и не добавляем (`.github/workflows`, GitLab CI и т.п. запрещены — ADR-021 harness). Шаг `no-ci-config` гейта падает, если такой файл появился.
- **GPL-3.0.** Проект — производная от OpenOSC (GPL-3.0). Свои C-файлы и скрипты помечать `SPDX-License-Identifier: GPL-3.0-only`; лицензия несовместимая с GPL-3.0 не добавляется.
- **Boot-блок неприкосновенен.** Никогда не писать и не предлагать запись в `0x08000000–0x0801FFFF` (заводской загрузчик и калибровка юнита). Прошивка ставится только штатными файлами OpenOSC (`.ZTK` Recovery / `.OSC`) через Recovery/USB.
- **Покупки и прошивка — не действия агента.** Агент готовит файлы, команды и пошаговую инструкцию; установку на прибор и нажатия кнопок делает пользователь после явного подтверждения.
- **USB-земля.** USB, CH1, CH2 и GEN делят землю: пока подключён USB, не подключать к разъёмам цепи с другим потенциалом.
- **Бэкапы юнита — только в `.local/`.** Файлы `FACTORY_BOOT_*.bin`, `settings.json` и прочие данные конкретного экземпляра не коммитить.
- **Не трогать `vendor/OpenOSC`.** Правки только в своих `plugins/`, `scripts/`, `docs/`; обновление SDK — отдельным осознанным коммитом (новый тег + пересборка/тесты).

## Quality gates

- «Готово» = `npm run gate` (или `mise run check`) зелёный **и** изменения закоммичены; pre-commit запускает `node scripts/gate.mjs`, push — без CI (только локально).
- Docs-only изменения (`.md`): достаточно `mise run docs-lint` из harness или беглой проверки; полный гейт — когда тронуты плагины, скрипты или конфиги.
- Гейт read-only: сборка в тестах идёт во временный каталог, исходники не меняются.
- Карта шагов — `docs/quality/gates.md`; новый шаг в `scripts/gate.steps.mjs` требует строки в карте.

## Boundaries

- Не править sibling-проекты (включая `harness`) без явной задачи; точечная запись в `harness/registry.yaml` и `harness/mise.toml` разрешена только для регистрации этого проекта.
- Не коммитить `.local/`, `dist/`, секреты и дампы калибровки.
- Не публиковать ничего в GitHub без явного «ок» (текущий remote — `mavkasgit/zt703s`).
