import { gigachat } from './gigachat.js'
import { yandexgpt } from './yandexgpt.js'
import { HttpError, PlanParseError, parsePlan, PROVIDER_TIMEOUT_MS, scenario } from './model.js'
import { checkLimit } from './rate-limit.js'
import { validate } from './validate.js'

const providers = { gigachat, yandexgpt }

export async function handlePlan(
  method: string,
  body: unknown,
  clientIp: string | undefined,
): Promise<{ status: number; headers?: Record<string, string>; body: unknown }> {
  if (method !== 'POST') {
    return { status: 405, headers: { Allow: 'POST' }, body: { error: 'Используйте POST' } }
  }

  const result = validate(body)
  if (!result.ok) return { status: 400, body: { error: result.error } }
  const admission = await checkLimit(clientIp)
  if (admission === 'ip-limit') {
    return { status: 429, body: { error: 'С этого IP можно отправить до 5 запросов в час. Попробуйте позже.' } }
  }

  if (admission === 'allowed') {
    for (const [provider, generate] of Object.entries(providers)) {
      const start = Date.now()
      const signal = AbortSignal.timeout(PROVIDER_TIMEOUT_MS)
      let status: string | number = 'error'
      let tokens: number | null = null
      let reason: PlanParseError['reason'] | undefined
      let plan
      try {
        const reply = await generate(result.request, signal)
        tokens = reply.tokens ?? null
        plan = parsePlan(reply.content)
        status = 200
      } catch (error) {
        if (signal.aborted) status = 'timeout'
        else if (error instanceof PlanParseError) {
          status = 'invalid_response'
          reason = error.reason
        } else if (error instanceof HttpError) status = error.status
      } finally {
        console.info({ provider, status, ms: Date.now() - start, tokens, ...(reason && { reason }) })
      }
      if (plan) return { status: 200, body: { source: provider, plan } }
    }
  }
  return { status: 200, body: { source: 'scenario', plan: scenario } }
}
