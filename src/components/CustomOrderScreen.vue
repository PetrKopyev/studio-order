<script setup lang="ts">
import { nbsp } from '../utils/typography'
import { nextTick, onBeforeUnmount, ref } from 'vue'
import { requestPlan, type PlanResult } from '../api/plan'

defineProps<{ title: string }>()
const emit = defineEmits<{ start: [request: string]; back: [] }>()
const labels = {
  yandexgpt: 'ответил YandexGPT',
  scenario: 'готовый сценарий',
}
const request = defineModel<string>('request', { required: true })
const result = defineModel<PlanResult>('result')
const loading = ref(false)
const requestField = ref<HTMLTextAreaElement>()
const readyOrderButton = ref<HTMLButtonElement>()
const planHeading = ref<HTMLHeadingElement>()
const lifetime = new AbortController()
onBeforeUnmount(() => lifetime.abort())

function updateRequest(event: Event) {
  const field = event.target as HTMLTextAreaElement
  const characters = [...field.value]
  if (characters.length > 300) field.value = characters.slice(0, 300).join('')
  request.value = field.value
  result.value = undefined
}

async function submit() {
  const text = request.value.trim()
  if (!text || loading.value || (result.value && !('status' in result.value && result.value.status === 400))) return
  loading.value = true
  result.value = undefined
  try {
    const reply = await requestPlan(text, lifetime.signal)
    if (lifetime.signal.aborted) return
    result.value = reply
    loading.value = false
    await nextTick()
    if ('plan' in reply) planHeading.value?.focus()
    else if (reply.status === 400) requestField.value?.focus()
    else readyOrderButton.value?.focus()
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <section>
    <div class="strip">{{ nbsp('Заказ в студию') }} <span aria-hidden="true">▰</span></div>
    <div class="inside">
      <h1 tabindex="-1">{{ nbsp(title) }}</h1>
      <p role="status" aria-live="polite" aria-atomic="true" :class="{ loading }">{{ loading ? nbsp('Пётр раскладывает заказ на подзадачи…') : result && 'plan' in result ? 'План готов.' : '' }}</p>
      <template v-if="result && 'plan' in result">
        <div>
          <p class="badge">{{ nbsp(labels[result.source]) }}</p>
          <small>Цепочка: YandexGPT → готовый сценарий</small>
        </div>
        <div>
          <h2 ref="planHeading" tabindex="-1">Шаги</h2>
          <ol><li v-for="(step, i) in result.plan.steps" :key="i">{{ nbsp(step) }}</li></ol>
        </div>
        <div>
          <h2>Риски</h2>
          <ul><li v-for="(risk, i) in result.plan.risks" :key="i">{{ nbsp(risk) }}</li></ul>
        </div>
        <aside>{{ nbsp('Дальше — общий сценарий на примере заказа с CRM: так видно все развилки конвейера.') }}</aside>
        <button class="primary" @click="emit('start', request.trim())">Пройти конвейер на примере заказа с CRM</button>
      </template>
      <form v-else @submit.prevent="submit">
        <label for="request">Какой заказ передать Петру?</label>
        <textarea id="request" ref="requestField" :value="request" rows="4"
          :readonly="loading || result?.status === 429" :aria-invalid="result?.status === 400"
          :aria-describedby="result?.status === 400 ? 'counter field-error' : 'counter'"
          :placeholder="nbsp('Например: бот, который принимает заявки из Telegram и ставит задачи в YouGile')"
          @input="updateRequest" />
        <small id="counter">{{ [...request].length }} / 300</small>
        <p v-if="result?.status === 400" id="field-error" role="alert">{{ nbsp(result.error) }}</p>
        <template v-if="result?.status === 429">
          <p role="alert">{{ nbsp(result.error) }}</p>
          <button ref="readyOrderButton" type="button" class="primary" @click="emit('start', '')">Взять готовый заказ</button>
        </template>
        <template v-else>
          <button class="primary" type="submit" :aria-disabled="loading || !request.trim()">Отправить Петру</button>
        </template>
      </form>
      <button class="back" @click="emit('back')">Назад</button>
    </div>
  </section>
</template>

<style scoped>
.inside, form { display: grid; gap: 16px; }
label { font-weight: 750; }
textarea { width: 100%; min-height: 8rem; resize: vertical; border: var(--thin); background: var(--white); color: var(--ink); font: inherit; padding: 12px; }
small { display: block; }
#counter { margin-top: -12px; text-align: right; font-family: var(--mono); }
.badge, .loading, [role="alert"] { width: fit-content; border: var(--thin); background: var(--mint); padding: 5px 10px; font-weight: 750; }
.badge { margin-bottom: 6px; }
.loading { background: var(--blue); }
[role="alert"] { background: var(--red); }
ol, ul { margin: 12px 0 0; padding-left: 1.6em; }
li + li { margin-top: 6px; }
.inside button.primary { background: var(--yellow); }
.inside button[aria-disabled="true"] { opacity: .55; box-shadow: none; cursor: default; text-decoration: none; }
.back { justify-self: start; }
</style>
