<script setup lang="ts">
import { ref } from 'vue'
import { useGame } from './composables/useGame'
import { advance, buildReport, isFinal, resolveText } from './engine/engine'
import { order } from './scenario/order'
import AiWorkflowScreen from './components/AiWorkflowScreen.vue'
import FinalScreen from './components/FinalScreen.vue'
import SceneScreen from './components/SceneScreen.vue'
import StackScreen from './components/StackScreen.vue'

const section = ref<'game' | 'workflow' | 'stack'>('game')
const { state, scene, choose, restart } = useGame(order)

function next() {
  state.value = advance(order, state.value)
}
</script>

<template>
  <nav aria-label="Разделы приложения">
    <button :aria-pressed="section === 'game'" @click="section = 'game'">Игра</button>
    <button :aria-pressed="section === 'workflow'" @click="section = 'workflow'">AI Workflow</button>
    <button :aria-pressed="section === 'stack'" @click="section = 'stack'">Стек</button>
  </nav>
  <main>
    <AiWorkflowScreen v-if="section === 'workflow'" />
    <StackScreen v-else-if="section === 'stack'" />
    <FinalScreen v-else-if="isFinal(scene)" :scene="scene" :body="resolveText(scene.body, state)" :report="buildReport(state)" @restart="restart" />
    <SceneScreen v-else :scene="scene" :body="resolveText(scene.body, state)" :outcome="state.pending?.text" @next="next" @choose="choose" />
  </main>
</template>
