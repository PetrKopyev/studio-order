import type { VercelRequest, VercelResponse } from '@vercel/node'
import { validate } from './_lib/validate.js'

export default function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.status(405).json({ error: 'Используйте POST' })
  }

  const result = validate(req.body)
  if (!result.ok) return res.status(400).json({ error: result.error })
  return res.status(200).json({
    source: 'scenario',
    plan: { steps: ['[шаг плана]'], risks: ['[риск]'] },
  })
}
