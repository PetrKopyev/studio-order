import { handlePlan } from './_lib/handle-plan.js'

interface GatewayEvent {
  httpMethod: string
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

export const handler = async (event: GatewayEvent) => {
  let body: unknown
  if (event.httpMethod === 'POST' && event.body != null) {
    const text = event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString('utf8') : event.body
    try {
      body = JSON.parse(text)
    } catch {
      return jsonResponse(400, { error: 'Некорректный JSON' })
    }
  }

  const result = await handlePlan(event.httpMethod, body, event.requestContext?.identity?.sourceIp)
  return jsonResponse(result.status, result.body, result.headers)
}
