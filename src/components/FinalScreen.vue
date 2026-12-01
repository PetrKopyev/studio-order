<script setup lang="ts">
import { nbsp } from '../utils/typography'
import { contacts, reportLabels } from '../content/about'
import type { buildReport } from '../engine/engine'

defineProps<{ report: ReturnType<typeof buildReport> }>()
</script>

<template>
  <section class="report">
    <div class="strip">{{ nbsp(reportLabels.strip) }} <span aria-hidden="true">▰</span></div>
    <div class="inside">
      <h2>{{ nbsp(reportLabels.title) }}</h2>
      <ol class="reasons" role="list">
        <li v-for="(reason, i) in report" :key="reason.title">
          <span class="number" aria-hidden="true">{{ String(i + 1).padStart(2, '0') }}</span>
          <div>
            <h3>{{ nbsp(reason.title) }}</h3>
            <p>{{ nbsp(reason.confirmation) }}</p>
            <small v-if="reason.decisions.length">{{ nbsp(reportLabels.decisions) }} {{ nbsp(reason.decisions.join('; ')) }}</small>
          </div>
        </li>
      </ol>
      <footer>
        <h3>{{ nbsp(reportLabels.contacts) }}</h3>
        <div class="contact-links">
          <a v-for="contact in contacts" :key="contact.url" :href="contact.url" target="_blank" rel="noopener">
            {{ nbsp(contact.label) }}<span class="visually-hidden"> (откроется в новой вкладке)</span>
          </a>
        </div>
      </footer>
    </div>
  </section>
</template>

<style scoped>
.report { --accent: var(--red); }
.reasons { margin-top: 24px; padding: 0; list-style: none; }
li { display: grid; grid-template-columns: 32px 1fr; gap: 12px; padding: 19px 0; border-top: var(--thin); }
.number { height: 28px; border: var(--thin); background: var(--yellow); box-shadow: 2px 2px var(--ink); transform: rotate(-6deg); text-align: center; font: 800 13px/24px var(--mono); }
h3 { font-size: 19px; line-height: 1.2; font-weight: 900; }
p { margin-top: 7px; font-size: 15px; }
small { display: block; margin-top: 10px; font: italic 15px/1.4 "Marker Felt", Georgia, serif; color: var(--note); }
footer { display: flex; flex-wrap: wrap; align-items: baseline; gap: 14px; border-top: var(--thin); padding-top: 16px; font-size: 14px; font-weight: 700; }
.contact-links { display: flex; flex-wrap: wrap; gap: 6px 14px; }
.contact-links a { color: var(--ink); text-decoration: underline; }
.contact-links a:focus-visible { outline: 3px solid var(--focus); outline-offset: 3px; }
@media (max-width: 480px) {
  footer { flex-direction: column; gap: 6px; }
}
</style>
