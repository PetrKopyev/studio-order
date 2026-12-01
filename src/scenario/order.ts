import type { Scenario } from './types'

export const order: Scenario = {
  start: "intro",
  scenes: {
    intro: {
      id: "intro",
      stage: "intro",
      title: "",
      body: [
        {
          kind: "lead",
          text: "Пётр Копьев — AI-first разработчик. Это интерактивная история на 2 минуты: 6 решений, 3 финала. Проведи заказ клиента через мой конвейер — а в конце увидишь, почему со мной стоит работать.",
        },
        { text: "Пятница, 16:40. Ты менеджер в MOX. В рабочий чат падает сообщение от клиента." },
      ],
      choices: [ { id: "open", label: "Открыть заказ", next: "order" } ],
    },
    order: {
      id: "order",
      stage: "order",
      title: "Заказ",
      body: [
        {
          kind: "client",
          text: "Здравствуйте! Заявки с сайта теряются, менеджеры видят их через день. Хотим, чтобы заявка сразу попадала в CRM, а менеджеру приходило сообщение в Telegram. Сделаете к понедельнику?",
        },
      ],
      choices: [
        { id: "take", label: "Взять этот заказ", next: "brief" },
        { id: "custom", label: "Описать свой заказ", next: "custom" },
      ],
    },
    custom: {
      id: "custom",
      stage: "custom",
      title: "Описать свой заказ",
      body: [],
      choices: [
        { id: "back", label: "Назад", next: "order" },
        { id: "start", label: "Запустить конвейер", next: "brief", effects: { flags: [ "custom" ] } },
      ],
    },
    brief: {
      id: "brief",
      stage: "brief",
      title: "Бриф",
      body: [
        { kind: "aside", text: "Дальше — общий сценарий на примере заказа с CRM: так видно все развилки конвейера.", ifFlag: "custom" },
        { text: "Ты передаёшь заказ Петру. Он отвечает:" },
        { kind: "speaker", text: "„Беру. Можно я сначала задам клиенту три вопроса?“" },
      ],
      choices: [
        {
          id: "skip",
          label: "Не надо, всё понятно, начинай",
          next: "plan",
          outcome: [ { text: "Агенты уже пишут код. Запомним этот момент." } ],
          effects: { flags: [ "no_brief" ] },
        },
        {
          id: "ask",
          label: "Задавай",
          next: "plan",
          outcome: [
            {
              text: "1. Какая CRM: amoCRM или Битрикс24? 2. Что делать, если CRM недоступна? 3. Кто получает сообщение, если менеджер в отпуске?",
            },
            { text: "Клиент:" },
            { kind: "client", text: "«Битрикс24. Ой, про недоступность не думали.»" },
          ],
          effects: { flags: [ "brief", "queue" ], quality: 1 },
        },
      ],
    },
    plan: {
      id: "plan",
      stage: "plan",
      title: "План",
      body: [],
      choices: [
        {
          id: "single",
          label: "Одним заданием, пусть ИИ сделает всё сразу",
          next: "code",
          outcome: [ { text: "ИИ пишет 600 строк в одном файле. Работает? Непонятно." } ],
        },
        {
          id: "split",
          label: "Разбить на подзадачи для агентов",
          next: "code",
          outcome: [
            {
              text: "Вебхук с сайта → запись в Битрикс24 → сообщение в Telegram → очередь на случай сбоя. Две подзадачи агенты делают параллельно.",
              ifFlag: "brief",
            },
            {
              text: "Вебхук с сайта → запись в amoCRM → сообщение в Telegram → очередь на случай сбоя. Две подзадачи агенты делают параллельно.",
              ifNotFlag: "brief",
            },
          ],
          effects: { flags: [ "queue" ], quality: 1 },
        },
      ],
    },
    code: {
      id: "code",
      stage: "code",
      title: "Код",
      body: [
        { text: "Клиент пишет:", ifFlag: "no_brief" },
        { kind: "client", text: "„Кстати, у нас Битрикс, а не amo“.", ifFlag: "no_brief" },
        { text: "Половину кода — заново.", ifFlag: "no_brief" },
        { text: "Codex принёс код. В нём строчка" },
        { kind: "code", text: 'const BITRIX_TOKEN = "…"' },
        { text: "прямо в коде страницы. Комментарий ИИ:" },
        { kind: "ai", text: "„Так проще, всё работает“." },
      ],
      choices: [
        { id: "leave", label: "Работает же, оставить", next: "review", effects: { flags: [ "leak" ] } },
        {
          id: "server",
          label: "Вернуть: ключ на сервер",
          next: "review",
          outcome: [ { text: "Ключ уехал в переменные окружения сервера." } ],
          effects: { quality: 1 },
        },
      ],
    },
    review: {
      id: "review",
      stage: "review",
      title: "Ревью",
      body: [ { text: "18:20. Клиент:" }, { kind: "client", text: "„Ну что там?“" } ],
      choices: [
        {
          id: "skip",
          label: "Пропустить ревью, отдать клиенту",
          next: "deploy",
          effects: { flags: [ "no_review" ] },
        },
        {
          id: "review",
          label: "Ревью кода и безопасности",
          next: "deploy",
          outcome: [
            {
              text: "Ревьюер находит: если сайт отправит заявку дважды, в CRM будет две сделки. Исправлено: повторную заявку узнаём по номеру.",
            },
            { text: "И ещё: ключ CRM лежит в коде страницы, его видит любой. Переносим на сервер.", ifFlag: "leak" },
          ],
          effects: { removeFlags: [ "leak" ], quality: 1 },
        },
      ],
    },
    deploy: {
      id: "deploy",
      stage: "deploy",
      title: "Выкладка",
      body: [ { text: "18:55, пятница. Всё готово." } ],
      choices: [
        {
          id: "now",
          label: "Выкатить прямо сейчас",
          next: "night",
          outcome: [ { text: "Смело." } ],
        },
        {
          id: "rollback",
          label: "Выкатить с копией и планом отката, проверить на живой заявке",
          next: "night",
          effects: { quality: 1 },
        },
      ],
    },
    night: {
      id: "night",
      stage: "monitor",
      title: "Ночь",
      body: [
        { text: "Суббота, 03:12. Битрикс24 не отвечает." },
        {
          text: "Заявки ждут в очереди и уйдут, когда CRM оживёт. Петру пришёл алерт в Telegram. Клиент спит.",
          ifFlag: "queue",
        },
        { text: "Заявки пропадают. Узнали утром, от клиента.", ifNotFlag: "queue" },
        {
          kind: "aside",
          text: "У Петра так было 02.11: хостер упал целиком, вместе с копиями. К 04.11 прод работал на новом сервере, из копии, которая лежала в другом месте.",
        },
      ],
      choices: [],
      next: "mixed",
    },
    fire: {
      id: "fire",
      stage: "final",
      title: "Пятничный пожар",
      body: [
        { text: "Суббота. Дубли сделок, ключ от CRM в коде страницы, клиент в чате капслоком.", ifFlag: "leak" },
        { text: "Суббота. Дубли сделок — ревью нашло бы их за минуту. Клиент в чате капслоком.", ifNotFlag: "leak" },
      ],
      choices: [],
    },
    contract: {
      id: "contract",
      stage: "final",
      title: "Клиент продлил контракт",
      body: [
        { text: "В понедельник клиент пишет:" },
        { kind: "client", text: "„Заявки прилетают за секунду. А можно ещё…“" },
        { text: "— и приносит следующий заказ." },
      ],
      choices: [],
    },
    mixed: {
      id: "mixed",
      stage: "final",
      title: "Работает, но…",
      body: [ { text: "Работает. Но в понедельник будет пара неловких вопросов." } ],
      choices: [],
    },
  },
  finals: [
    { sceneId: "fire", when: { flag: "leak" } },
    { sceneId: "fire", when: { flag: "no_review" } },
    { sceneId: "contract", when: { minQuality: 5 } },
    { sceneId: "mixed", when: {} },
  ],
  report: [
    {
      title: "Довожу до прода, а не до демки.",
      confirmation: "Притяжение (prityazh.ru) работает в проде; авария хостера 02.11 → прод снова работает 04.11.",
      evidence: [ { sceneId: "deploy", choiceId: "rollback", label: "выкладка с копией и откатом" } ],
    },
    {
      title: "ИИ-код не уходит без проверки.",
      confirmation: "Codex пишет, Kimi перепроверяет, отдельно ревью кода, безопасности и интерфейса. Это приложение собрано так же — подробности в «AI Workflow».",
      evidence: [ { sceneId: "code", choiceId: "server", label: "ключ на сервер" }, { sceneId: "review", choiceId: "review", label: "ревью" } ],
    },
    {
      title: "Автоматизирую связками сервисов.",
      confirmation: "Мост YouGile → Claude Code; алерты в обход блокировки Telegram: сервер → очередь → мак → бот.",
      evidence: [ { sceneId: "brief", choiceId: "ask", label: "вопросы на брифе" }, { sceneId: "plan", choiceId: "split", label: "план с очередью" } ],
    },
  ],
}
