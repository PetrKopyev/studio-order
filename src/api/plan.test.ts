import { afterEach, expect, it, vi } from 'vitest'
import { scenario } from '../../api/_lib/model'
import { requestPlan } from './plan'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

const plan = { steps: ['Бриф', 'Разработка', 'Ревью'], risks: ['Сбой', '🚀'.repeat(120)] }

it.each(['yandexgpt', 'scenario'])('читает план от %s', async source => {
  const fetch = vi.fn().mockResolvedValue(Response.json({ source, plan }))
  vi.stubGlobal('fetch', fetch)
  expect(await requestPlan('Бот')).toEqual({ source, plan })
  expect(fetch).toHaveBeenCalledWith('/api/plan', expect.objectContaining({
    method: 'POST', body: JSON.stringify({ request: 'Бот' }),
    headers: { 'Content-Type': 'application/json' },
  }))
})

it.each([
  { ...plan, steps: ['Бриф'] },
  { ...plan, steps: Array(6).fill('Шаг') },
  { ...plan, risks: ['Сбой'] },
  { ...plan, risks: Array(4).fill('Сбой') },
  { ...plan, risks: ['Сбой', '  '] },
  { ...plan, risks: ['Сбой', 42] },
  { ...plan, risks: ['Сбой', '🚀'.repeat(121)] },
])('подставляет сценарий при нарушении контракта плана', async invalid => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ source: 'yandexgpt', plan: invalid })))
  expect(await requestPlan('Бот')).toEqual({ source: 'scenario', plan: scenario })
})

it.each([400, 429])('сохраняет сообщение сервера при %i', async status => {
  const error = 'Текст ошибки'
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ error }, { status })))
  expect(await requestPlan('Бот')).toEqual({ status, error })
})

it.each([400, 429])('подставляет общий текст при пробельной ошибке %i', async status => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ error: '   ' }, { status })))
  expect(await requestPlan('Бот')).toEqual({
    status,
    error: status === 400 ? 'Проверьте описание заказа.' : 'Слишком много запросов.',
  })
})

it.each([
  vi.fn().mockRejectedValue(new TypeError('Network error')),
  vi.fn().mockResolvedValue(new Response('не JSON')),
  vi.fn().mockResolvedValue(Response.json({ source: 'yandexgpt', plan: { steps: [1], risks: [] } })),
])('возвращает готовый план при недоступном ответе', async fetch => {
  vi.stubGlobal('fetch', fetch)
  expect(await requestPlan('Бот')).toEqual({ source: 'scenario', plan: scenario })
})

it('прерывает запрос через 25 секунд и возвращает готовый план', async () => {
  vi.useFakeTimers()
  let aborted = false
  vi.stubGlobal('fetch', (_url: string, { signal }: RequestInit) => new Promise<Response>((_, reject) => {
    signal?.addEventListener('abort', () => {
      aborted = true
      reject(signal.reason)
    })
  }))
  const result = requestPlan('Бот')
  await vi.advanceTimersByTimeAsync(24_999)
  expect(aborted).toBe(false)
  await vi.advanceTimersByTimeAsync(1)
  expect(aborted).toBe(true)
  expect(await result).toEqual({ source: 'scenario', plan: scenario })
})
