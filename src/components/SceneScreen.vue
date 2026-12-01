<script setup lang="ts">
import { nbsp } from '../utils/typography'
import { computed } from 'vue'
import type { Scene, TextBlock } from '../scenario/types'

const props = defineProps<{ scene: Scene; orderLabel?: string; body: TextBlock[]; outcome?: TextBlock[] }>()
defineEmits<{ choose: [choiceId: string]; next: []; restart: [] }>()
const stages = [
  ['brief', 'Бриф'], ['plan', 'План'], ['code', 'Код'],
  ['review', 'Ревью'], ['deploy', 'Выкладка'], ['monitor', 'Ночь'],
]
const step = computed(() => stages.findIndex(([stage]) => stage === props.scene.stage))
</script>

<template>
  <section :data-scene="scene.id">
    <div class="strip">{{ nbsp('Заказ в студию') }} <span aria-hidden="true">▰</span></div>
    <div class="inside">
      <p v-if="orderLabel" class="order-label">Заказ: {{ nbsp(orderLabel) }}</p>
      <h1 v-if="scene.stage === 'intro'" class="visually-hidden" tabindex="-1">Заказ в студию</h1>
      <h1 v-else tabindex="-1">{{ step >= 0 ? (step + 1) + '. ' : '' }}{{ nbsp(scene.title) }}</h1>
      <ol v-if="step >= 0" class="pipeline" role="list" aria-label="Этапы конвейера">
        <li v-for="([stage, label], i) in stages" :key="stage" :aria-current="i === step ? 'step' : undefined">
          <span v-if="i < step" aria-label="Пройдено">✓ </span>{{ label }}
        </li>
      </ol>
      <div v-if="(outcome ?? body).length" class="script">
        <template v-for="(block, i) in outcome ?? body" :key="i">
          <pre v-if="block.kind === 'code'"><code>{{ block.text }}</code></pre>
          <div v-else-if="block.kind === 'ai' || block.kind === 'client' || block.kind === 'speaker'" class="dialogue">
            <span v-if="block.kind === 'ai'" class="robot" aria-hidden="true"></span>
            <p class="bubble">{{ nbsp(block.text) }}</p>
          </div>
          <aside v-else-if="block.kind === 'aside'">{{ nbsp(block.text) }}</aside>
          <p v-else-if="block.kind === 'lead'" class="lead">{{ nbsp(block.text) }}</p>
          <p v-else>{{ nbsp(block.text) }}</p>
        </template>
      </div>
      <div class="actions">
        <button v-if="scene.stage === 'final'" @click="$emit('restart')">Переиграть</button>
        <button v-else-if="outcome || scene.next" @click="$emit('next')">Дальше</button>
        <template v-else>
          <button v-for="choice in scene.choices" :key="choice.id" @click="$emit('choose', choice.id)">
            {{ nbsp(choice.label) }}
          </button>
        </template>
      </div>
    </div>
  </section>
</template>

<style scoped>
[data-scene="fire"] { --accent: var(--red); }
[data-scene="contract"] { --accent: var(--mint); }
[data-scene="mixed"] { --accent: var(--neutral); }
[data-scene="fire"] h1, [data-scene="contract"] h1, [data-scene="mixed"] h1 {
  background: linear-gradient(transparent 70%, var(--accent) 70%);
  width: fit-content;
}
[data-scene="night"] { --accent: var(--night); }
[data-scene="night"] .strip { color: var(--white); }
[data-scene="intro"] .script > p:not(.lead) { font-size: clamp(24px, 3vw, 38px); font-weight: 800; line-height: 1.22; letter-spacing: -.035em; }
.lead { color: var(--note); padding-bottom: 12px; border-bottom: var(--thin); }
.order-label { width: fit-content; padding: 4px 9px; border: var(--thin); background: var(--yellow); font-size: 13px; font-weight: 750; }
.pipeline { display: flex; flex-wrap: wrap; gap: 7px; list-style: none; padding: 0; margin-top: 24px; }
.pipeline li { border: var(--thin); background: var(--white); padding: 4px 9px; font-size: 13px; font-weight: 800; }
.pipeline [aria-current] { background: var(--yellow); transform: rotate(-5deg); box-shadow: 2px 2px var(--ink); }
.script { display: grid; gap: 12px; }
.inside > * + * { margin-top: 24px; }
.visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
.visually-hidden + .script { margin-top: 0; }
pre { padding: 15px; background: var(--ink); color: var(--yellow); white-space: pre-wrap; font: 650 clamp(14px, 1.5vw, 19px)/1.4 var(--mono); }
.dialogue { display: flex; align-items: center; gap: 18px; padding: 16px 20px; background: repeating-conic-gradient(from 25deg at 19% 70%, #a8c8fb 0deg 12deg, #c0d8ff 12deg 24deg); border: var(--line); }
.bubble { position: relative; padding: 10px 14px; border: var(--thin); border-radius: 18px; background: var(--white); font-weight: 650; }
.bubble::before { content: ''; position: absolute; width: 12px; height: 12px; left: -8px; top: 43%; border-left: var(--thin); border-bottom: var(--thin); background: var(--white); transform: rotate(45deg); }
.robot { position: relative; flex: none; width: 64px; height: 51px; background: var(--yellow); border: var(--line); border-radius: 9px; transform: rotate(-7deg); box-shadow: var(--small-shadow); }
.robot::before, .robot::after { content: ''; position: absolute; }
.robot::before { top: 13px; left: 12px; width: 8px; height: 9px; background: var(--ink); box-shadow: 24px 0 var(--ink); }
.robot::after { width: 17px; height: 6px; border-bottom: var(--line); border-radius: 50%; bottom: 8px; left: 21px; }
aside { padding: 14px; background: var(--blue); border: var(--thin); }
.actions { display: flex; gap: 12px; }
.actions button { flex: 1; }
.actions button:last-child { background: var(--yellow); }
@media (max-width: 480px) { .actions { flex-direction: column; } }
</style>
