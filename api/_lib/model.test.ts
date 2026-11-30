import { describe, expect, it, vi } from 'vitest'
import handler from '../plan.js'
import { gigachat } from './gigachat.js'
import { yandexgpt } from './yandexgpt.js'
import { parsePlan } from './model.js'

const plan = { steps: ['Бриф', 'Разработка', 'Выкладка'], risks: ['Сбои', 'Дубли'] }
const json = JSON.stringify(plan)

describe('разбор плана модели', () => {
  it.each([json, `\n\`\`\`json\n${json}\n\`\`\``, `Ответ: ${json}\nГотово.`])('извлекает JSON', content => {
    expect(parsePlan(content)).toEqual(plan)
  })

  it('принимает 120 символов Юникода в пункте', () => {
    const steps = [...plan.steps, '🚀'.repeat(120), 'Ревью']
    expect(parsePlan(JSON.stringify({ ...plan, steps })).steps).toEqual(steps)
  })

  it('игнорирует лишние поля', () => {
    expect(parsePlan(JSON.stringify({ ...plan, extra: true }))).toEqual(plan)
  })

  it('убирает хвостовые точки с запятой и запятые, сохраняя точку', () => {
    const steps = ['Бриф; ', 'Разработка,', 'Выкладка.']
    expect(parsePlan(JSON.stringify({ ...plan, steps })).steps).toEqual(['Бриф', 'Разработка', 'Выкладка.'])
  })

  it('сохраняет первые пять шагов и первые три риска', () => {
    const steps = [...plan.steps, 'Ревью', 'Замеры']
    const risks = [...plan.risks, 'Задержка']
    const content = JSON.stringify({ steps: [...steps, 'Отчёт'], risks: [...risks, 'Ошибка'] })
    expect(parsePlan(content)).toEqual({ steps, risks })
  })

  it('обрезает длинный пункт после 119-го символа Юникода', () => {
    const prefix = 'я'.repeat(118) + '🚀'
    const risks = ['Сбой', prefix + 'аб']
    expect(parsePlan(JSON.stringify({ ...plan, risks })).risks).toEqual(['Сбой', prefix + '…'])
  })

  it('извлекает и очищает строку из объекта с одним полем', () => {
    const steps = [{ step: ' Бриф ' }, { title: 'Разработка' }, 'Выкладка']
    expect(parsePlan(JSON.stringify({ ...plan, steps }))).toEqual(plan)
  })

  it.each([
    [null, 'not_json'], ['не JSON', 'not_json'], ['{сломано}', 'not_json'],
    [`[${json}]`, 'not_object'], ['null', 'not_object'], ['"строка"', 'not_object'],
    ['{}', 'steps_count'], [JSON.stringify({ steps: plan.steps }), 'risks_count'],
    [JSON.stringify({ ...plan, steps: plan.steps.slice(1) }), 'steps_count'],
    [JSON.stringify({ ...plan, risks: ['Сбой'] }), 'risks_count'],
    [JSON.stringify({ ...plan, steps: 'Бриф' }), 'steps_count'],
    [JSON.stringify({ ...plan, risks: {} }), 'risks_count'],
  ])('сообщает причину ошибки для %j', (content, reason) => {
    expect(() => parsePlan(content)).toThrow(expect.objectContaining({ reason, message: reason }))
  })

  it.each([2, null, '', '  ', ['Сбой'], {}, { title: 2 }, { title: ' ' }, { a: 'Сбой', b: 2 }])(
    'отклоняет некорректный пункт %j', item => {
      const content = JSON.stringify({ ...plan, risks: ['Дубли', item] })
      expect(() => parsePlan(content)).toThrow(expect.objectContaining({ reason: 'item_type' }))
    },
  )
})

vi.mock('./gigachat.js', () => ({ gigachat: vi.fn() }))
vi.mock('./yandexgpt.js', () => ({ yandexgpt: vi.fn() }))
vi.mock('./rate-limit.js', () => ({ checkLimit: () => 'allowed' }))
vi.mock('./validate.js', () => ({ validate: (request: unknown) => ({ ok: true, request }) }))

it('логирует только метрики и причину ошибки перед переходом к YandexGPT', async () => {
  vi.mocked(gigachat).mockResolvedValue({ content: 'Текст ответа', tokens: 322 })
  vi.mocked(yandexgpt).mockResolvedValue({ content: json })
  const log = vi.spyOn(console, 'info').mockImplementation(() => {})
  const res = { status: vi.fn().mockReturnThis(), json: vi.fn(), setHeader: vi.fn() }
  try {
    await handler({ method: 'POST', headers: {}, body: 'Текст заказа' }, res)
    expect(log.mock.calls).toEqual([
      [{ provider: 'gigachat', status: 'invalid_response', ms: expect.any(Number), tokens: 322, reason: 'not_json' }],
      [{ provider: 'yandexgpt', status: 200, ms: expect.any(Number), tokens: null }],
    ])
    expect(res.json).toHaveBeenCalledWith({ source: 'yandexgpt', plan })
  } finally {
    log.mockRestore()
  }
})
