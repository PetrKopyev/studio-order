import { EventEmitter } from 'node:events'
import type { RequestOptions } from 'node:https'
import { Readable } from 'node:stream'
import { rootCertificates } from 'node:tls'
import { afterEach, expect, it, vi } from 'vitest'
import { gigachat } from './gigachat.js'
import { RUSSIAN_CA } from './russian-ca.js'
import { SYSTEM_PROMPT } from './model.js'

const { request } = vi.hoisted(() => ({
  request: vi.fn<(
    url: string,
    options: RequestOptions,
    onResponse: (res: Readable & { statusCode: number }) => void,
  ) => EventEmitter & { end: (body: string) => void }>(),
}))
vi.mock('node:https', () => ({ request }))

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllEnvs()
})

it('проверяет TLS, разделяет сообщения и обновляет OAuth за минуту до истечения', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(1_800_000_000_000)
  vi.stubEnv('GIGACHAT_AUTH_KEY', 'test')
  vi.stubEnv('GIGACHAT_SCOPE', '')
  vi.stubEnv('GIGACHAT_MODEL', '')
  const bodies: string[] = []
  let grants = 0
  request.mockImplementation((url, _options, onResponse) => Object.assign(new EventEmitter(), {
    end(body: string) {
      bodies.push(body)
      const data = url.endsWith('/oauth')
        ? { access_token: 'test-' + ++grants, expires_at: Date.now() + 120_000 }
        : { choices: [{ message: { content: 'ответ' } }], usage: { total_tokens: 73 } }
      onResponse(Object.assign(Readable.from([JSON.stringify(data)]), { statusCode: 200 }))
    },
  }))

  const signal = new AbortController().signal
  const order = 'Заказ клиента'
  expect(await gigachat(order, signal)).toEqual({ content: 'ответ', tokens: 73 })
  vi.setSystemTime(Date.now() + 59_999)
  await gigachat(order, signal)
  vi.setSystemTime(Date.now() + 1)
  await gigachat(order, signal)
  const oauth = 'https://ngw.devices.sberbank.ru:9443/api/v2/oauth'
  const chat = 'https://gigachat.devices.sberbank.ru/api/v1/chat/completions'
  expect(request.mock.calls.map(([url]) => url)).toEqual([oauth, chat, chat, oauth, chat])
  for (const [, options] of request.mock.calls) {
    expect(options).toMatchObject({ ca: [...rootCertificates, RUSSIAN_CA], method: 'POST', rejectUnauthorized: true })
    expect(options.signal).toBe(signal)
  }
  expect(request.mock.calls[0]?.[1].headers).toMatchObject({
    RqUID: expect.stringMatching(/^[0-9a-f-]{36}$/),
    Authorization: 'Basic test',
    'Content-Type': 'application/x-www-form-urlencoded',
  })
  expect(bodies[0]).toBe('scope=GIGACHAT_API_PERS')
  expect(JSON.parse(bodies[1]!)).toEqual({
    model: 'GigaChat', temperature: 0.2, max_tokens: 400,
    messages: [{ role: 'system', content: SYSTEM_PROMPT }, { role: 'user', content: order }],
  })
  expect(request.mock.calls[2]?.[1].headers).toMatchObject({ Authorization: 'Bearer test-1' })
  expect(request.mock.calls[4]?.[1].headers).toMatchObject({ Authorization: 'Bearer test-2' })
})
