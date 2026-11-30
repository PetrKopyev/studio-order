import { describe, expect, it } from 'vitest'
import { demo } from '../scenario/demo'
import type { FinalRule, GameState } from '../scenario/types'
import { choose, initState, isFinal, pickFinal } from './engine'

describe('движок сценария', () => {
  const initial = initState(demo)
  const plan = choose(demo, initial, 'continue')

  it('начинает с брифа и записывает переход к плану', () => {
    expect(initial).toEqual({ sceneId: 'brief', flags: [], quality: 0, speed: 0, history: [] })
    expect(plan).toEqual({
      ...initial, sceneId: 'plan', history: [{ sceneId: 'brief', choiceId: 'continue' }],
    })
  })

  it.each([
    ['review', 'reviewed', ['review'], 1, 0],
    ['skip', 'quick', [], 0, 1],
  ] as const)('применяет выбор %s без изменения исходного состояния', (id, sceneId, flags, quality, speed) => {
    const before = structuredClone(plan)
    const next = choose(demo, plan, id)
    expect(next).toEqual({
      sceneId, flags, quality, speed,
      history: [...before.history, { sceneId: 'plan', choiceId: id }],
    })
    expect(plan).toEqual(before)
    expect(isFinal(demo.scenes[sceneId]!)).toBe(true)
    expect(isFinal(demo.scenes.plan!)).toBe(false)
  })

  it('отклоняет неизвестный выбор', () => {
    expect(() => choose(demo, initial, 'missing')).toThrow('Неизвестный выбор')
  })

  it('учитывает накопленные эффекты при выборе финала', () => {
    const state = { ...plan, quality: 2, speed: 3, flags: ['review'] }
    expect(choose(demo, state, 'skip')).toMatchObject({ sceneId: 'reviewed', quality: 2, speed: 4 })
  })
})

describe('pickFinal', () => {
  const rules: FinalRule[] = [
    { sceneId: 'both', when: { flag: 'review', minQuality: 2 } },
    { sceneId: 'quality', when: { minQuality: 2 } },
    { sceneId: 'fallback', when: {} },
  ]

  it.each([
    { flags: ['review'], quality: 2, expected: 'both' },
    { flags: [], quality: 2, expected: 'quality' },
    { flags: ['review'], quality: 1, expected: 'fallback' },
  ])('выбирает $expected по порядку правил', ({ flags, quality, expected }) => {
    const state: GameState = { ...initState(demo), flags, quality }
    expect(pickFinal(state, rules)).toBe(expected)
  })
})
