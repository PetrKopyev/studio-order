import type { Effects, FinalRule, GameState, ReportReason, Scenario, Scene, TextBlock } from '../scenario/types'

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

export function resolveText(blocks: TextBlock[], state: GameState): TextBlock[] {
  return blocks.filter(({ ifFlag, ifNotFlag }) =>
    (ifFlag === undefined || state.flags.includes(ifFlag)) &&
    (ifNotFlag === undefined || !state.flags.includes(ifNotFlag)),
  )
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

export function buildReport(reasons: ReportReason[], state: GameState) {
  return reasons.map(({ title, confirmation, evidence }) => ({
    title,
    confirmation,
    decisions: evidence.filter(rule => state.history.some(entry =>
      entry.sceneId === rule.sceneId && entry.choiceId === rule.choiceId,
    )).map(rule => rule.label),
  }))
}
