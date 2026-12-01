import { createHash } from 'node:crypto'
import { isRecord } from './model.js'

type Admission = 'allowed' | 'ip-limit' | 'scenario'

const hourlyLimit = 5
const dailyLimit = 300

// Reserve both counters atomically. Rejected IPs do not consume the shared budget.
const reserve = `
local spent = tonumber(redis.call('GET', KEYS[2]) or '0')
if spent >= tonumber(ARGV[2]) then return {0, spent} end
local ip = redis.call('INCR', KEYS[1])
if ip == 1 then redis.call('EXPIRE', KEYS[1], 3600) end
if ip > tonumber(ARGV[1]) then return {ip, 0} end
local daily = redis.call('INCR', KEYS[2])
if daily == 1 then redis.call('EXPIRE', KEYS[2], 86400) end
return {ip, daily}
`

export async function checkLimit(realIp: string | string[] | undefined): Promise<Admission> {
  const url = process.env.KV_REST_API_URL
  const token = process.env.KV_REST_API_TOKEN
  const ip = typeof realIp === 'string' && realIp.trim()
  if (!ip || !url || !token) return 'scenario'
  const hash = createHash('sha256').update(ip).digest('hex')
  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(['EVAL', reserve, 2, `{plan}:ip:${hash}`, '{plan}:daily', hourlyLimit, dailyLimit]),
      signal: AbortSignal.timeout(2000),
      redirect: 'error',
    })
    if (!response.ok) {
      await response.body?.cancel()
      return 'scenario'
    }
    const data: unknown = await response.json()
    if (!isRecord(data) || !Array.isArray(data.result) || data.result.length !== 2) return 'scenario'
    const [ipCount, dailyCount]: unknown[] = data.result
    if (typeof ipCount !== 'number' || !Number.isSafeInteger(ipCount) || ipCount < 1) return 'scenario'
    if (typeof dailyCount !== 'number' || !Number.isSafeInteger(dailyCount) || dailyCount < 0) return 'scenario'
    if (ipCount > hourlyLimit) return dailyCount === 0 ? 'ip-limit' : 'scenario'
    if (dailyCount >= 1 && dailyCount <= dailyLimit) return 'allowed'
  } catch {
    // A failed reservation cannot authorize a model call.
  }
  return 'scenario'
}
