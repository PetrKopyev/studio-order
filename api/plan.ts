import type { VercelRequest, VercelResponse } from '@vercel/node'
import { gigachat } from './_lib/gigachat.js'
import { yandexgpt } from './_lib/yandexgpt.js'
import { HttpError, PlanParseError, parsePlan, PROVIDER_TIMEOUT_MS, scenario } from './_lib/model.js'
import { checkLimit } from './_lib/rate-limit.js'
import { validate } from './_lib/validate.js'

const providers = { gigachat, yandexgpt }

export default async function handler(
  req: Pick<VercelRequest, 'method' | 'body' | 'headers'>,
  res: Pick<VercelResponse, 'status' | 'json' | 'setHeader'>,
) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Используйте POST' })
  }

  const result = validate(req.body)
  if (!result.ok) return res.status(400).json({ error: result.error })
  const admission = await checkLimit(req.headers['x-real-ip'])
  if (admission === 'ip-limit') {
    return res.status(429).json({ error: 'С этого IP можно отправить до 5 запросов в час. Попробуйте позже.' })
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
      if (plan) return res.status(200).json({ source: provider, plan })
    }
  }
  return res.status(200).json({ source: 'scenario', plan: scenario })
}
