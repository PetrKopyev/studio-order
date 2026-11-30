<script setup lang="ts">
defineEmits<{ start: [] }>()
</script>

<template>
  <h1>Заказ в студию</h1>
  <p>[текст вступления]</p>
  <button @click="$emit('start')">Начать</button>
</template>
