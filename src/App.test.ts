// @vitest-environment jsdom
import { flushPromises, mount, VueWrapper } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App.vue'

const plan = {
  steps: ['Уточнить задачу', 'Собрать прототип', 'Проверить результат'],
  risks: ['Неясные требования', 'Сбой интеграции'],
}
let wrapper: VueWrapper

function button(text: string) {
  const match = wrapper.findAll('button').find(item => item.text() === text)
  if (!match) throw new Error(`Не найдена кнопка: ${text}`)
  return match
}

async function openCustomOrder() {
  await button('Открыть заказ').trigger('click')
  await button('Описать свой заказ').trigger('click')
}

beforeEach(() => {
  wrapper = mount(App, { attachTo: document.body })
})

afterEach(() => {
  wrapper.unmount()
  vi.unstubAllGlobals()
})

describe('основной путь своего заказа', () => {
  it('показывает план, сохраняет его при навигации и запускает бриф', async () => {
    const fetch = vi.fn().mockResolvedValue(Response.json({ source: 'yandexgpt', plan }))
    vi.stubGlobal('fetch', fetch)
    await openCustomOrder()
    await wrapper.get('textarea').setValue('Бот для приёма заявок')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(fetch).toHaveBeenCalledTimes(1)
    expect(wrapper.text()).toContain('Собрать прототип')
    expect(document.activeElement?.textContent).toBe('Шаги')

    await button('Стек').trigger('click')
    await flushPromises()
    expect(document.activeElement?.tagName).toBe('H1')
    await button('Игра').trigger('click')
    expect(wrapper.text()).toContain('Собрать прототип')
    expect(wrapper.text()).not.toContain('Бот для приёма заявок')

    await button('Запустить конвейер').trigger('click')
    expect(wrapper.get('[data-scene="brief"]').text()).toContain('Бот для приёма заявок')
  })

  it('при 429 показывает сообщение и переводит фокус на готовый заказ', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ error: 'Лимит запросов' }, { status: 429 })))
    await openCustomOrder()
    await wrapper.get('textarea').setValue('Бот для приёма заявок')
    await wrapper.get('form').trigger('submit')
    await flushPromises()

    expect(wrapper.get('[role="alert"]').text()).toBe('Лимит запросов')
    expect(document.activeElement).toBe(button('Взять готовый заказ').element)
  })
})
