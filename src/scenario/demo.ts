import type { Scenario } from './types'

export const demo: Scenario = {
  start: 'brief',
  scenes: {
    brief: {
      id: 'brief', stage: 'brief', title: 'Бриф', body: '[текст брифа]',
      choices: [{ id: 'continue', label: 'Перейти к плану', next: 'plan' }],
    },
    plan: {
      id: 'plan', stage: 'plan', title: 'План работы', body: '[текст сцены]',
      choices: [
        { id: 'review', label: 'С ревью', next: 'reviewed', effects: { flags: ['review'], quality: 1 } },
        { id: 'skip', label: 'Без ревью', next: 'quick', effects: { speed: 1 } },
      ],
    },
    reviewed: {
      id: 'reviewed', stage: 'final', title: 'Финал с ревью', body: '[текст финала с ревью]', choices: [],
    },
    quick: {
      id: 'quick', stage: 'final', title: 'Финал без ревью', body: '[текст финала без ревью]', choices: [],
    },
  },
  finals: [
    { sceneId: 'reviewed', when: { flag: 'review', minQuality: 1 } },
    { sceneId: 'quick', when: {} },
  ],
}
