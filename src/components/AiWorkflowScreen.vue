<script setup lang="ts">
import { nbsp } from '../utils/typography'
</script>

<template>
  <section>
    <div class="strip">{{ nbsp('Заказ в студию') }} <span aria-hidden="true">▰</span></div>
    <div class="inside">
      <h1>AI Workflow</h1>
      <p>{{ nbsp('[текст о процессе работы]') }}</p>
    </div>
  </section>
</template>

<style scoped>
p { margin-top: 22px; }
</style>
