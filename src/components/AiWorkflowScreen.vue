<script setup lang="ts">
import { panelLabel, pendingMetric, workflowCards, workflowTitle } from '../content/about'
import { nbsp } from '../utils/typography'
</script>

<template>
  <section>
    <div class="strip">{{ nbsp(panelLabel) }} <span aria-hidden="true">▰</span></div>
    <div class="inside">
      <h1 tabindex="-1">{{ nbsp(workflowTitle) }}</h1>
      <ol class="about-grid" role="list">
        <li v-for="(card, index) in workflowCards" :key="card.title" class="about-card"
          :class="{ 'about-card-wide': card.kind === 'list' }">
          <h2 class="about-heading">
            <span class="card-number">{{ String(index + 1).padStart(2, '0') }}</span>
            {{ nbsp(card.title) }}
          </h2>
          <template v-if="card.kind === 'paragraph'">
            <p><template v-for="(part, i) in card.body" :key="i"><code v-if="part.code">{{ nbsp(part.text) }}</code><template v-else>{{ nbsp(part.text) }}</template></template></p>
            <a v-if="card.link" :href="card.link.url" target="_blank" rel="noopener">{{ nbsp(card.link.label) }}<span class="visually-hidden"> (откроется в новой вкладке)</span></a>
          </template>
          <ul v-else-if="card.kind === 'list'" class="changes">
            <li v-for="(item, i) in card.items" :key="i">
              <template v-for="(part, j) in item" :key="j"><code v-if="part.code">{{ nbsp(part.text) }}</code><template v-else>{{ nbsp(part.text) }}</template></template>
            </li>
          </ul>
          <dl v-else class="metrics">
            <div v-for="item in card.items" :key="item.label">
              <dt>{{ nbsp(item.label) }}</dt>
              <dd>{{ nbsp(item.value ?? pendingMetric) }}</dd>
            </div>
          </dl>
          <small v-if="card.kind === 'metrics' && card.caption">{{ nbsp(card.caption) }}</small>
        </li>
      </ol>
    </div>
  </section>
</template>

<style scoped>
.about-card-wide { grid-column: 1 / -1; }
.card-number { padding: 2px 6px; background: var(--yellow); border: var(--thin); font: 800 14px/1.3 var(--mono); align-self: flex-start; }
.changes { margin: 0; padding-inline-start: 1.3em; }
.changes li + li, .metrics div + div { margin-top: 10px; }
.metrics, dd { margin: 0; }
dt { font-weight: 700; }
</style>
