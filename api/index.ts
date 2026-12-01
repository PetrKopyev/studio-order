import { handlePlan } from './_lib/handle-plan.js'

interface GatewayEvent {
  httpMethod: string
  headers?: Record<string, string>
  body?: string | null
  isBase64Encoded?: boolean
  requestContext?: { identity?: { sourceIp?: string } }
}

function jsonResponse(statusCode: number, body: unknown, headers?: Record<string, string>) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers },
    body: JSON.stringify(body),
  }
}

function bodySize(raw: string, base64 = false) {
  if (!base64) return Buffer.byteLength(raw, 'utf8')
  const padding = raw.endsWith('==') ? 2 : raw.endsWith('=') ? 1 : 0
  return raw.length / 4 * 3 - padding
}

export const handler = async (event: GatewayEvent) => {
  let body: unknown
  if (event.httpMethod === 'POST') {
    const raw = event.body ?? ''
    if (bodySize(raw, event.isBase64Encoded) > 4096) {
      return jsonResponse(413, { error: 'Тело запроса превышает 4 КБ' })
    }

    const contentType = Object.entries(event.headers ?? {})
      .find(([name]) => name.toLowerCase() === 'content-type')?.[1]
    if (contentType?.split(';', 1)[0]?.trim().toLowerCase() !== 'application/json') {
      return jsonResponse(415, { error: 'Ожидается application/json' })
    }

    try {
      let text = raw
      if (event.isBase64Encoded) {
        const bytes = Buffer.from(raw, 'base64')
        if (bytes.toString('base64') !== raw) return jsonResponse(400, { error: 'Некорректный base64' })
        text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
      }
      body = JSON.parse(text)
    } catch {
      return jsonResponse(400, { error: 'Некорректный JSON' })
    }
  }

  const result = await handlePlan(event.httpMethod, body, event.requestContext?.identity?.sourceIp)
  return jsonResponse(result.status, result.body, result.headers)
}
