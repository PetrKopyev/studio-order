<script setup lang="ts">
import { ref } from 'vue'
import { useGame } from './composables/useGame'
import { isFinal } from './engine/engine'
import { demo } from './scenario/demo'
import AiWorkflowScreen from './components/AiWorkflowScreen.vue'
import FinalScreen from './components/FinalScreen.vue'
import IntroScreen from './components/IntroScreen.vue'
import SceneScreen from './components/SceneScreen.vue'
import StackScreen from './components/StackScreen.vue'

const section = ref<'game' | 'workflow' | 'stack'>('game')
const started = ref(false)
const { scene, choose, restart } = useGame(demo)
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
    <IntroScreen v-else-if="!started" @start="started = true" />
    <FinalScreen v-else-if="isFinal(scene)" :scene="scene" @restart="restart" />
    <SceneScreen v-else :scene="scene" @choose="choose" />
  </main>
</template>
