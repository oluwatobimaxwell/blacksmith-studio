import { describe, expect, it } from 'vitest'
import { Severity } from '../severity'

describe('Severity', () => {
  it('should read a severity kept as its place on the scale', () => {
    expect(Severity.describe(2).label).toBe('High')
    expect(Severity.describe('1').label).toBe('Medium')
  })

  it('should read a severity kept as the word', () => {
    expect(Severity.describe('critical').label).toBe('Critical')
  })

  it('should keep a word it cannot place', () => {
    expect(Severity.describe('nitpick').label).toBe('nitpick')
  })
})
