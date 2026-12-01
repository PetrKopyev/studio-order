<script setup lang="ts">
import { ref, watch } from 'vue'
import type { PlanResult } from './api/plan'
import { useGame } from './composables/useGame'
import { advance, buildReport, isFinal, resolveText } from './engine/engine'
import { order } from './scenario/order'
import AiWorkflowScreen from './components/AiWorkflowScreen.vue'
import CustomOrderScreen from './components/CustomOrderScreen.vue'
import FinalScreen from './components/FinalScreen.vue'
import SceneScreen from './components/SceneScreen.vue'
import StackScreen from './components/StackScreen.vue'

const section = ref<'game' | 'workflow' | 'stack'>('game')
const { state, scene, choose, restart } = useGame(order)

const orderLabel = ref('')
const draft = ref('')
const planResult = ref<PlanResult>()
const main = ref<HTMLElement>()

watch([section, scene, () => state.value.pending], () => {
  if (section.value === 'game') main.value?.querySelector('h1')?.focus()
}, { flush: 'post' })

watch(scene, (_, previous) => {
  if (previous.stage === 'custom') {
    draft.value = ''
    planResult.value = undefined
  }
})

function startPipeline(request: string) {
  const characters = [...request]
  orderLabel.value = characters.length > 80 ? characters.slice(0, 79).join('') + '…' : request
  choose('start')
}

function replay() {
  orderLabel.value = ''
  restart()
}

function next() {
  state.value = advance(order, state.value)
}
</script>

<template>
  <header>
    <div class="masthead">
      <span class="brand">MOX</span>
      <nav aria-label="Разделы приложения">
        <button :aria-pressed="section === 'game'" @click="section = 'game'">Игра</button>
        <button :aria-pressed="section === 'workflow'" @click="section = 'workflow'">AI Workflow</button>
        <button :aria-pressed="section === 'stack'" @click="section = 'stack'">Стек</button>
      </nav>
    </div>
  </header>
  <main ref="main">
    <AiWorkflowScreen v-if="section === 'workflow'" class="panel" />
    <StackScreen v-else-if="section === 'stack'" class="panel" />
    <CustomOrderScreen v-else-if="scene.stage === 'custom'" class="panel" :title="scene.title"
      v-model:request="draft" v-model:result="planResult"
      @start="startPipeline" @back="choose('back')" />
    <template v-else>
      <SceneScreen :key="scene.id" class="panel" :scene="scene" :order-label="orderLabel" :body="resolveText(scene.body, state)" :outcome="state.pending?.text"
        @next="next" @choose="choose" @restart="replay" />
      <FinalScreen v-if="isFinal(scene)" class="panel" :report="buildReport(order.report, state)" />
    </template>
  </main>
</template>

<style scoped>
header { background: var(--yellow); border-bottom: var(--line); }
.masthead, main { max-width: 1440px; margin: auto; }
.masthead { display: flex; align-items: center; justify-content: space-between; gap: 1rem; padding: 14px clamp(16px, 3vw, 46px); }
.brand { font-size: 30px; font-style: italic; font-weight: 950; letter-spacing: -.09em; }
nav { display: flex; gap: 8px; }
button, main :deep(button) {
  color: var(--ink); background: var(--white); border: var(--thin); box-shadow: var(--small-shadow);
  font-family: inherit; font-size: 15px; font-weight: 750; line-height: 1.35;
  min-height: 46px; padding: 10px 14px; cursor: pointer;
}
nav button { background: transparent; border-color: transparent; box-shadow: none; }
nav button[aria-pressed="true"] { background: var(--white); border-color: var(--ink); box-shadow: var(--small-shadow); }
button:hover, main :deep(button:hover) { text-decoration: underline; }
main { display: flex; justify-content: center; align-items: flex-start; gap: 24px; padding: clamp(24px, 4vw, 60px) clamp(16px, 3vw, 46px); }
.panel { flex: 1; min-width: 0; max-width: 760px; border: var(--line); background: var(--paper); box-shadow: var(--shadow); overflow-wrap: anywhere; }
main :deep(.strip) { background: var(--accent, var(--blue)); border-bottom: var(--line); padding: 10px 18px; display: flex; justify-content: space-between; font: 900 13px/1.4 var(--mono); letter-spacing: .08em; text-transform: uppercase; }
main :deep(.inside) { padding: var(--inset); }
main :deep(h1), main :deep(h2) { font-weight: 950; font-style: italic; line-height: 1.05; letter-spacing: -.05em; }
main :deep(h1) { font-size: clamp(44px, 5vw, 76px); }
main :deep(h2) { font-size: clamp(34px, 3vw, 49px); }
@media (prefers-reduced-motion: no-preference) {
  .panel { animation: arrive .18s ease-out; }
  @keyframes arrive { from { transform: translateY(6px); opacity: .6; } }
}
@media (max-width: 880px) {
  main { flex-direction: column; align-items: center; }
  .panel { width: 100%; }
}
@media (max-width: 480px) {
  .masthead { flex-wrap: wrap; gap: 4px; }
  nav { width: 100%; }
  nav button { flex: auto; padding-inline: 6px; }
  main :deep(button) { width: 100%; }
}
</style>
