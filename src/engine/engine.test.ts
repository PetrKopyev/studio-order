import { describe, expect, it } from 'vitest'
import { order } from '../scenario/order'
import type { FinalRule, GameState } from '../scenario/types'
import { advance, buildReport, choose, initState, pickFinal, resolveText } from './engine'

function play(...choices: string[]) {
  let state = initState(order)
  for (const id of ['open', 'take', ...choices]) {
    state = choose(order, state, id)
    if (state.pending) state = advance(order, state)
  }
  return state
}

describe('сценарий заказа', () => {
  it('начинает сцену intro с утверждённого вступления', () => {
    expect(order.scenes.intro!.body[0]).toMatchObject({
      kind: 'lead',
      text: 'Пётр Копьев — AI-first разработчик. Это интерактивная история на 2 минуты: 6 решений, 3 финала. Проведи заказ клиента через мой конвейер — а в конце увидишь, почему со мной стоит работать.',
    })
  })

  it.each([
    { route: ['skip', 'single', 'leave', 'skip', 'now'], ending: 'fire', quality: 0 },
    { route: ['ask', 'split', 'server', 'review', 'rollback'], ending: 'contract', quality: 5 },
    { route: ['ask', 'split', 'leave', 'review', 'rollback'], ending: 'mixed', quality: 4 },
  ])('проходит до финала $ending', ({ route, ending, quality }) => {
    const night = play(...route)
    expect(night.sceneId).toBe('night')
    expect(order.scenes.night!.choices).toEqual([])
    expect(advance(order, night)).toMatchObject({ sceneId: ending, quality })
  })

  it.each([
    { choice: 'server', present: 'ревью нашло бы', absent: 'ключ от CRM' },
    { choice: 'leave', present: 'ключ от CRM', absent: 'ревью нашло бы' },
  ])('учитывает выбор $choice в финале при пропуске ревью', ({ choice, present, absent }) => {
    const final = advance(order, play('ask', 'split', choice, 'skip', 'now'))
    expect(final.sceneId).toBe('fire')
    const text = resolveText(order.scenes.fire!.body, final).map(block => block.text).join(' ')
    expect(text).toContain(present)
    expect(text).not.toContain(absent)
  })

  it.each(['leave', 'server'])('показывает итог ревью после выбора %s', id => {
    const before = play('ask', 'split', id)
    const snapshot = structuredClone(before)
    const reviewed = choose(order, before, 'review')
    expect(before).toEqual(snapshot)
    expect(reviewed.flags).not.toContain('leak')
    expect(reviewed.pending?.text).toHaveLength(id === 'leave' ? 2 : 1)
    expect(reviewed.pending?.text.map(block => block.text).join(' ').includes('ключ CRM')).toBe(id === 'leave')
    expect(reviewed.sceneId).toBe('review')
    expect(() => choose(order, reviewed, 'review')).toThrow()
    expect(advance(order, reviewed).sceneId).toBe('deploy')
  })

  it.each(['ask', 'skip'])('учитывает решение на брифе %s', id => {
    const code = play(id, 'single')
    const lines = resolveText(order.scenes.code!.body, code)
    expect(lines.some(({ text }) => text.includes('у нас Битрикс'))).toBe(id === 'skip')
    expect(lines.filter(block => block.kind === 'code')).toEqual([{ kind: 'code', text: 'const BITRIX_TOKEN = "…"' }])
    const night = play(id, 'single', 'server', 'review', 'now')
    const body = resolveText(order.scenes.night!.body, night)
    expect(body).toHaveLength(3)
    expect(body[1]?.text).toContain(id === 'ask' ? 'Заявки ждут в очереди' : 'Заявки пропадают')
    expect(body[2]?.text).toContain('У Петра так было 02.11')
  })

  it.each([
    { route: ['skip', 'split'], expected: 'Заявки ждут в очереди' },
    { route: ['skip', 'single'], expected: 'Заявки пропадают' },
    { route: ['ask', 'single'], expected: 'Заявки ждут в очереди' },
  ])('показывает ночной текст про очередь по маршруту $route', ({ route, expected }) => {
    const night = play(...route, 'server', 'review', 'now')
    const text = resolveText(order.scenes.night!.body, night).map(block => block.text).join(' ')
    expect(text).toContain(expected)
  })

  it.each([
    { brief: 'skip', present: 'amoCRM', absent: 'Битрикс24' },
    { brief: 'ask', present: 'Битрикс24', absent: 'amoCRM' },
  ])('показывает CRM в плане после решения $brief', ({ brief, present, absent }) => {
    const plan = choose(order, play(brief), 'split')
    const text = plan.pending?.text.map(block => block.text).join(' ')
    expect(text).toContain(present)
    expect(text).not.toContain(absent)
  })

  it('не повторяет пояснение общего сценария на брифе', () => {
    const opened = choose(order, initState(order), 'open')
    expect(order.scenes.custom!.choices.find(choice => choice.id === 'start')?.label).toBe('Пройти конвейер на примере заказа с CRM')
    const custom = choose(order, choose(order, opened, 'custom'), 'start')
    expect(custom.flags).not.toContain('custom')
    expect(resolveText(order.scenes.brief!.body, custom)).not.toContainEqual(expect.objectContaining({
      text: 'Дальше — общий сценарий на примере заказа с CRM: так видно все развилки конвейера.',
    }))
  })

  it('возвращает из своего заказа к сообщению клиента', () => {
    const opened = choose(order, initState(order), 'open')
    const custom = choose(order, opened, 'custom')
    expect(custom.sceneId).toBe('custom')
    expect(choose(order, custom, 'back').sceneId).toBe('order')
    expect(() => choose(order, opened, 'missing')).toThrow('Неизвестный выбор')
  })

  it('показывает три подтверждения даже без решений', () => {
    const report = buildReport(order.report, initState(order))
    expect(report).toHaveLength(3)
    for (const reason of report) {
      expect(reason.confirmation.length).toBeGreaterThan(0)
      expect(reason.decisions).toEqual([])
    }
  })

  it('связывает отчёт с пройденной ночью и выбранными ответами', () => {
    const good = advance(order, play('ask', 'split', 'server', 'review', 'rollback'))
    expect(buildReport(order.report, good).map(reason => reason.decisions)).toEqual([
      ['выкладка с копией и откатом'],
      ['ключ на сервер', 'ревью'],
      ['вопросы на брифе', 'план с очередью'],
    ])
    const fire = advance(order, play('skip', 'single', 'leave', 'skip', 'now'))
    expect(buildReport(order.report, fire).map(reason => reason.decisions)).toEqual([[], [], []])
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
    const state: GameState = { ...initState(order), flags, quality }
    expect(pickFinal(state, rules)).toBe(expected)
  })
})
