# zt703s

Рабочая папка по прибору **ZOYI ZT-703S**: открытая прошивка [OpenOSC](https://github.com/bve/OpenOSC) v0.24.8 (не сток ZOYI), свои плагины `.OPL` и инструкции по установке.

Проект — производная от OpenOSC, распространяется под **GPL-3.0-only** (см. `LICENSE`). Исходники OpenOSC закреплены в `vendor/OpenOSC` как git submodule на теге `v0.24.8` (commit `4b2ed0d`).

## Структура

| Путь | Что там |
|---|---|
| `plugins/shunt/` | первый плагин `mavkas.shunt` — ток через внешний шунт по падению напряжения (DMM, `dc_voltage` → `A`) |
| `vendor/OpenOSC/` | submodule: SDK плагинов (`sdk/plugins/`), ABI (`include/openosc/plugin/abi.h`), исходники прошивки |
| `scripts/` | `gate.mjs` (локальный гейт), `sdk.mjs`, `llvm.mjs`, `build.mjs`, `setup.mjs`, `gate.test.mjs` |
| `docs/quality/gates.md` | карта шагов гейта |
| `docs/device/openosc-install.md` | пошаговая установка OpenOSC v0.24.8 на прибор через Recovery |
| `docs/device/openosc-dmm.md` | практический гайд по мультиметру OpenOSC: клавиши, щупы, схемы, плагин `SHUNT` |
| `docs/device/openosc-dmm.html` | иллюстрированная HTML-версия гайда со схемами и калькулятором шунта |
| `dist/` | собранные `.OPL` (в git не идут) |
| `.local/` | релизы для прибора, бэкапы юнита, черновики (в git не идут) |

## Требования

- Node.js 22.2+ (проверено на 24.22.3);
- LLVM `clang` 22.1.8 с целью `wasm32` и `wasm-ld` (ищутся в `PATH`, в `%LOCALAPPDATA%\Programs\LLVM\bin` и `C:\Program Files\LLVM\bin`; можно задать `CLANG`/`WASM_LD`);
- `git`, `mise` (для задач `mise run ...`).

## Команды

```bash
mise trust && mise run setup      # submodule vendor/OpenOSC + git-хуки
mise run check                    # полный гейт (= npm run gate)
npm run gate:fast                 # статические шаги: файлы, no-ci-config, toolchain, gates-doc
npm run build                     # собрать dist/SHUNT.OPL
npm run test                      # сборка плагинов в temp + eval-проверки

# SDK напрямую
node vendor/OpenOSC/sdk/plugins/osc-plugin.mjs build plugins/shunt -o dist/SHUNT.OPL
node vendor/OpenOSC/sdk/plugins/osc-plugin.mjs eval dist/SHUNT.OPL 0.05 0.025
node vendor/OpenOSC/sdk/plugins/osc-plugin.mjs eval dist/SHUNT.OPL 0.05 --set "Shunt mohm=50"
node vendor/OpenOSC/sdk/plugins/osc-plugin.mjs info dist/SHUNT.OPL
```

## Плагин `shunt`

Скалярный DMM-плагин (ABI 0.1/0.2, `osc_eval_v1`): в режиме измерения DC-напряжения пересчитывает падение на шунте в ток.

- `id`: `mavkas.shunt`, `name`: `Shunt current`, `source`: `dc_voltage`, `unit`: `A`, `decimals`: `3`;
- параметр `Shunt mohm`: по умолчанию 100 мОм, диапазон 1–1000 мОм (шаг задаёт прошивка);
- формула: `I = V / (R_mohm / 1000)`; при `R <= 0` результат `--`.

Пример: 50 мВ на 100 мОм → `0.500 A`; 50 мВ на 50 мОм → `1.000 A`.

## Установка на прибор

OpenOSC ставится на прибор через заводской USB-апдейтер и Recovery: сначала `OpenOSC-Recovery-ZT703S-v0.24.8.ZTK`, затем `OpenOSC-Firmware-ZT703S-v0.24.8.OSC`. Пошаговая инструкция и предупреждения (boot-блок, USB-земля) — в [`docs/device/openosc-install.md`](docs/device/openosc-install.md).

Плагин `.OPL` кладётся в `/openosc/PLUGINS/` на приборе и включается в **Settings → Plugins** (отдельно от установки прошивки).

## Гейты

Гейт только локальный: `npm run gate` / `mise run check`, pre-commit запускает `node scripts/gate.mjs`. CI-воркфлоу не используются (ADR-021 harness), шаг `no-ci-config` падает при появлении `.github/workflows` или аналогичного конфига.

## Лицензия

GPL-3.0-only. См. [`LICENSE`](LICENSE) и [`AGENTS.md`](AGENTS.md).
