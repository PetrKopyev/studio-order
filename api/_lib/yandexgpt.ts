import { HttpError, isRecord, MAX_TOKENS, SYSTEM_PROMPT, TEMPERATURE, type ModelReply } from './model.js'

export async function yandexgpt(order: string, signal: AbortSignal): Promise<ModelReply> {
  const key = process.env.YANDEX_API_KEY
  const folder = process.env.YANDEX_FOLDER_ID
  if (!key || !folder) throw new Error('missing_config')

  const response = await fetch('https://llm.api.cloud.yandex.net/foundationModels/v1/completion', {
    method: 'POST',
    headers: {
      Authorization: `Api-Key ${key}`, 'Content-Type': 'application/json', 'x-data-logging-enabled': 'false',
    },
    body: JSON.stringify({
      modelUri: `gpt://${folder}/yandexgpt-lite/latest`,
      completionOptions: { stream: false, temperature: TEMPERATURE, maxTokens: String(MAX_TOKENS) },
      messages: [{ role: 'system', text: SYSTEM_PROMPT }, { role: 'user', text: order }],
    }),
    signal,
    redirect: 'error',
  })
  if (!response.ok) {
    await response.body?.cancel()
    throw new HttpError(response.status)
  }
  const data: unknown = await response.json()
  const result = isRecord(data) && isRecord(data.result) ? data.result : undefined
  const alternative: unknown = result && Array.isArray(result.alternatives) ? result.alternatives[0] : null
  const message = isRecord(alternative) ? alternative.message : null
  const usage = result?.usage
  const tokens = isRecord(usage) ? Number(usage.totalTokens) : NaN
  return {
    content: isRecord(message) ? message.text : undefined,
    tokens: Number.isSafeInteger(tokens) && tokens >= 0 ? tokens : undefined,
  }
}
