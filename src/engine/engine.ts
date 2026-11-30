import { order, reportReasons } from '../scenario/order'
import type { Effects, FinalRule, GameState, Scenario, Scene, TextBlock } from '../scenario/types'

export function initState(scenario: Scenario): GameState {
  return { sceneId: scenario.start, flags: [], quality: 0, speed: 0, history: [] }
}

export function isFinal(scene: Scene): boolean {
  return scene.stage === 'final'
}

export function pickFinal(state: GameState, finals: FinalRule[]): string {
  const match = finals.find(({ when }) =>
    (when.flag === undefined || state.flags.includes(when.flag)) &&
    (when.minQuality === undefined || state.quality >= when.minQuality),
  )
  if (!match) throw new Error('Нет подходящего финала')
  return match.sceneId
}

export function resolveText(blocks: TextBlock[], state: GameState): string[] {
  return blocks.filter(({ ifFlag, ifNotFlag }) =>
    (ifFlag === undefined || state.flags.includes(ifFlag)) &&
    (ifNotFlag === undefined || !state.flags.includes(ifNotFlag)),
  ).map(block => block.text)
}

function applyEffects(state: GameState, effects?: Effects): GameState {
  if (!effects) return state
  const flags = new Set([...state.flags, ...(effects.flags ?? [])])
  for (const flag of effects.removeFlags ?? []) flags.delete(flag)
  return {
    ...state, flags: [...flags],
    quality: state.quality + (effects.quality ?? 0),
    speed: state.speed + (effects.speed ?? 0),
  }
}

function enter(scenario: Scenario, state: GameState, next: string): GameState {
  const scene = scenario.scenes[next]
  if (!scene) throw new Error(`Неизвестная сцена: ${next}`)
  const sceneId = isFinal(scene) && scenario.finals ? pickFinal(state, scenario.finals) : next
  const result = { ...state, sceneId }
  const effect = scene.onEnter
  return effect && state.flags.includes(effect.ifFlag) ? applyEffects(result, effect.effects) : result
}

export function choose(scenario: Scenario, state: GameState, choiceId: string): GameState {
  if (state.pending) throw new Error('Сначала нужно продолжить после выбора')
  const choice = scenario.scenes[state.sceneId]?.choices.find(option => option.id === choiceId)
  if (!choice) throw new Error(`Неизвестный выбор: ${choiceId}`)

  const text = resolveText(choice.outcome ?? [], state)
  const result = applyEffects({
    ...state, history: [...state.history, { sceneId: state.sceneId, choiceId }],
  }, choice.effects)
  return text.length ? { ...result, pending: { text, next: choice.next } } : enter(scenario, result, choice.next)
}

export function advance(scenario: Scenario, state: GameState): GameState {
  const { pending, ...current } = state
  if (pending) return enter(scenario, current, pending.next)
  const scene = scenario.scenes[state.sceneId]
  if (!scene?.next || scene.choices.length) throw new Error('Нет перехода без выбора')
  return enter(scenario, {
    ...current, history: [...current.history, { sceneId: scene.id }],
  }, scene.next)
}

export function buildReport(state: GameState) {
  return reportReasons.map(({ title, confirmation, evidence }) => {
    const decisions: string[] = []
    for (const item of evidence) {
      const choiceId = 'choiceId' in item ? item.choiceId : undefined
      if (!state.history.some(entry => entry.sceneId === item.sceneId && entry.choiceId === choiceId)) continue
      const scene = order.scenes[item.sceneId]!
      const label = scene.choices.find(choice => choice.id === choiceId)?.label ?? scene.title
      decisions.push(label)
    }
    return { title, confirmation, decisions }
  })
}
