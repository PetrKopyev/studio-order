import { describe, expect, it } from 'vitest'
import { validate } from './validate.js'

describe('validate', () => {
  it('обрезает пробелы до проверки длины', () => {
    const request = 'я'.repeat(300)
    expect(validate({ request: '  ' + request + '\n' })).toEqual({ ok: true, request })
  })

  it.each([undefined, null, [], {}, 'бриф', { request: 1 }, { request: '' },
    { request: ' \t\n' }, { request: 'я'.repeat(301) }])('отклоняет %j', body => {
    expect(validate(body)).toEqual({ ok: false, error: expect.any(String) })
  })
})
