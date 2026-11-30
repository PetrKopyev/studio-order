import type { Scenario } from './types'

export const order: Scenario = {
  start: "intro",
  scenes: {
    intro: {
      id: "intro",
      stage: "intro",
      title: "",
      body: [ { text: "Пятница, 16:40. Ты менеджер в MOX. В рабочий чат падает сообщение от клиента." } ],
      choices: [ { id: "open", label: "Открыть заказ", next: "order" } ],
    },
    order: {
      id: "order",
      stage: "order",
      title: "Заказ",
      body: [
        {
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
      title: "скоро",
      body: [],
      choices: [ { id: "back", label: "Назад", next: "order" } ],
    },
    brief: {
      id: "brief",
      stage: "brief",
      title: "Бриф",
      body: [ { text: "Ты передаёшь заказ Петру. Он отвечает: „Беру. Можно я сначала задам клиенту три вопроса?“" } ],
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
            { text: "Клиент: «Битрикс24. Ой, про недоступность не думали.»" },
          ],
          effects: { flags: [ "brief" ], quality: 1 },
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
            },
          ],
          effects: { quality: 1, speed: 1 },
        },
      ],
    },
    code: {
      id: "code",
      stage: "code",
      title: "Код",
      body: [
        { text: "Клиент пишет: „Кстати, у нас Битрикс, а не amo“. Половину кода — заново.", ifFlag: "no_brief" },
        {
          text: "Codex принёс код. В нём строчка const BITRIX_TOKEN = \"…\" прямо в коде страницы. Комментарий ИИ: „Так проще, всё работает“.",
        },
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
      onEnter: { ifFlag: "no_brief", effects: { speed: -1 } },
    },
    review: {
      id: "review",
      stage: "review",
      title: "Ревью",
      body: [ { text: "18:20. Клиент: „Ну что там?“" } ],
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
          effects: { flags: [ "friday" ] },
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
          ifFlag: "brief",
        },
        { text: "Заявки пропадают. Узнали утром, от клиента.", ifNotFlag: "brief" },
        {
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
      body: [ { text: "Суббота. Дубли сделок, ключ от CRM в коде страницы, клиент в чате капслоком." } ],
      choices: [],
    },
    contract: {
      id: "contract",
      stage: "final",
      title: "Клиент продлил контракт",
      body: [
        {
          text: "В понедельник клиент пишет: „Заявки прилетают за секунду. А можно ещё…“ — и приносит следующий заказ.",
        },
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
}

export const reportReasons = [
  {
    title: "Довожу до прода, а не до демки.",
    confirmation: "Притяжение (prityazh.ru) работает в проде; авария хостера 02.11 → прод снова работает 04.11.",
    evidence: [ { sceneId: "deploy", choiceId: "rollback" }, { sceneId: "night" } ],
  },
  {
    title: "ИИ-код не уходит без проверки.",
    confirmation: "Codex пишет, Kimi перепроверяет, отдельно ревью кода, безопасности и интерфейса. Это приложение собрано так же — подробности в «AI Workflow».",
    evidence: [ { sceneId: "code", choiceId: "server" }, { sceneId: "review", choiceId: "review" } ],
  },
  {
    title: "Автоматизирую связками сервисов.",
    confirmation: "Мост YouGile → Claude Code; алерты в обход блокировки Telegram: сервер → очередь → мак → бот.",
    evidence: [ { sceneId: "brief", choiceId: "ask" }, { sceneId: "plan", choiceId: "split" } ],
  },
] as const
