# 12. Переезд с Vercel в Яндекс Облако

Причина: `*.vercel.app` не открывается из России без VPN (проверил владелец с телефона). Владелец утвердил схему:
один адрес API Gateway (`*.apigw.yandexcloud.net`): статика из Object Storage, `POST /api/plan` → Cloud Function (Node.js 22, ru-central1). Ключи — в Lockbox, функция получает их как переменные окружения через `--secret` (значения в репозиторий и в скрипты не попадают). Redis остаётся Upstash (переменные `KV_REST_API_URL`, `KV_REST_API_TOKEN` — тоже из Lockbox).

## Сделать
1. **Ядро без платформы.** Логику из `api/plan.ts` вынести в `api/_lib/handle-plan.ts`: `handlePlan(method: string, body: unknown, clientIp: string | undefined): Promise<{ status: number; headers?: Record<string,string>; body: unknown }>` — то же поведение: 405 с `Allow: POST`, 400 на валидацию, 429 на лимит IP, цепочка ГигаЧат → YandexGPT → сценарий, тот же лог `{provider,status,ms,tokens,reason}`. Тесты `api/_lib/plan.test.ts` перевести на `handlePlan`.
2. **Обработчик Яндекса** `api/index.ts`: `export const handler = async (event) => …` в формате Cloud Functions за API Gateway: тело из `event.body` (учесть `event.isBase64Encoded`), JSON-разбор (битый JSON → 400), метод `event.httpMethod`, IP — только из `event.requestContext.identity.sourceIp` (заголовки `x-forwarded-for`/`x-real-ip` не использовать — их может подставить клиент). Ответ `{ statusCode, headers: {'Content-Type':'application/json; charset=utf-8', ...}, body: JSON.stringify(...) }`. Тест на обработчик: base64-тело, битый JSON, IP из requestContext, игнор заголовка `x-forwarded-for`.
3. **Сборка функции:** `npm run build:function` — компилирует `api/` (без тестов) в `build/function/` как ESM, кладёт туда `package.json` с `"type":"module"`, точка входа `index.handler`. Зависимостей во время работы нет (только `fetch` и `node:*`). `build/` — в `.gitignore`. `npm run build` по-прежнему проверяет типы `api/`.
4. **Спецификация шлюза** `deploy/gateway.yaml` (OpenAPI 3 + `x-yc-apigateway-integration`), с подстановкой `${BUCKET}`, `${FUNCTION_ID}`, `${SA_ID}`:
   - `POST /api/plan` → `cloud_functions`, `function_id`, `service_account_id`, `payload_format_version: "1.0"`;
   - `GET /` → `object_storage` `index.html`;
   - `GET /{file+}` → `object_storage` `{file}`, `error_object: index.html`.
   Остальные методы на `/api/plan` должны доходить до функции (чтобы она отвечала 405) — используй `x-yc-apigateway-any-method` для этого пути.
5. **Скрипт выкладки** `deploy/deploy.sh` (bash, `set -euo pipefail`): читает несекретные идентификаторы из `deploy/.env.deploy` (в `.gitignore`; в репозиторий — `deploy/.env.deploy.example` с именами: `YC_FOLDER_ID, BUCKET, FUNCTION_NAME, SA_ID, LOCKBOX_SECRET_ID, GATEWAY_NAME`). Шаги: `npm run build` → `npm run build:function` → загрузка `dist/` в бакет (`yc storage s3 cp --recursive` или `yc storage s3api`; у `index.html` — `Cache-Control: no-cache`, у `assets/` — долгий кеш) → zip `build/function` → `yc serverless function version create` (runtime nodejs22, entrypoint `index.handler`, memory 256m, execution-timeout 25s, service-account-id, `--secret` для каждого ключа: `environment-variable=ИМЯ,id=$LOCKBOX_SECRET_ID,key=ИМЯ` для GIGACHAT_AUTH_KEY, YANDEX_API_KEY, YANDEX_FOLDER_ID, KV_REST_API_URL, KV_REST_API_TOKEN; плюс обычная `--environment GIGACHAT_SCOPE=GIGACHAT_API_PERS`) → `yc serverless api-gateway update --spec` с подставленными значениями (через `envsubst` или sed). Бинарь `yc` — из `$YC` или `yc` в PATH. Скрипт сам ресурсы не создаёт (их создаст ведущий один раз), только выкладывает.
6. Клиент `src/api/plan.ts` по-прежнему ходит на относительный `/api/plan` — проверь, что так и есть.
7. Vercel пока не удалять (`vercel.json`, `@vercel/node`, `api/plan.ts` можно оставить как тонкую обёртку над `handlePlan`) — удалим после проверки на новом адресе.

## Не трогать
`src/` (кроме проверки п. 6), `.tasks/`, `AI_WORKLOG.md`, `.env*` (кроме добавления в `.gitignore`). Не устанавливать пакеты, не запускать `yc`, не деплоить.

## Проверка
`npm test`, `npm run build`, `npm run build:function` (в `build/function/index.js` есть `export const handler` / `export { handler }`), `bash -n deploy/deploy.sh`.
