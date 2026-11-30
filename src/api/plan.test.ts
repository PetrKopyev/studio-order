import { afterEach, expect, it, vi } from 'vitest'
import { scenario } from '../../api/_lib/model'
import { requestPlan } from './plan'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

it.each(['gigachat', 'yandexgpt', 'scenario'])('читает план от %s', async source => {
  const plan = { steps: ['<script>'], risks: ['Сбой'] }
  const fetch = vi.fn().mockResolvedValue(Response.json({ source, plan }))
  vi.stubGlobal('fetch', fetch)
  expect(await requestPlan('Бот')).toEqual({ source, plan })
  expect(fetch).toHaveBeenCalledWith('/api/plan', expect.objectContaining({
    method: 'POST', body: JSON.stringify({ request: 'Бот' }),
    headers: { 'Content-Type': 'application/json' },
  }))
})

it.each([400, 429])('сохраняет сообщение сервера при %i', async status => {
  const error = 'Текст ошибки'
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ error }, { status })))
  expect(await requestPlan('Бот')).toEqual({ status, error })
})

it.each([
  vi.fn().mockRejectedValue(new TypeError('Network error')),
  vi.fn().mockResolvedValue(new Response('не JSON')),
  vi.fn().mockResolvedValue(Response.json({ source: 'gigachat', plan: { steps: [1], risks: [] } })),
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
