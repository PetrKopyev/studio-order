<script setup lang="ts">
import type { Scene } from '../scenario/types'

defineProps<{ scene: Scene }>()
defineEmits<{ choose: [choiceId: string] }>()

const stages: Record<Scene['stage'], string> = {
  brief: 'Бриф', plan: 'План', code: 'Код', review: 'Ревью',
  deploy: 'Деплой', monitor: 'Мониторинг', final: 'Финал',
}
</script>

<template>
  <p>Этап конвейера: {{ stages[scene.stage] }}</p>
  <h1>{{ scene.title }}</h1>
  <p>{{ scene.body }}</p>
  <div class="choices">
    <button v-for="choice in scene.choices" :key="choice.id" @click="$emit('choose', choice.id)">
      {{ choice.label }}
    </button>
  </div>
</template>
