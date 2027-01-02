# Карта защит — zt703s

Один вход: `npm run gate` (`mise run check`). Быстрый ярус: `npm run gate:fast`. Реализация —
канонический движок `scripts/gate-engine.mjs` + шаги `scripts/gate.steps.mjs`, проверки
`scripts/gate-checks.mjs`; read-only (сборка в тестах идёт во временный каталог ОС).
CI-воркфлоу не используются (ADR-021 harness), pre-commit запускает `node scripts/gate.mjs`.

<!-- gate-steps:start -->

| Шаг | Ярус | Что ловит | Где ещё живёт | Блокирует | Доказано падает |
|---|---|---|---|---|---|
| `docs-sync` | fast | шаг в `STEPS` без строки в этой карте и наоборот | `gate:fast`, `gate` | да | — |
| `registry-check` | fast | версия в `tools.json` расходится с пином или инструмент без места запуска | `gate:fast`, `gate` | да | — |
| `canon-check` | fast | канонические копии гейта разошлись с `scripts/gate-canon.json` | `gate:fast`, `gate` | да | — |
| `required-files` | fast | пропал или опустел обязательный файл проекта, SDK, лицензии или карты | `gate:fast`, `gate`, `pre-commit` | да | удалить или обнулить обязательный файл |
| `no-ci-config` | fast | в дереве появился CI-конфиг (`.github/workflows`, `.gitlab-ci.yml`, `Jenkinsfile` и т.п.) | `gate:fast`, `gate`, `pre-commit` | да | создать `.github/workflows/ci.yml` |
| `toolchain` | fast | нет `clang` с целью `wasm32` или `wasm-ld` | `gate:fast`, `gate`, `pre-commit` | да | убрать LLVM или сломать `CLANG` |
| `tests` | gate | ошибка сборки `shunt`/`pressure` или неверный `eval`/`info` | `npm test`, `npm run build` | да | изменить формулу или параметр плагина |

<!-- gate-steps:end -->

## Где живут проверки

- `npm run gate` — полный локальный гейт (fast + `tests`); `npm run gate:fast` — статические шаги.
- `.githooks/pre-commit` → `node scripts/gate.mjs` (включается `npm run hooks:install` или `npm run setup`).
- `npm run test` — сборка плагинов во временный каталог и проверки `eval`/`info` без записи в дерево проекта.
- `npm run build` — только сборка `dist/SHUNT.OPL` (артефакт в `.gitignore`).
- CI нет и не создаётся: если появится `.github/workflows` или другой CI-конфиг, шаг `no-ci-config` покраснеет.
