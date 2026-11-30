import { describe, expect, it } from 'vitest'
import { parsePlan } from './model.js'

const plan = { steps: ['Бриф', 'Разработка', 'Выкладка'], risks: ['Сбои', 'Дубли'] }
const json = JSON.stringify(plan)

describe('разбор плана модели', () => {
  it.each([json, `\n\`\`\`json\n${json}\n\`\`\``, `Ответ: ${json}\nГотово.`])('извлекает JSON', content => {
    expect(parsePlan(content)).toEqual(plan)
  })

  it('принимает 120 символов Юникода в пункте', () => {
    const steps = [...plan.steps, '🚀'.repeat(120), 'Ревью']
    expect(parsePlan(JSON.stringify({ ...plan, steps })).steps).toEqual(steps)
  })

  it.each([
    null, '{', `[${json}]`, '{}', JSON.stringify({ ...plan, extra: true }),
    ...[
      { steps: plan.steps.slice(1) }, { steps: [...plan.steps, ...plan.steps] },
      { risks: [] }, { risks: [...plan.risks, ...plan.risks] }, { risks: ['a', 2] },
      { risks: ['a', ' \n'] }, { risks: ['a', 'я'.repeat(121)] },
    ].map(change => JSON.stringify({ ...plan, ...change })),
  ])('отклоняет невалидный ответ', content => {
    expect(() => parsePlan(content)).toThrow()
  })
})
