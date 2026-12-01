import { describe, expect, it } from 'vitest'
import { nbsp } from './typography'

describe('nbsp', () => {
  it.each([
    ['в MOX. В рабочий чат', 'в\u00a0MOX. В\u00a0рабочий чат'],
    ['вам слово', 'вам слово'],
    ['Рабочий чат', 'Рабочий чат'],
    ['Слово — ответ', 'Слово\u00a0— ответ'],
    ['Слово → ответ', 'Слово\u00a0→ ответ'],
    ['«Я бы не стал»', '«Я\u00a0бы\u00a0не\u00a0стал»'],
  ])('%s', (input, expected) => {
    expect(nbsp(input)).toBe(expected)
  })
})
