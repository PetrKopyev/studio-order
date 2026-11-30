# Задание 01 — каркас приложения и движок сценария

Проект: интерактивное веб-приложение «Заказ в студию» (тестовое для студии MOX). Пользователь играет менеджера студии, ведёт заказ клиента через конвейер разработчика с ИИ-агентами; решения пользователя меняют ход и итог. Стек: Vue 3 + Vite + TypeScript (уже есть в папке), Vercel (серверные функции в /api на TypeScript), Vitest, Playwright. Пакеты уже установлены, новые не ставь.

Тексты и визуальный стиль пока НЕ утверждены — пиши заглушки, без придуманных фактов о разработчике, без стилизации сверх базовой читаемой вёрстки.

## Сделать

1. `src/scenario/types.ts` — типы сценария:
   - `Scene` { id, title, body (строка), stage (одно из: 'brief' | 'plan' | 'code' | 'review' | 'deploy' | 'monitor' | 'final'), choices: Choice[] }
   - `Choice` { id, label, next (id сцены), effects?: { flags?: string[]; quality?: number; speed?: number } }
   - `Scenario` { start: id, scenes: Record<id, Scene> }
   - `GameState` { sceneId, flags: string[], quality: number, speed: number, history: { sceneId, choiceId }[] }
2. `src/engine/engine.ts` — чистые функции без Vue: `initState(scenario)`, `choose(scenario, state, choiceId)` → новый state (не мутировать входной; неизвестный choiceId — ошибка), `isFinal(scene)`. Финал выбирается так: у сцены stage 'final' может быть несколько вариантов; сделай `pickFinal(state, finals: FinalRule[])`, где `FinalRule` { sceneId, when: { flag?: string; minQuality?: number } }, первый подходящий, последний — без условий.
3. `src/scenario/demo.ts` — заглушка из 4 сцен (бриф → выбор «с ревью» / «без ревью» → два разных финала) с текстами-плейсхолдерами вида «[текст сцены]».
4. `src/composables/useGame.ts` — реактивная обёртка над движком (state, текущая сцена, choose, restart).
5. Экраны (`src/components/`): `IntroScreen`, `SceneScreen` (показывает этап конвейера и кнопки выбора), `FinalScreen`, `AiWorkflowScreen`, `StackScreen` (две последние — заглушки). Переключение через простое состояние в `App.vue`, без vue-router; из любого экрана доступны «AI Workflow» и «Стек» (навигация вверху), назад — в игру с сохранением состояния.
6. `api/plan.ts` — серверная функция Vercel (`@vercel/node`): только POST, тело `{ request: string }`, обрезка пробелов, пусто или длиннее 300 символов — 400 с JSON-ошибкой. Пока возвращает `{ source: 'scenario', plan: { steps: string[], risks: string[] } }` из заглушки. Провайдеров ИИ НЕ подключать. Логику валидации вынеси в `api/_lib/validate.ts` (чистая функция).
7. Тесты Vitest: `src/engine/engine.test.ts` (переходы, эффекты, неизменяемость, ошибка на неизвестный выбор, pickFinal), `api/_lib/validate.test.ts`. Конфиг vitest в `vite.config.ts` (environment node для этих тестов достаточно). Скрипт `"test": "vitest run"` в package.json.
8. Удали демо-компонент Vite (`HelloWorld.vue`, его ассеты) и стили-шаблоны Vite; базовая вёрстка: одна колонка, max-width ~720px, нормально на ширине 390 и 1280.

## Критерии готовности

- `npm run build` и `npm test` проходят без ошибок.
- Нет `any`, нет закомментированного кода, комментариев по минимуму.
- Не трогать `AI_WORKLOG.md`, `.tasks/`, `.git`. Не коммитить. Не читать и не создавать `.env*` с реальными значениями.

В конце перечисли изменённые файлы и что в каждом.
