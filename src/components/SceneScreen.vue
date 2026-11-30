<script setup lang="ts">
import type { Scene } from '../scenario/types'

defineProps<{ scene: Scene; body: string[]; outcome?: string[] }>()
defineEmits<{ choose: [choiceId: string]; next: [] }>()
</script>

<template>
  <h1 v-if="scene.title">{{ scene.title }}</h1>
  <p v-for="(line, index) in outcome ?? body" :key="index">{{ line }}</p>
  <div class="choices">
    <button v-if="outcome || scene.next" @click="$emit('next')">Дальше</button>
    <template v-else>
      <button v-for="choice in scene.choices" :key="choice.id" @click="$emit('choose', choice.id)">
        {{ choice.label }}
      </button>
    </template>
  </div>
</template>
