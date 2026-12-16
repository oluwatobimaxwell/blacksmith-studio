import { describe, expect, it } from 'vitest'
import { logLineTone } from '../utils/log-line-tone'

describe('logLineTone', () => {
  it('should read a failure as an error, even beside what passed', () => {
    expect(logLineTone(' FAIL  src/a.spec.ts')).toBe('error')
    expect(logLineTone('Tests: 1 failed, 12 passed')).toBe('error')
    expect(logLineTone('Traceback (most recent call last):')).toBe('error')
  })

  it('should read a warning and a pass', () => {
    expect(logLineTone('npm WARN deprecated rimraf@3')).toBe('warning')
    expect(logLineTone(' PASS  src/a.spec.ts')).toBe('success')
    expect(logLineTone('✓ renders the form')).toBe('success')
  })

  it('should leave an ordinary line plain', () => {
    expect(logLineTone('Collecting django>=5.2')).toBe('plain')
    expect(logLineTone('0 failed')).toBe('plain')
  })
})
