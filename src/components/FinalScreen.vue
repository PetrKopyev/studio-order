<script setup lang="ts">
import type { Scene } from '../scenario/types'

defineProps<{ scene: Scene }>()
defineEmits<{ restart: [] }>()
</script>

<template>
  <h1>{{ scene.title }}</h1>
  <p>{{ scene.body }}</p>
  <button @click="$emit('restart')">Начать заново</button>
</template>
