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

  it('показывает один общий итог под списком пунктов в каждой незаполненной карточке', () => {
    const metrics = mount(AiWorkflowScreen).findAll('dl')
    expect(metrics.map(card => card.findAll('dt').map(term => term.text()))).toEqual([
      [nbsp('Разбор и план, Каркас, Сценарий, Стиль и ИИ-функция, Ревью')],
      [nbsp('Codex, Kimi, Claude')],
    ])
    for (const card of metrics) {
      expect(card.findAll('dd').map(value => value.text())).toEqual([nbsp('Итог — после финального ревью')])
    }
  })

  it('сохраняет отдельные строки, когда заполнен хотя бы один пункт', () => {
    const items = [{ label: 'Разбор и план', value: '1 час' }, { label: 'Каркас' }]
    expect(metricRows(items)).toEqual(items)
  })
})
