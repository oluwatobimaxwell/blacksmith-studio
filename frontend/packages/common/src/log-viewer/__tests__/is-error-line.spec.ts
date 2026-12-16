import { describe, expect, it } from 'vitest'
import { isErrorLine } from '../is-error-line'

describe('isErrorLine', () => {
  it('should catch the ways output says something broke', () => {
    expect(isErrorLine('Traceback (most recent call last):')).toBe(true)
    expect(isErrorLine('npm ERR! missing script: build')).toBe(true)
    expect(isErrorLine('Listening at: http://0.0.0.0:8000')).toBe(false)
  })
})
