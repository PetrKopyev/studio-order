import type { VercelRequest, VercelResponse } from '@vercel/node'
import { handlePlan } from './_lib/handle-plan.js'

export default async function handler(
  req: Pick<VercelRequest, 'method' | 'body' | 'headers'>,
  res: Pick<VercelResponse, 'status' | 'json' | 'setHeader'>,
) {
  const ip = req.headers['x-real-ip']
  const result = await handlePlan(req.method ?? '', req.body, typeof ip === 'string' ? ip : undefined)
  for (const [name, value] of Object.entries(result.headers ?? {})) res.setHeader(name, value)
  return res.status(result.status).json(result.body)
}
