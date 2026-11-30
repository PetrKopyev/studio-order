<script setup lang="ts">
import type { buildReport } from '../engine/engine'
import type { Scene } from '../scenario/types'

defineProps<{ scene: Scene; body: string[]; report: ReturnType<typeof buildReport> }>()
defineEmits<{ restart: [] }>()
</script>

<template>
  <h1>{{ scene.title }}</h1>
  <p v-for="line in body" :key="line">{{ line }}</p>
  <button @click="$emit('restart')">Переиграть</button>
  <h2>Что ты сейчас увидел</h2>
  <section v-for="reason in report" :key="reason.title">
    <h3>{{ reason.title }}</h3>
    <ul v-if="reason.decisions.length">
      <li v-for="decision in reason.decisions" :key="decision">{{ decision }}</li>
    </ul>
    <p>{{ reason.confirmation }}</p>
  </section>
  <footer>
    <h2>Контакты</h2>
    <a>Telegram</a> · <a>GitHub</a>
  </footer>
</template>
