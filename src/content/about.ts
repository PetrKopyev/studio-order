type Fragment = { text: string; code: boolean }

function inline(text: string): Fragment[] {
  return text.split('`').map((part, index) => ({ text: part, code: index % 2 === 1 }))
}

type Link = { label: string; url: string }
type Metric = { label: string; value?: string }
type WorkflowCard = { title: string } & (
  | { kind: 'paragraph'; body: Fragment[]; link?: Link }
  | { kind: 'list'; items: Fragment[][] }
  | { kind: 'metrics'; items: Metric[]; caption?: string }
)

export function metricRows(items: Metric[]): Metric[] {
  if (items.some(item => item.value !== undefined)) return items
  return [{ label: items.map(item => item.label).join(', ') }]
}

export const panelLabel = 'Заказ в студию'
export const pendingMetric = 'Итог — после финального ревью'
export const workflowTitle = 'AI Workflow'
export const workflowCards: WorkflowCard[] = [
  {
    title: 'Кто что делал.',
    kind: 'paragraph',
    body: inline('Пётр — ставит задачу и принимает решения: концепция, сценарий, стиль, ключи. Claude Code (Opus 5.5) — ведущий: разбирает задание, пишет задания агентам и проверяет их работу; код сам не пишет. Codex (gpt-6.2-astra) — пишет код. Kimi — перепроверяет за Codex.'),
  },
  {
    title: 'Инструменты.',
    kind: 'paragraph',
    body: inline('Yandex Cloud CLI — выкладка: бакет, функция, шлюз, ключи в Lockbox. Безголовый Playwright — проверка экранов на 390 и 1280. Память Claude о проектах Петра — из неё факты для сценария.'),
  },
  {
    title: 'Задания и промпты.',
    kind: 'paragraph',
    body: inline('Каждое задание — файл в `.tasks/` в репозитории: контекст, что сделать, какие файлы не трогать, как проверить. Это и есть промпты.'),
    link: { label: 'Открыть задания', url: 'https://github.com/PetrKopyev/studio-order/tree/main/.tasks' },
  },
  {
    title: 'Как проверял.',
    kind: 'paragraph',
    body: inline('Три слоя на каждое задание: Kimi читает diff, Claude читает код и сам прогоняет тесты, потом проходит интерфейс в браузере и смотрит логи функции на проде. В конце — полное ревью кода, безопасности и интерфейса.'),
  },
  {
    title: 'Где ИИ ошибся и что переписано',
    kind: 'list',
    items: [
      'Строка кода в сцене выводилась обычным текстом → отдельный блок кода в данных сценария (нашёл Kimi).',
      'Отчёт был привязан к одному сценарию → описание отчёта вынесено в данные (нашёл Kimi).',
      'Лимит брал IP из `x-forwarded-for`, который клиент подставляет сам → IP из `x-real-ip`, его ставит Vercel (нашёл Kimi). Сейчас IP берётся из данных шлюза Яндекса.',
      '`.gitignore` не пустил бы `.env.example` в репозиторий → исключение для этого файла (нашёл Claude).',
      'Служебная надпись «КОМИКС» в шапках панелей → «Заказ в студию» (нашёл Claude).',
      'ГигаЧат отвечал пунктами-объектами и битым JSON → образец формата в промпте, разбор прощает типичные отклонения (нашёл Claude по логам прода).',
      'Висячие предлоги в конце строк → неразрывные пробелы во всех текстах (нашёл Пётр).',
      'Kimi трижды поднял ложную тревогу: параллельные задания шли в одной копии → файлы задания называются явно.',
      'Claude в первом списке моделей не предложил ГигаЧат → Пётр спросил, выбрали ГигаЧат, YandexGPT — резерв.',
      'Ссылка *.vercel.app не открывалась из России без VPN → переезд в Яндекс Облако (нашёл Пётр).',
      'Серверы ГигаЧата недоступны из Яндекс Облака → основная модель — YandexGPT (нашёл Claude временной функцией-зондом).',
      'Скрипт выкладки: неверный флаг региона, JS отдавался как текст → исправлено после первой выкладки (нашёл Claude).',
    ].map(inline),
  },
  {
    title: 'Время по этапам',
    kind: 'metrics',
    items: metricRows([
      { label: 'Разбор и план', value: '30.11, ≈3 ч 45 мин (вместе с ожиданием ответов Петра)' },
      { label: 'Каркас', value: '≈40 мин' },
      { label: 'Сценарий', value: '≈40 мин' },
      { label: 'Стиль и ИИ-функция', value: '≈1 ч, два захода' },
      { label: 'Переезд в Яндекс Облако', value: '01.12, ≈1 ч 40 мин' },
      { label: 'Ревью и исправления', value: '≈1 ч 15 мин' },
    ]),
  },
  {
    title: 'Токены',
    kind: 'metrics',
    items: metricRows([
      { label: 'Codex', value: '≈568 тыс. (24 запуска)' },
      { label: 'Kimi', value: '≈318 тыс.: 281 тыс. на входе + 37 тыс. на выходе, ещё 2 млн из кеша (91 вызов модели)' },
      { label: 'Claude', value: '≈841 тыс.: 675 тыс. на входе + 166 тыс. на выходе, ещё 45,5 млн из кеша (каждый ход перечитывает весь разговор)' },
    ]),
    caption: 'Без кеша Claude потратил больше всех: он ведёт весь разговор, а Codex и Kimi получают только задание.',
  },
]

export const stackTitle = 'Стек'
export const stackItems: { title: string; reason: string }[] = [
  { title: 'Vue 3 + Vite + TypeScript', reason: 'Одна страница: не нужны роутер и серверный рендер, поэтому без Nuxt/Next. Типы ловят ошибки в данных сценария.' },
  { title: 'Сценарий — данные, движок — чистые функции', reason: 'Текст меняется без правки кода, движок проверяется тестами без браузера.' },
  { title: 'Яндекс Облако', reason: 'Страница в Object Storage, функция в Cloud Functions, один адрес через API Gateway, ключи в Lockbox. Сначала был Vercel, но *.vercel.app не открывается из России без VPN — переехали.' },
  { title: 'YandexGPT → готовый сценарий', reason: 'Российская модель в том же облаке. ГигаЧат был основной моделью, но из Яндекс Облака его серверы недоступны — проверено, убрали. Если модель упадёт, демо не ломается.' },
  { title: 'Upstash Redis', reason: 'Лимит запросов: 5 в час с одного IP и 300 в день на всех, чтобы никто не сжёг ключи.' },
  { title: 'Чего нет и почему', reason: 'Нет базы, авторизации и UI-кита: масштаб — одна страница. Комикс-стиль — свой CSS, 7,6 КБ.' },
  { title: 'Vitest + Playwright', reason: 'Тесты логики и проверка экранов в браузере.' },
]

export const reportLabels = {
  strip: 'Отчёт',
  title: 'Что ты сейчас увидел',
  decisions: 'решения:',
  contacts: 'Контакты',
}
export const contacts: Link[] = [
  { label: 'Telegram @petrkopev', url: 'https://t.me/petrkopev' },
  { label: 'GitHub PetrKopyev', url: 'https://github.com/PetrKopyev' },
]
