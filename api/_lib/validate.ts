type Validation = { ok: true; request: string } | { ok: false; error: string }

export function validate(body: unknown): Validation {
  if (!body || typeof body !== 'object' || !('request' in body) || typeof body.request !== 'string') {
    return { ok: false, error: 'Поле request должно быть строкой' }
  }

  const request = body.request.trim()
  if (!request || [...request].length > 300) {
    return { ok: false, error: 'Длина запроса должна быть от 1 до 300 символов' }
  }
  return { ok: true, request }
}
