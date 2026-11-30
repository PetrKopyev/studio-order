<script setup lang="ts">
import { nbsp } from '../utils/typography'
defineEmits<{ start: [] }>()
</script>

<template>
  <h1>{{ nbsp('Заказ в студию') }}</h1>
  <p>[текст вступления]</p>
  <button @click="$emit('start')">Начать</button>
</template>
