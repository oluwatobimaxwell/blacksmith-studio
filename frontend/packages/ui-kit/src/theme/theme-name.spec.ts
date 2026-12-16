import { describe, expect, it } from 'vitest'
import { resolveThemeName } from './theme-name'

describe('resolveThemeName', () => {
  it('should default to forge when the flag is unset', () => {
    expect(resolveThemeName(undefined)).toBe('forge')
  })

  it('should fall back to classic only when asked by name', () => {
    expect(resolveThemeName(' Classic ')).toBe('classic')
    expect(resolveThemeName('clasic')).toBe('forge')
  })

  it('should pick sage when asked by name', () => {
    expect(resolveThemeName(' Sage ')).toBe('sage')
  })
})
