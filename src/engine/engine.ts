import type { FinalRule, GameState, Scenario, Scene } from '../scenario/types'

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

export function choose(scenario: Scenario, state: GameState, choiceId: string): GameState {
  const scene = scenario.scenes[state.sceneId]
  const choice = scene?.choices.find(option => option.id === choiceId)
  if (!choice) throw new Error(`Неизвестный выбор: ${choiceId}`)

  const target = scenario.scenes[choice.next]
  if (!target) throw new Error(`Неизвестная сцена: ${choice.next}`)

  const nextState = {
    sceneId: target.id,
    flags: [...new Set([...state.flags, ...(choice.effects?.flags ?? [])])],
    quality: state.quality + (choice.effects?.quality ?? 0),
    speed: state.speed + (choice.effects?.speed ?? 0),
    history: [...state.history, { sceneId: state.sceneId, choiceId }],
  }
  if (isFinal(target) && scenario.finals) {
    nextState.sceneId = pickFinal(nextState, scenario.finals)
  }
  return nextState
}
