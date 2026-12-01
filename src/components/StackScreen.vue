<script setup lang="ts">
import { panelLabel, stackItems, stackTitle } from '../content/about'
import { nbsp } from '../utils/typography'
</script>

<template>
  <section>
    <div class="strip">{{ nbsp(panelLabel) }} <span aria-hidden="true">▰</span></div>
    <div class="inside">
      <h1 tabindex="-1">{{ nbsp(stackTitle) }}</h1>
      <ul class="about-grid" role="list">
        <li v-for="item in stackItems" :key="item.title" class="about-card">
          <h2 class="about-heading">{{ nbsp(item.title) }}</h2>
          <p>{{ nbsp(item.reason) }}</p>
        </li>
      </ul>
    </div>
  </section>
</template>
