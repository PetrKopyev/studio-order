// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import AiWorkflowScreen from '../components/AiWorkflowScreen.vue'
import { nbsp } from '../utils/typography'
import { metricRows, stackItems, workflowCards } from './about'

describe('Экраны о проекте', () => {
  it('содержат семь карточек процесса и восемь пунктов стека', () => {
    expect(workflowCards).toHaveLength(7)
    expect(stackItems).toHaveLength(8)
  })

  it('содержит согласованные тексты об инструментах, проверке и ошибках сюжета', () => {
    const tools = workflowCards.find(card => card.title === 'Инструменты.')
    expect(tools).toMatchObject({
      kind: 'paragraph',
      body: [
        { text: 'Среда — терминал macOS. Claude Code ведёт; Codex CLI и Kimi CLI запускаются из скриптов ', code: false },
        { text: '.tasks/run-*.sh', code: true },
        { text: ' без интерактива. MCP и коннекторы не использовались: браузер — скрипты Playwright, облако — Yandex Cloud CLI (на первом этапе Vercel CLI). Плагины и скиллы: плагин Vercel для Claude Code — подсказки по CLI; память Claude о проектах Петра — из неё факты для сценария.', code: false },
      ],
    })

    const review = workflowCards.find(card => card.title === 'Как проверял.')
    expect(review).toMatchObject({
      kind: 'paragraph',
      body: [{ text: 'На каждое задание Claude читает diff и сам прогоняет тесты, потом проходит интерфейс в браузере и проверяет ответы функции на проде. Kimi перепроверял код почти всех заданий (кроме макетов и замены цифр). В конце — ревью двумя волнами: 20 агентов (Codex gpt-6.1-sol и Kimi) по 10 областям и 3 агента Codex astra на перепроверку их находок.', code: false }],
    })

    const mistakes = workflowCards.find(card => card.title === 'Где ИИ ошибся и что переписано')
    expect(mistakes?.kind).toBe('list')
    if (mistakes?.kind === 'list') {
      expect(mistakes.items.at(-1)).toEqual([{
        text: 'Сюжет: план обещал очередь, а ночью заявки пропадали; после пропуска брифа план уже называл Битрикс24 → тексты согласованы (нашли 20 ревьюеров первой волны, подтвердила вторая).',
        code: false,
      }])
    }
  })

  it('содержит согласованные пункты стека', () => {
    expect(stackItems).toContainEqual({
      title: 'AI-разработка',
      reason: 'Claude Code (Opus 5.5) ведёт, Codex (gpt-6.2-astra) пишет код, Kimi (k3.1-pro) перепроверяет; на финальном ревью — ещё Codex gpt-6.1-sol. Всё через CLI в терминале: задание — файл, результат — diff и тесты.',
    })
    expect(stackItems).toContainEqual({
      title: 'Чего нет и почему',
      reason: 'Нет базы данных приложения, авторизации и UI-кита: масштаб — одна страница; Redis хранит только счётчики лимита. Комикс-стиль — свой CSS, ≈9 КБ.',
    })
    expect(stackItems.find(item => item.title === 'Яндекс Облако')?.reason).toContain(
      'Сначала был Vercel, но *.vercel.app не открылся с телефона без VPN — переехали.',
    )
  })

  it('показывает время восьми этапов и расход токенов трёх моделей', () => {
    const metrics = mount(AiWorkflowScreen).findAll('dl')
    const cards = workflowCards.filter(card => card.kind === 'metrics')
    expect(metrics.map(card => card.findAll('dt').length)).toEqual([8, 3])
    cards.forEach((card, index) => {
      expect(metrics[index].findAll('dt').map(term => term.text())).toEqual(
        card.items.map(item => nbsp(item.label)),
      )
      expect(metrics[index].findAll('dd').map(value => value.text())).toEqual(
        card.items.map(item => nbsp(item.value ?? '')),
      )
    })
  })

  it('выводит подпись мелким текстом под расходом токенов', () => {
    const caption = mount(AiWorkflowScreen).get('dl + small')
    expect(caption.element.parentElement?.querySelector('h2')?.textContent).toContain('Токены')
    expect(caption.text()).toBe(nbsp('Больше всех потратил Codex — на финальной проверке работали 13 его ревьюеров. У Claude огромный кеш: он ведёт весь разговор, а Codex и Kimi получают только задание.'))
  })

  it('объединяет пункты без значений в одну строку для заглушки', () => {
    expect(metricRows([{ label: 'Каркас' }, { label: 'Сценарий' }])).toEqual([
      { label: 'Каркас, Сценарий' },
    ])
  })

  it('сохраняет отдельные строки, когда заполнен хотя бы один пункт', () => {
    const items = [{ label: 'Разбор и план', value: '1 час' }, { label: 'Каркас' }]
    expect(metricRows(items)).toEqual(items)
  })
})
