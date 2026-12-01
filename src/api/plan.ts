import { isRecord, scenario, type Plan } from '../../api/_lib/model'

export type PlanResult =
  | { source: 'yandexgpt' | 'scenario'; plan: Plan }
  | { status: 400 | 429; error: string }

function isTextList(value: unknown, min: number, max: number): value is string[] {
  return Array.isArray(value) && value.length >= min && value.length <= max &&
    value.every(item => typeof item === 'string' && item.trim().length > 0 && [...item].length <= 120)
}

export async function requestPlan(request: string, signal?: AbortSignal): Promise<PlanResult> {
  const controller = new AbortController()
  const abort = () => controller.abort()
  if (signal?.aborted) abort()
  signal?.addEventListener('abort', abort, { once: true })
  const timeout = setTimeout(abort, 25_000)
  const fallback = { source: 'scenario', plan: scenario } as const
  try {
    const response = await fetch('/api/plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ request }),
      signal: controller.signal,
    })
    const data: unknown = await response.json().catch(() => null)
    if (response.status === 400 || response.status === 429) {
      const serverError = isRecord(data) && typeof data.error === 'string' ? data.error.trim() : ''
      const error = serverError || (response.status === 400 ? 'Проверьте описание заказа.' : 'Слишком много запросов.')
      return { status: response.status, error }
    }
    if (response.ok && isRecord(data) && isRecord(data.plan) &&
      (data.source === 'yandexgpt' || data.source === 'scenario') &&
      isTextList(data.plan.steps, 3, 5) && isTextList(data.plan.risks, 2, 3)) {
      return { source: data.source, plan: { steps: data.plan.steps, risks: data.plan.risks } }
    }
    return fallback
  } catch {
    return fallback
  } finally {
    clearTimeout(timeout)
    signal?.removeEventListener('abort', abort)
  }
}
