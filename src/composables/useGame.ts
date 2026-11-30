import { computed, ref } from 'vue'
import { choose as applyChoice, initState } from '../engine/engine'
import type { Scenario } from '../scenario/types'

export function useGame(scenario: Scenario) {
  const state = ref(initState(scenario))
  const scene = computed(() => scenario.scenes[state.value.sceneId]!)

  function choose(choiceId: string) {
    state.value = applyChoice(scenario, state.value, choiceId)
  }

  function restart() {
    state.value = initState(scenario)
  }

  return { state, scene, choose, restart }
}
