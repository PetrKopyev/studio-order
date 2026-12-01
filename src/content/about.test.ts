// @vitest-environment jsdom
import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'
import AiWorkflowScreen from '../components/AiWorkflowScreen.vue'
import { nbsp } from '../utils/typography'
import { metricRows, stackItems, workflowCards } from './about'

describe('Экраны о проекте', () => {
  it('содержат семь карточек процесса и семь пунктов стека', () => {
    expect(workflowCards).toHaveLength(7)
    expect(stackItems).toHaveLength(7)
  })

  it('показывает время шести этапов и расход токенов трёх моделей', () => {
    const metrics = mount(AiWorkflowScreen).findAll('dl')
    const cards = workflowCards.filter(card => card.kind === 'metrics')
    expect(metrics.map(card => card.findAll('dt').length)).toEqual([6, 3])
    cards.forEach((card, index) => {
      expect(metrics[index].findAll('dt').map(term => term.text())).toEqual(
        card.items.map(item => nbsp(item.label)),
      )
      expect(metrics[index].findAll('dd').map(value => value.text())).toEqual(
        card.items.map(item => nbsp(item.value ?? '')),
      )
    })
  })

  it('выводит подпись мелким текстом под расходом токенов', () => {
    const caption = mount(AiWorkflowScreen).get('dl + small')
    expect(caption.element.parentElement?.querySelector('h2')?.textContent).toContain('Токены')
    expect(caption.text()).toBe(nbsp('Без кеша Claude потратил больше всех: он ведёт весь разговор, а Codex и Kimi получают только задание.'))
  })

  it('объединяет пункты без значений в одну строку для заглушки', () => {
    expect(metricRows([{ label: 'Каркас' }, { label: 'Сценарий' }])).toEqual([
      { label: 'Каркас, Сценарий' },
    ])
  })

  it('сохраняет отдельные строки, когда заполнен хотя бы один пункт', () => {
    const items = [{ label: 'Разбор и план', value: '1 час' }, { label: 'Каркас' }]
    expect(metricRows(items)).toEqual(items)
  })
})
