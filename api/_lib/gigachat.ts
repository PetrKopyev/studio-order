import { randomUUID } from 'node:crypto'
import { request } from 'node:https'
import { rootCertificates } from 'node:tls'
import { HttpError, isRecord, MAX_TOKENS, SYSTEM_PROMPT, TEMPERATURE, type ModelReply } from './model.js'
import { RUSSIAN_CA } from './russian-ca.js'

const ca = [...rootCertificates, RUSSIAN_CA]
const oauthUrl = 'https://ngw.devices.sberbank.ru:9443/api/v2/oauth'
const chatUrl = 'https://gigachat.devices.sberbank.ru/api/v1/chat/completions'
let cached: { token: string; expiresAt: number } | undefined

function post(url: string, headers: Record<string, string>, body: string, signal: AbortSignal): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const req = request(url, { method: 'POST', headers, ca, rejectUnauthorized: true, signal }, res => {
      res.on('error', reject)
      const status = res.statusCode ?? 0
      if (status < 200 || status >= 300) {
        reject(new HttpError(status))
        res.destroy()
        return
      }
      res.setEncoding('utf8')
      let text = ''
      res.on('data', (chunk: string) => { text += chunk })
      res.on('end', () => {
        try {
          resolve(JSON.parse(text))
        } catch {
          reject(new Error('invalid_response'))
        }
      })
    })
    req.on('error', reject)
    req.end(body)
  })
}

async function accessToken(signal: AbortSignal): Promise<string> {
  if (cached && Date.now() < cached.expiresAt - 60_000) return cached.token
  const key = process.env.GIGACHAT_AUTH_KEY
  if (!key) throw new Error('missing_config')
  const data = await post(oauthUrl, {
    Authorization: `Basic ${key}`,
    RqUID: randomUUID(),
    'Content-Type': 'application/x-www-form-urlencoded',
  }, new URLSearchParams({ scope: process.env.GIGACHAT_SCOPE || 'GIGACHAT_API_PERS' }).toString(), signal)
  if (!isRecord(data) || typeof data.access_token !== 'string' || !data.access_token.trim()
    || typeof data.expires_at !== 'number' || !Number.isFinite(data.expires_at) || data.expires_at <= Date.now()) {
    throw new Error('invalid_oauth')
  }
  cached = { token: data.access_token, expiresAt: data.expires_at }
  return cached.token
}

export async function gigachat(order: string, signal: AbortSignal): Promise<ModelReply> {
  const token = await accessToken(signal)
  let data: unknown
  try {
    data = await post(chatUrl, { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      JSON.stringify({
        model: process.env.GIGACHAT_MODEL || 'GigaChat',
        messages: [{ role: 'system', content: SYSTEM_PROMPT }, { role: 'user', content: order }],
        temperature: TEMPERATURE,
        max_tokens: MAX_TOKENS,
      }), signal)
  } catch (error) {
    if (error instanceof HttpError && error.status === 401 && cached?.token === token) cached = undefined
    throw error
  }
  const choice: unknown = isRecord(data) && Array.isArray(data.choices) ? data.choices[0] : null
  const message = isRecord(choice) ? choice.message : null
  const usage = isRecord(data) ? data.usage : null
  const tokens = isRecord(usage) ? usage.total_tokens : null
  return {
    content: isRecord(message) ? message.content : undefined,
    tokens: typeof tokens === 'number' && Number.isSafeInteger(tokens) && tokens >= 0 ? tokens : undefined,
  }
}
