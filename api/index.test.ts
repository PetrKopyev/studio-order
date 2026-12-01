import { afterEach, describe, expect, it, vi } from 'vitest'
import * as core from './_lib/handle-plan.js'
import { handler } from './index.js'

afterEach(() => vi.restoreAllMocks())

describe('обработчик API Gateway', () => {
  const request = { request: 'Составь план' }
  const headers = {
    'CoNtEnT-TyPe': 'Application/JSON; charset=utf-8',
    'x-forwarded-for': '198.51.100.1', 'x-real-ip': '198.51.100.2',
  }

  it.each([true, false])('разбирает тело при isBase64Encoded=%s и берёт IP из контекста', async encoded => {
    const body = JSON.stringify(request)
    const result = { source: 'scenario' }
    const handlePlan = vi.spyOn(core, 'handlePlan').mockResolvedValue({ status: 200, body: result })
    const event = {
      httpMethod: 'POST', body: encoded ? Buffer.from(body).toString('base64') : body,
      isBase64Encoded: encoded, headers, requestContext: { identity: { sourceIp: '192.0.2.1' } },
    }
    expect(await handler(event)).toEqual({
      statusCode: 200, headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify(result),
    })
    expect(handlePlan).toHaveBeenCalledWith('POST', request, '192.0.2.1')
  })

  it('игнорирует подставленные заголовки даже при отсутствии IP в контексте', async () => {
    const handlePlan = vi.spyOn(core, 'handlePlan').mockResolvedValue({ status: 429, body: { error: 'Лимит' } })
    const event = { httpMethod: 'POST', body: JSON.stringify(request), headers }
    expect((await handler(event)).statusCode).toBe(429)
    expect(handlePlan).toHaveBeenCalledWith('POST', request, undefined)
  })

  it('отклоняет битый JSON до вызова ядра', async () => {
    const handlePlan = vi.spyOn(core, 'handlePlan')
    const result = await handler({ httpMethod: 'POST', headers, body: '{' })
    expect(result.statusCode).toBe(400)
    expect(JSON.parse(result.body)).toEqual({ error: expect.any(String) })
    expect(handlePlan).not.toHaveBeenCalled()
  })

  it.each([undefined, 'text/plain', 'application/jsonp'])('отклоняет Content-Type %s', async type => {
    const handlePlan = vi.spyOn(core, 'handlePlan')
    const result = await handler({
      httpMethod: 'POST', body: JSON.stringify(request), headers: type ? { 'content-type': type } : {},
    })
    expect(result.statusCode).toBe(415)
    expect(handlePlan).not.toHaveBeenCalled()
  })

  it.each(['e30=!', 'e30', 'e=30', 'e31=', 'e30=\n'])('отклоняет повреждённый base64 %j', async body => {
    const handlePlan = vi.spyOn(core, 'handlePlan')
    expect((await handler({ httpMethod: 'POST', headers, body, isBase64Encoded: true })).statusCode).toBe(400)
    expect(handlePlan).not.toHaveBeenCalled()
  })

  it.each([true, false])('ограничивает тело в байтах при isBase64Encoded=%s', async encoded => {
    const handlePlan = vi.spyOn(core, 'handlePlan').mockResolvedValue({ status: 200, body: {} })
    // 2047 двухбайтовых символов и две кавычки — ровно 4096 байт.
    const json = JSON.stringify('я'.repeat(2047))
    for (const extra of [0, 1, 2, 3]) {
      const text = json + ' '.repeat(extra)
      const body = encoded ? Buffer.from(text).toString('base64') : text
      const result = await handler({ httpMethod: 'POST', headers, body, isBase64Encoded: encoded })
      expect(result.statusCode).toBe(extra ? 413 : 200)
    }
    expect(handlePlan).toHaveBeenCalledTimes(1)
  })

  it('возвращает 405 и Allow для другого метода независимо от тела', async () => {
    const result = await handler({ httpMethod: 'PUT', body: '{' })
    expect(result.statusCode).toBe(405)
    expect(result.headers).toMatchObject({ Allow: 'POST' })
  })
})
